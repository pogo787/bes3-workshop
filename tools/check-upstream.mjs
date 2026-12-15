// Offline comparison with the reviewed registry. See docs/upstream-review.md.
// Only project scripts run here, with synthetic data and no transport.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const epoch = 2208988801; // 2040, odd and past the signed 32-bit boundary.
class TestDate extends Date {
  static now() { return epoch * 1000; }
}
const browser = vm.createContext({ TextEncoder, TextDecoder, Date: TestDate });
browser.window = browser;
for (const file of [
  'src/address-registry.generated.js', 'src/protocol.js', 'src/messageTypes.js',
  'web/workshop/write-policy.js', 'web/workshop/engine.js', 'web/workshop/preferences.js',
]) vm.runInContext(read(file), browser, { filename: file });

// Sort before hashing, so labels, translations and display order are irrelevant.
// Reconcile intentional address/access changes with the review before updating.
function fingerprint(rows) {
  const keys = rows.map(({ component, name, address, readable, writable }) =>
    JSON.stringify([component, name, address, readable, writable]));
  return createHash('sha256').update(keys.sort().join('\n')).digest('hex');
}
const baseline = '16e2396dea662af81503bfb7876675163b3d20fc6c3d647310c21defce0d7a0f';
assert.equal(fingerprint(JSON.parse(read('src/address-registry.json')).addresses), baseline);
assert.equal(fingerprint(browser.Bes3AddressRegistry.ADDRESS_REGISTRY.addresses), baseline);

const { util } = browser.Bes3Workshop;
const { decodeTyped } = browser.Bes3MessageTypes;
const { buildReadRequestFrame } = browser.Bes3Protocol;
// Exercise the frame preview for every declared writable target. No transport
// is available. The sentinel tests framing only, never payload validity.
const writable = util.registryWritable();
assert.equal(writable.length, 34);
assert.equal(writable.filter(row => !util.entryOf(row.component, row.name).readable).length, 2);
for (const { component, name, address } of writable) {
  const frame = util.previewWriteFrame(address, [0x55, 0xaa]);
  assert.deepEqual([...frame], [0x30, 7, 14, 16, 0x80 | (address >> 8), address & 255, 0x20, 0x55, 0xaa],
    component + '.' + name);
}
for (const op of Object.values(browser.Bes3WritePolicy.OP)) {
  if (op.component === '*') continue;
  const entry = util.entryOf(op.component, op.name);
  assert.ok(entry?.readable, op.id + ' has a read-back address');
  if (op.address !== null) assert.equal(op.address, entry.address, op.id);
  assert.equal(entry.writable, op.id !== 'BIKE_ID', op.id + ' registry access');
}
const uuid = '00000000-0000-4000-8000-000000000001';
const idBytes = util.encodeUuidPayload(uuid);
assert.deepEqual([...idBytes.slice(0, 4)], [10, 18, 10, 16]);
assert.equal(util.decodeUuidBytes(idBytes), uuid);
for (const [component, name] of [
  ['DriveUnit', 'START_ASSIST_MODE_CONFIGURATION'],
  ['RemoteControl', 'TIME_FORMAT'], ['RemoteControl', 'UNITS'],
]) {
  const entry = util.entryOf(component, name);
  for (const [value, option] of Object.entries(entry.enumTable)) {
    if (Number(value) < 0) continue;
    assert.equal(decodeTyped(entry.address, util.encodeEnumArg(Number(value))).value, option.name);
  }
}
const language = util.entryOf('RemoteControl', 'LANGUAGE');
for (const code of ['de', 'en-GB']) {
  assert.equal(decodeTyped(language.address, util.encodeStringArg(code)).value, code);
}
const clock = util.entryOf('RemoteControl', 'TIME');
assert.deepEqual([...buildReadRequestFrame(clock.address, 17)], [0x30, 5, 14, 16, 0xa0, 0x22, 1]);
assert.deepEqual([...util.previewWriteFrame(clock.address, [8, 2])], [0x30, 7, 14, 16, 0xa0, 0x22, 0x20, 8, 2]);
for (const seconds of [-1, 0, 1, 64, epoch]) {
  assert.equal(decodeTyped(clock.address, util.encodeSignedArg(seconds)).value, seconds);
}
for (const invalid of [NaN, Infinity, 1.1, Number.MAX_SAFE_INTEGER]) {
  assert.throws(() => util.encodeSignedArg(invalid), /range/);
}
const draft = browser.Bes3Preferences.prepare(clock, { status: 'ok', hex: '' }, 'now', {}, util);
const clockBytes = draft.hex.split(' ').map(b => parseInt(b, 16));
assert.equal(decodeTyped(clock.address, clockBytes).value, epoch, 'guided clock decodes to the staged instant');
const service = util.entryOf('RemoteControl', 'SERVICE_DUE');
const reminder = { timestamp: epoch, odometer: 987654 };
assert.deepEqual({ ...decodeTyped(service.address, util.encodeServiceDue(reminder)).value }, reminder);
assert.deepEqual([...util.encodeServiceDue({ timestamp: 0, odometer: 0 })], []);
assert.deepEqual([...util.encodeServiceDue({ timestamp: 64, odometer: 0 })], [10, 3, 8, 128, 1]);
assert.deepEqual([...util.encodeServiceDue({ timestamp: 0, odometer: 1500 })], [16, 220, 11]);

// A truncated read must never confirm an "off" request. An empty successful
// read is different: proto3 can omit the default false value entirely.
for (const name of ['BIKE_LIGHT_AVAILABLE', 'HIGH_POWER_PORT_ACTIVE', 'LOW_POWER_PORT_ACTIVE']) {
  const flag = bytes => util.interpret('DriveUnit', name, util.addrOf('DriveUnit', name), bytes).value;
  assert.equal(flag([]), false);
  assert.equal(flag([8, 0]), false);
  assert.equal(flag([8, 1]), true);
  assert.equal(flag([8]), null);
  assert.equal(flag([8, 0x80]), null);
  assert.equal(flag([8, 0x81]), null);
}

const temperature = util.entryOf('Battery', 'PRESENT_PACK_TEMPERATURE');
for (const n of [-12.5, 0, 25.1]) {
  const bytes = util.encodeLabNumber(temperature, String(n));
  assert.equal(decodeTyped(temperature.address, bytes).value, n);
}
const distance = util.entryOf('DriveUnit', 'ODOMETER');
for (const invalid of ['', ' ', '-1', '0.5', 'Infinity', 'NaN', '4294967296']) {
  assert.equal(util.encodeLabNumber(distance, invalid).length, 0, 'reject invalid unsigned value ' + invalid);
}
assert.equal(util.encodeLabNumber(temperature, '1.23').length, 0);
assert.equal(decodeTyped(distance.address, util.encodeLabNumber(distance, '1203')).value, 1203);
console.log('Reviewed registry, frame layout and signed editor round trips passed.');

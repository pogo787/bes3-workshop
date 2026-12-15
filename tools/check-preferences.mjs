import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../web/workshop/preferences.js';

const registry = JSON.parse(readFileSync(new URL('../src/address-registry.json', import.meta.url))).addresses;
const entry = name => registry.find(item => item.name === name);
const util = {
  toHex: bytes => bytes.map(b => b.toString(16).padStart(2, '0')).join(' '),
  encodeEnumArg: value => [8, value],
  encodeStringArg: value => [10, value.length, ...new TextEncoder().encode(value)],
  encodeSignedArg: seconds => {
    assert.ok(Math.abs(Date.now() / 1000 - seconds) < 2);
    return [8, 1];
  },
};
const prepare = (name, choice, hex, extra = {}) => globalThis.Bes3Preferences.prepare(
  entry(name), { status: 'ok', hex, ...extra }, choice, { 'en-GB': 'English', 'de-DE': 'German', en: 'English', de: 'German' }, util);
assert.equal(prepare('UNITS', '1', '').hex, '08 01');
assert.throws(() => prepare('UNITS', '0', ''), /Already/);
assert.throws(() => prepare('UNITS', '0', '08 00'), /Already/);
assert.throws(() => prepare('UNITS', '-1', ''), /supported/);
assert.throws(() => prepare('UNITS', '1', '', { status: 'declined' }), /supported/);
assert.equal(prepare('LANGUAGE', 'de', '0a 02 65 6e', { value: 'en' }).hex, '0a 02 64 65');
assert.throws(() => prepare('LANGUAGE', 'en-GB', '0a 02 64 65', { value: 'de' }), /supported/);
assert.throws(() => prepare('LANGUAGE', 'en-GB', ''), /supported/);
assert.equal(prepare('LANGUAGE', 'en-GB', '0a 05 64 65 2d 44 45', { value: 'de-DE' }).hex, '0a 05 65 6e 2d 47 42');
assert.throws(() => prepare('LANGUAGE', 'invalid', ''), /supported/);
assert.equal(prepare('START_ASSIST_MODE_CONFIGURATION', '1', '08 03').hex, '08 01');
assert.throws(() => prepare('START_ASSIST_MODE_CONFIGURATION', '0', '08 01'), /supported/);
assert.throws(() => prepare('START_ASSIST_MODE_CONFIGURATION', '3', '08 01'), /supported/);
const start = id => globalThis.Bes3Preferences.prepare(entry('START_ASSIST_MODE_CONFIGURATION'),
  { status: 'ok', hex: '08 01' }, id, {}, util, { 'DriveUnit.ACTIVE_ASSIST_MODES': { status: 'ok', value: [1, 2] } });
assert.equal(start('4').hex, '08 04');
assert.throws(() => start('5'), /supported/);
assert.equal(prepare('TIME', 'now', '').hex, '08 01');
assert.equal(prepare('WALK_ASSIST_CONFIGURATION', '1', '10 90 03').hex, '08 01 10 90 03');
assert.equal(prepare('WALK_ASSIST_CONFIGURATION', '0', '08 01 10 90 03').hex, '08 00 10 90 03');
for (const hex of ['10 01', '10 d8 04']) {
  assert.equal(prepare('WALK_ASSIST_CONFIGURATION', '1', hex).hex, '08 01 ' + hex);
}
for (const hex of ['', '10 00', '10 d9 04', '10 81 00', '10 ff ff 01', '08 01', '10 90', '10 90 03 18 04', '08 02 10 90 03']) {
  assert.throws(() => prepare('WALK_ASSIST_CONFIGURATION', '1', hex), /recognised/);
}
const live = {
  'DriveUnit.SERIAL_NUMBER': { status: 'ok', hex: '0a 01 41' },
  'RemoteControl.UNITS': { status: 'ok', hex: '08 01' },
  'RemoteControl.TIME': { status: 'ok', hex: '08 05' },
  'DriveUnit.WALK_ASSIST_CONFIGURATION': { status: 'ok', hex: '08 01 10 90 03' },
};
const backup = { simulated: true, values: { ...live,
  'RemoteControl.UNITS': { status: 'ok', hex: '' },
  'RemoteControl.TIME': { status: 'ok', hex: '08 03' },
  'DriveUnit.WALK_ASSIST_CONFIGURATION': { status: 'ok', hex: '10 80 03' },
} };
const restore = data => globalThis.Bes3Preferences.restoreChoices(data, live, true, registry, {}, util);
assert.deepEqual([...restore(backup)], [['RemoteControl.UNITS', '0']]);
assert.throws(() => restore({ ...backup, simulated: false }), /drive unit/);
assert.throws(() => restore({ ...backup, anonymized: true }), /drive unit/);
backup.values['DriveUnit.SERIAL_NUMBER'] = { status: 'ok', hex: '0a 01 42' };
assert.throws(() => restore(backup), /drive unit/);

const reading = hex => ({ status: 'ok', hex });
const current = {
  'DriveUnit.LOW_POWER_PORT_ACTIVE': reading('08 01'),
  'DriveUnit.HIGH_POWER_PORT_ACTIVE': reading(''),
  'DriveUnit.BIKE_LIGHT_AVAILABLE': { status: 'ok', value: true },
  'DriveUnit.BIKE_LIGHT_CONFIGURATION': reading('08 02'),
  'RemoteControl.SERVICE_DUE': reading(''),
  'DriveUnit.ODOMETER': { status: 'ok', value: 1000 },
};
const saved = { values: {
  'DriveUnit.LOW_POWER_PORT_ACTIVE': reading(''),
  'DriveUnit.HIGH_POWER_PORT_ACTIVE': reading('08 00'),
  'DriveUnit.BIKE_LIGHT_CONFIGURATION': reading('08 03'),
  'RemoteControl.SERVICE_DUE': reading('10 d0 0f'),
} };
const codecs = { ...util, decodeServiceDue: () => ({ timestamp: 0, odometer: 2000 }),
  encodeServiceDue: () => [16, 208, 15] };
const defaults = () => globalThis.Bes3Preferences.cardDefaults(saved, current, codecs);
assert.deepEqual(defaults(), { ports: { LOW: 'disable' }, light: 3, service: { date: null, km: 1 } });
current['DriveUnit.ODOMETER'].value = 2500;
current['DriveUnit.BIKE_LIGHT_AVAILABLE'].value = false;
saved.values['DriveUnit.LOW_POWER_PORT_ACTIVE'] = reading('08 05');
assert.deepEqual(defaults(), {});

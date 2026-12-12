import assert from 'node:assert/strict';
import '../web/workshop/diagnostic-scan.js';

const { createScan } = globalThis.Bes3DiagnosticScan;
function entry(name, options = {}) {
  return { component: 'Battery', readable: true, kind: 'uint', name, ...options };
}
const entries = [
  entry('STATE_OF_HEALTH'),
  entry('STATE_OF_CHARGE'),
  entry('OTHER', { kind: 'unknown' }),
  entry('EXECUTE_INFORMATION_MANAGER_COMMAND_RIDER'),
  entry('KEY_DEVICE'),
  entry('RESET_SETTINGS'),
  entry('PROCEDURE', { kind: 'rpc' }),
  entry('ASSIST_MODE_UP', { notes: 'CallableDataPoint<Boolean, Unit>' }),
  entry('REQUEST_SERVICE_CHARGE'),
  entry('DEBUG_TAKE_SCREENSHOT'),
  entry('ENABLE_BUTTON_TEST_MODE'),
  entry('CONFIGURED_SMARTPHONES'),
  entry('BLE_DEVICE_ADDRESS'),
  entry('UNREADABLE', { readable: false }),
  entry('MISSING', { component: 'Battery2' }),
].map((row, address) => ({ ...row, address }));
entries.push({ ...entries[0] });
const calls = [];
const workshop = {
  state: { values: {}, components: { Battery: true }, mode: 'demo', transportKind: 'demo' },
  isLive: true,
  async readKey(component, name) {
    calls.push(name);
    assert.equal(component, 'Battery');
    if (calls.length === 1) scan.pause();
    return { status: calls.length === 1 ? 'declined' : 'ok' };
  },
};
let clock = 0;
const scan = createScan(workshop, entries, () => clock += 100);
assert.equal(scan.quick.length, 2);
assert.equal(scan.full.length, 3);
await scan.run('quick');
assert.equal(scan.done, 1);
assert.equal(scan.received, 0);
assert.equal(scan.elapsedMs, 200);
clock += 60000;
await scan.run('resume');
assert.equal(scan.elapsedMs, 400, 'time spent paused is excluded');
assert.deepEqual(calls, ['STATE_OF_HEALTH', 'STATE_OF_CHARGE']);
assert.equal(scan.received, 1);
workshop.busy = true;
await scan.run('full');
assert.equal(calls.length, 2);
workshop.busy = false;
workshop.readKey = async () => { throw new Error('test interruption'); };
await scan.run('full');
assert.equal(scan.done, 0);
assert.equal(scan.elapsedMs, 100, 'a new scan starts its own timer');
assert.equal(scan.running, false);
workshop.readKey = async () => {
  workshop.busy = true;
  return { status: 'ok' };
};
await scan.run('resume');
assert.equal(scan.done, 1);
workshop.busy = false;
workshop.readKey = async () => {
  workshop.state.values = {};
  return { status: 'ok' };
};
await scan.run('resume');
assert.equal(scan.done, 1);
assert.equal(scan.available(), false);
for (const mode of ['file', 'reading', 'connecting']) {
  workshop.state.mode = mode;
  assert.equal(createScan(workshop, entries).available(), false);
}
const { bindSession } = globalThis.Bes3DiagnosticScan;
let finishRead;
const pending = {
  ...workshop, busy: false, on() {},
  state: { ...workshop.state, mode: 'demo', values: {} },
  isStandardRead: (_, name) => name === 'STATE_OF_CHARGE',
  readKey: () => new Promise(resolve => { finishRead = resolve; }),
};
const active = bindSession(pending, entries);
assert.deepEqual(active.quick.map(e => e.name), ['STATE_OF_HEALTH']);
const running = active.run('full');
const pause = globalThis.Bes3DiagnosticScan.pauseActive(pending);
assert.equal(active.stopping, true);
finishRead({ status: 'ok' });
await pause;
assert.equal(active.running, false);
await running;
assert.equal(active.done, 1);
function connection(hex) {
  return {
    values: { 'DriveUnit.SERIAL_NUMBER': { status: 'ok', hex } },
    components: { Battery: true }, mode: 'ready', transportKind: 'usb',
  };
}
for (const next of ['abcd', '1234', '']) {
  const reads = [];
  let lost;
  const bike = {
    state: connection('abcd'), isLive: true,
    on(event, handler) {
      assert.equal(event, 'connectionlost');
      lost = handler;
    },
    async readKey(component, name) {
      reads.push(name);
      if (reads.length === 2) {
        bike.state.connectionLost = true;
        lost();
        return null;
      }
      return { status: 'ok' };
    },
  };
  await bindSession(bike, entries).run('quick');
  bike.state = connection(next);
  const reconnect = bindSession(bike, entries);
  assert.equal(reconnect.done, next === 'abcd' ? 1 : 0);
  await reconnect.run('resume');
  assert.equal(reads.length, next === 'abcd' ? 3 : 2);
  assert.equal(reads.at(-1), 'STATE_OF_CHARGE');
}
console.log('Diagnostic scan selection, pause, recovery and session isolation passed.');

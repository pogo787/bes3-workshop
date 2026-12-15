import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const browser = vm.createContext({ addEventListener() {}, Uint8Array });
browser.window = browser;
for (const file of ['debug-log.js', 'workshop/trace-analysis.js', 'workshop/trace-view.js']) {
  vm.runInContext(readFileSync(new URL('../web/' + file, import.meta.url), 'utf8'), browser);
}
const { Bes3DebugLog: log, Bes3TraceView: view } = browser;
const analysis = browser.Bes3TraceAnalysis;
const sample = view.parse(JSON.stringify(analysis.example()));
assert.deepEqual({ ...analysis.metrics(sample.entries) }, {
  events: 15, operations: 5, problems: 1, timeouts: 1, replies: 4, median: 18, p95: 25,
});
assert.equal(analysis.metrics([]).median, null);
assert.equal(analysis.metrics([]).p95, null);
const mixed = [
  { category: 'write', result: 'ok', op: 1, duration: 0 },
  { category: 'verify', result: 'declined', op: 1, duration: 20, problem: true },
  { category: 'write', result: 'verified', op: 1, duration: 2000 },
  { category: 'rpc', result: 'timeout', op: 2, duration: 5000, problem: true },
];
assert.deepEqual({ ...analysis.metrics(mixed) }, {
  events: 4, operations: 2, problems: 2, timeouts: 1, replies: 2, median: 10, p95: 20,
});
// The slowest of twenty replies must not become the 95th percentile.
const replies = Array.from({ length: 20 }, (_, i) =>
  ({ category: 'read', result: 'ok', duration: 20 - i, op: i }));
assert.equal(analysis.metrics(replies).p95, 19);
assert.equal(analysis.metrics(replies).median, 10.5);
assert.equal(replies[0].duration, 20, 'timing analysis preserves replay order');
const catalog = [{ address: 42, component: 'Demo', name: 'SAMPLE_FLAG', kind: 'bool' }];
assert.equal(analysis.registerList(catalog, 'flag demo')[0].address, '0x002a');
assert.equal(analysis.registerList(catalog, '0x002A')[0].key, 'Demo.SAMPLE_FLAG');
assert.equal(analysis.registerList(catalog, 'number').length, 0);
const documented = analysis.registerList([{ ...catalog[0], unit: 'km', enumTable: { '-1': 'unset', 0: 'off', 1: 'on' } }], '')[0];
assert.equal(documented.unit, 'km');
assert.equal(documented.choices.length, 2);
const write = log.begin('write', 42);
write.record('sent', 'private-payload', 7);
log.begin('verify', 42, write).record('unchanged');
log.log('error', 'private-message', 'private-detail');
const text = log.getText({ anonymize: true });
assert.doesNotMatch(text, /private|payload|message|seq"/);
const { entries } = view.parse(text);
assert.equal(entries.filter(e => view.match(e, { op: write.id })).length, 4);
assert.equal(entries.filter(e => view.match(e, { problem: true })).length, 2);
assert.ok(view.match(entries[3], { category: 'verify', result: 'unchanged', text: '0x002a' }));
const selection = entries.filter(e => view.match(e, { op: write.id, problem: true }));
const filtered = log.issueReport({ entries: selection, dropped: 3 });
const replay = view.parse(JSON.stringify(filtered));
assert.equal(replay.dropped, 3);
assert.equal(replay.entries.length, 1);
assert.equal(replay.entries[0].result, 'unchanged');
assert.equal(replay.entries[0].op, write.id);
assert.equal(replay.entries[0].duration, selection[0].duration);
assert.doesNotMatch(JSON.stringify(filtered), /private|payload|message|seq"/);
for (const extra of [
  { data: 'unexpected' }, { register: '<tag>' }, { op: -1 }, { id: Number.MAX_SAFE_INTEGER + 1 },
  { durationMs: -1 }, { ms: 1.5 }, { problem: 'false' }, { category: 'a'.repeat(25) },
]) {
  const report = JSON.parse(text);
  Object.assign(report.events[0], extra);
  assert.throws(() => view.parse(JSON.stringify(report)), /event/);
}
assert.throws(() => view.parse(' '.repeat(2000001)), /size/);
for (let i = 0; i < 4000; i++) log.log('usb', 'synthetic');
const full = log.issueReport();
assert.equal(full.dropped, entries.length);
assert.equal(analysis.metrics(view.parse(JSON.stringify(full)).entries).events, 4000);
full.events.push(full.events[0]);
assert.throws(() => view.parse(JSON.stringify(full)), /schema/);
console.log('Trace checks passed.');

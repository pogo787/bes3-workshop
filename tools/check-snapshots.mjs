// Synthetic backup and comparison checks. Run with node tools/check-snapshots.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const window = {};
const script = readFileSync(new URL('../web/workshop/snapshots.js', import.meta.url), 'utf8');
vm.runInNewContext(script, { window, Blob });
const { parse, compare, insert, beforeChange } = window.Bes3Snapshots;
const fixture = values => parse(JSON.stringify({ tool: 'BES3 Workshop', values }));
const a = fixture({
  off: { value: false }, charge: { value: 0 }, stale: { status: 'failed' },
  hidden: { display: 'same', hex: 'ab' }, old: {}, stable: { display: '<b>' },
});
const b = fixture({
  off: { value: true }, charge: { value: 1 }, stale: { status: 'ok' },
  hidden: { display: 'same', hex: 'cd' }, fresh: {}, stable: { display: '<b>' },
});
assert.equal(compare(a, a).length, 0);
const diff = compare(a, b);
assert.equal(diff.length, 6);
assert.equal(diff.find(d => d.key === 'off').from, 'false');
assert.equal(diff.find(d => d.key === 'charge').from, '0');
assert.equal(diff.find(d => d.key === 'hidden').reason, 'Bytes differ');
assert.equal(diff.find(d => d.key === 'stale').reason, 'Status');
assert.equal(diff.find(d => d.key === 'old').reason, 'Removed');
assert.equal(diff.find(d => d.key === 'fresh').reason, 'Added');
assert.throws(() => parse('{'), /Invalid JSON/);
assert.throws(() => parse('{}'), /Expected/);
assert.throws(() => fixture([]), /Expected/);
assert.throws(() => fixture({ x: null }), /Expected/);
assert.throws(() => parse(' '.repeat(8 * 1024 * 1024 + 1)), /8 MB/);
const rows = new Map();
const backups = {
  add(entry) { rows.set(entry.id, entry); },
  getAllKeys() { return { result: [...rows.keys()], set onsuccess(fn) { fn(); } }; },
  delete(key) { rows.delete(key); },
};
for (let id = 1; id <= 25; id++) insert(backups, { id });
assert.equal(rows.size, 20);
assert.equal([...rows.keys()][0], 6);
let captured = false;
beforeChange(() => { captured = true; }, assert.fail);
assert.equal(captured, false);
const { trends } = window.Bes3Snapshots;
const sample = (n, pack = '02 aa') => fixture({
  'DriveUnit.SERIAL_NUMBER': { status: 'ok', hex: '01 ab' },
  'Battery.SERIAL_NUMBER': { status: 'ok', hex: pack },
  'DriveUnit.ODOMETER': { status: 'ok', value: 1000 * n },
  'Battery.STATE_OF_HEALTH': { status: 'ok', value: 100 - n },
  'Battery.NUMBER_OF_FULL_CHARGE_CYCLES': { status: 'ok', value: n },
  'Battery.DELIVERED_WH_OVER_LIFETIME': { status: 'ok', value: n * 500 },
});
assert.equal(compare(fixture({ x: { display: '1', value: 1 } }), fixture({ x: { display: '1', value: 1.01 } }))[0].to, '1.01');
assert.equal(trends(sample(3), sample(0)).warnings.length, 1);
assert.equal(trends(sample(0), sample(3)).warnings.length, 0);
const first = sample(0);
const second = sample(2, '02 AA');
assert.deepEqual(Array.from(trends(first, second).rows, r => r.delta), [2, -2, 2, 1]);
assert.equal(trends(first, sample(3, '03 bb')).rows.length, 1);
assert.equal(trends(first, { ...second, simulated: true }).rows.length, 0);
assert.equal(trends(first, { ...second, anonymized: true }).rows.length, 0);
assert.equal(trends({ ...first, generatedAt: '2026-03-02' }, { ...second, generatedAt: '2026-03-01' }).rows.length, 0);
for (const hex of ['', '00 00', 'ff ff', '****', 'bb cc']) {
  const other = sample(2);
  other.values['DriveUnit.SERIAL_NUMBER'].hex = hex;
  assert.equal(trends(first, other).rows.length, 0);
}
// A replaced second pack must not hide valid trends from the first one.
const dual = (n, hex) => fixture({
  ...sample(n).values,
  'Battery2.SERIAL_NUMBER': { status: 'ok', hex },
  'Battery2.STATE_OF_HEALTH': { status: 'ok', value: 95 - n },
});
const pair = dual(0, '04 cd');
const matched = trends(pair, dual(2, '04 CD'));
assert.equal(matched.warnings.length, 0);
assert.deepEqual(Array.from(matched.rows, row => row.component),
  ['DriveUnit', 'Battery', 'Battery', 'Battery', 'Battery2']);
const replaced = trends(pair, dual(2, '05 cd'));
assert.deepEqual(Array.from(replaced.rows, row => row.component),
  ['DriveUnit', 'Battery', 'Battery', 'Battery']);
assert.match(replaced.warnings[0], /Battery 2/);
second.values['Battery.STATE_OF_HEALTH'].status = 'timeout';
second.values['Battery.NUMBER_OF_FULL_CHARGE_CYCLES'].value = -1;
assert.equal(trends(first, second).rows.length, 2);
assert.equal(trends(a, b).rows.length, 0);
console.log('Snapshot checks passed.');

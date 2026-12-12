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
console.log('Snapshot checks passed.');

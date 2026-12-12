// Synthetic report checks. Run with node tools/check-print-report.mjs.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const window = {};
const script = readFileSync(new URL('../web/workshop/print-report.js', import.meta.url), 'utf8');
vm.runInNewContext(script, { window });
const { model, fileName, plainText } = window.Bes3PrintReport;
const fixture = {
  source: 'file', simulated: true, readAt: new Date(0), odoKm: 100.5, soc: 0, cycles: null,
  battery2: { soc: 25 }, keyLock: 'private', bikeId: 'private', brand: 'private',
  issuesScanned: true, issuesTruncated: true, issues: [{ code: 'A0B1C2', title: 'private' }, { code: 'private' }],
};
const report = model(fixture);
assert.ok(report.title && report.source && report.date);
assert.doesNotMatch(JSON.stringify(report), /private|undefined/);
assert.equal(report.sections.length, 4);
assert.equal(report.sections[1].rows[0][1], '0 %');
assert.equal(report.sections[1].rows[2][1], '—');
assert.equal(report.sections[2].rows[0][1], '25 %');
assert.equal(report.sections[3].codes, 'A0B1C2');
assert.match(report.sections[3].label, /2\+$/);
const text = plainText(report);
assert.ok(text.includes(report.title) && text.includes(report.source));
assert.match(text, /A0B1C2/);
assert.doesNotMatch(text, /private|undefined/);
const product = code => ({ comps: [{ key: 'DriveUnit', present: true, code }] });
assert.equal(fileName(product('BDU3740')), 'bes3-summary-BDU3740.txt');
assert.equal(fileName(fixture), 'bes3-summary.txt');
for (const code of ['BDU3740-private', 'BDU3740/../', 'BDU9999', 'private', 12345, ['BDU3740']]) {
  assert.equal(fileName(product(code)), 'bes3-summary.txt');
}
assert.equal(model(fixture).sections[0].rows[0][1], '100.5 km');
assert.equal(model(fixture).source, 'Simulated data');
const offline = model({ ...fixture, simulated: false, issues: [], issuesScanned: false });
assert.equal(offline.source, 'Saved readout');
assert.doesNotMatch(plainText(offline), /Deep discharges/);
assert.match(plainText(model({ ...fixture, battery2: { deepDischarges: 0 } })), /Deep discharges\t0/);
assert.match(offline.sections[3].label, /Not checked/);
console.log('Print report checks passed.');

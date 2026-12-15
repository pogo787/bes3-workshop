// Synthetic report checks. Run with node tools/check-print-report.mjs.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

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
assert.match(text, /github\.com\/pogo787\/bes3-workshop/);
assert.doesNotMatch(text, /private|undefined/);
const product = code => ({ comps: [{ key: 'DriveUnit', present: true, code }] });
assert.equal(fileName(product('BDU3740')), 'bes3-summary-BDU3740.txt');
assert.equal(fileName(fixture), 'bes3-summary.txt');
for (const code of ['BDU3740-private', 'BDU3740/../', 'BDU9999', 'private', 12345, ['BDU3740']]) {
  assert.equal(fileName(product(code)), 'bes3-summary.txt');
}
assert.equal(model(fixture).sections[0].rows[0][1], '100.5 km');
assert.equal(model(fixture).source, 'Simulated data');
for (const [service, expected] of [
  [{ readState: 'missing', set: false }, 'Not read'],
  [{ readState: 'failed', set: false }, 'Read failed'],
  [{ readState: 'read', set: false }, 'Not set'],
  [{ readState: 'read', set: true, odometer: 1500000 }, '1,500 km'],
  [{ readState: 'read', set: true, odometer: 1500000, dueAtRead: true }, '1,500 km · Service due'],
]) {
  const rows = model({ ...fixture, service }).sections[0].rows;
  assert.equal(rows.find(([key]) => key === 'Service interval')[1], expected);
}
const offline = model({ ...fixture, simulated: false, issues: [], issuesScanned: false });
assert.equal(offline.source, 'Saved readout');
assert.doesNotMatch(plainText(offline), /Deep discharges/);
assert.match(plainText(model({ ...fixture, battery2: { deepDischarges: 0 } })), /Deep discharges\t0/);
assert.match(offline.sections[3].label, /Not checked/);
const german = model({ ...fixture, charging: false, lightReserve: true }, { language: 'de' });
assert.equal(german.sections[0].rows[0][1], '100,5 km');
assert.equal(german.sections[1].label, 'Akku 1');
assert.match(plainText(german), /Ladevorgang aktiv\tNein/);
assert.match(plainText(german), /Lichtreserve erreicht\tJa/);
assert.doesNotMatch(plainText(german), /private|undefined/);

// Inspect the actual jsPDF page streams before compression, with no files on disk.
window.jspdf = createRequire(import.meta.url)('../web/vendor/jspdf.umd.min.js');
vm.runInNewContext(readFileSync(new URL('../web/workshop/report-pdf.js', import.meta.url), 'utf8'), { window });
const bike = {
  ...fixture, brand: 'Demo', modelId: 'private-model', oemBikeId: 'private-bike',
  issues: [{ code: 'A0B1C2', component: 'Battery', activationCount: 2 }],
  comps: [{ key: 'Battery', present: true, serial: 'private-serial', sw: '2.5.3', part: 'Demo' }],
  modes: [{ name: 'ECO', color: '#78be20', distance: 5000, energy: 56, udam: { maximumMotorTorque: 50 } }],
};
const make = (language, opts = {}) => {
  const doc = window.Bes3WorkshopReport.build(bike, {
    ref: 'private-reference', notes: 'private-notes', language, ...opts,
  });
  const bytes = Buffer.from(doc.output('arraybuffer'));
  assert.ok(bytes.length > 1000);
  const links = Array.from(bytes.toString('latin1').matchAll(/\/URI\s*\(([^)]+)\)/g), match => match[1]);
  assert.deepEqual(links, Array(doc.getNumberOfPages()).fill('https://github.com/pogo787/bes3-workshop'));
  for (const page of doc.internal.pages.slice(1)) {
    assert.equal(page.filter(row => row.includes('github.com/pogo787/bes3-workshop')).length, 1);
  }
  return doc.internal.pages.flat().join('\n');
};
for (const language of ['en', 'de']) {
  const pdf = make(language);
  assert.match(pdf, language === 'de' ? /eBike-Diagnosebericht/ : /eBike diagnostic report/);
  assert.match(pdf, language === 'de' ? /100,5 km/ : /100\.5 km/);
  assert.match(pdf, /A0B1C2/);
  assert.match(pdf, language === 'de' ? /Kundenreferenz und Notizen ausgeblendet/ : /Customer reference and notes withheld/);
  assert.match(pdf, /github\.com\/pogo787\/bes3-workshop/);
  assert.doesNotMatch(pdf, /Robert Bosch GmbH|rweijnen|radiohound|revlat|BikeBridge|SelfBike|Bosch Help Center/);
  assert.doesNotMatch(pdf, /private|undefined|NaN/);
  assert.match(pdf, /50 Nm/);
  assert.match(pdf, language === 'de' ? /Hardwareversion/ : /Hardware version/);
}
const identified = make('en', { anonymize: false, notes: 'text '.repeat(5000) + 'last-line' });
assert.match(identified, /private-serial/);
assert.match(identified, /private-reference/);
assert.match(identified, /last-line/);
const extras = {
  shop: 'private-shop', bikeRef: 'private-bike-ref', advice: 'private-advice',
  changes: [{ label: 'private-operation', status: 'Verified', before: 'off', requested: 'on', after: 'on' }],
};
for (const language of ['en', 'de']) {
  const anonymous = make(language, extras);
  assert.doesNotMatch(anonymous, /private-|Last write results|Letzte Schreibergebnisse/);
  const expanded = make(language, { ...extras, anonymize: false });
  for (const word of ['private-shop', 'private-bike-ref', 'private-advice', 'private-operation']) assert.ok(expanded.includes(word));
  assert.match(expanded, language === 'de' ? /Letzte Schreibergebnisse/ : /Last write results/);
  assert.doesNotMatch(plainText(model(bike, { ...extras, language, anonymize: false })), /private-/);
}

// Exercise privacy and object URL ownership independently of PDF rendering.
const revoked = [];
const builds = [];
const button = {};
const elements = Object.fromEntries(['view-report', 'rRef', 'rNotes', 'rLanguage', 'rAnon', 'rShop', 'rBike', 'rAdvice', 'rLogo', 'rChanges', 'rRemoveLogo', 'pdfPreview']
  .map(id => [id, { setAttribute() {}, querySelector: () => button }]));
let pending;
let downloaded;
const viewWindow = {
  Bes3WorkshopReport: {
    build(data, options) {
      builds.push(options);
      return { output: () => 'blob:demo-' + builds.length };
    },
  },
};
vm.runInNewContext(readFileSync(new URL('../web/workshop/report-view.js', import.meta.url), 'utf8'), {
  window: viewWindow,
  URL: { createObjectURL: blob => blob, revokeObjectURL: url => revoked.push(url) },
  setTimeout(fn) { pending = fn; return 1; },
  clearTimeout() { pending = null; },
});
const view = viewWindow.Bes3ReportView({
  document: {
    getElementById: id => elements[id],
    createElement: () => ({ click() { downloaded = this.href; } }),
  },
  summary: () => fixture, localISODate: () => '2026-01-01', toast() {},
  connBanner: () => '', esc: String,
});
view.syncLanguage('de');
view.render();
assert.equal(builds[0].language, 'de');
assert.equal(elements.rNotes.disabled, true);
view.download();
assert.equal(downloaded, 'blob:demo-1');
assert.equal(builds.length, 1, 'download reuses the visible PDF');
elements.rAnon.onchange({ target: { checked: false } });
view.recordBatch(extras.changes);
elements.rChanges.onchange({ target: { checked: true } });
assert.equal(builds.at(-1).changes, extras.changes);
elements.rShop.oninput({ target: { value: extras.shop } });
elements.rBike.oninput({ target: { value: extras.bikeRef } });
elements.rAdvice.oninput({ target: { value: extras.advice } });
elements.rNotes.oninput({ target: { value: 'private-note' } });
elements.rRef.oninput({ target: { value: 'private-reference' } });
assert.equal(button.disabled, true);
pending();
assert.equal(builds.at(-1).notes, 'private-note');
assert.equal(builds.at(-1).shop, extras.shop);
elements.rAnon.onchange({ target: { checked: true } });
assert.equal(builds.at(-1).notes, '');
assert.equal(builds.at(-1).ref, '');
assert.doesNotMatch(JSON.stringify(builds.at(-1)), /private-/);
elements.rLanguage.onchange({ target: { value: 'en' } });
view.syncLanguage('de');
elements.rAnon.onchange({ target: { checked: false } });
assert.equal(builds.at(-1).language, 'en', 'explicit report language is retained');
elements.rNotes.oninput({ target: { value: 'pending-note' } });
view.reset();
assert.equal(pending, null);
assert.equal(elements['view-report'].innerHTML, '');
assert.deepEqual(revoked, builds.map((_, i) => 'blob:demo-' + (i + 1)));
view.render();
assert.equal(builds.at(-1).anonymize, true);
elements.rAnon.onchange({ target: { checked: false } });
assert.equal(builds.at(-1).ref, '');
assert.equal(builds.at(-1).notes, '');
assert.doesNotMatch(JSON.stringify(builds.at(-1)), /private-/);
view.release();
console.log('Print report checks passed.');

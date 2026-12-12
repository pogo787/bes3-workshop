import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Keep even the synthetic custom catalog isolated from persistent storage.
const window = {};
const script = new URL('../web/workshop/issues.js', import.meta.url);
runInNewContext(readFileSync(script, 'utf8'), { window });
const catalog = window.Bes3Issues;
const unknown = { component: 'Battery2', issueId: 0xabcdef, activationCount: 2 };
const enriched = catalog.enrich(unknown);
assert.equal(enriched.code, 'ABCDEF');
assert.equal(enriched.severity, null);
assert.equal(enriched.activationCount, 2);
assert.match(enriched.helpUrl, /error\/ABCDEF$/);
assert.match(enriched.measures, /charge level/);
assert.match(enriched.source, /Workshop guidance/);
assert.match(catalog.enrich({ ...unknown, component: 'DriveUnit' }).measures, /assist mode/);
assert.match(catalog.enrich({ ...unknown, component: 'Unknown' }).measures, /occurrence count/);
assert.equal(catalog.enrich({ component: 'Battery' }).title, '');
const known = catalog.enrich({ component: 'RemoteControl', issueId: 0x112000 });
assert.equal(known.severity, 'ERROR');
assert.equal(known.source, 'Bosch eBike Help Center');
catalog.setUserCatalog('Synthetic', { issues: { ABCDEF: { title: 'Fixture' } } });
assert.equal(catalog.enrich(unknown).title, 'Fixture');
assert.equal(catalog.enrich(unknown).measures, '');
catalog.clearUserCatalog();
assert.equal(catalog.enrich(unknown).measures, enriched.measures);
console.log('Fault guidance and catalog precedence fixtures passed.');

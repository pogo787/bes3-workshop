// Hardware-free catalog and preference checks. Browser checks cover DOM updates.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../web/workshop/locale.js', import.meta.url), 'utf8');
function load(localStorage) {
  const context = { localStorage };
  vm.runInNewContext(source, context);
  return context.Bes3Locale;
}

const storage = new Map();
const preference = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
const locale = load(preference);
assert.equal(locale.language, 'en');
assert.equal(locale.t('Write'), 'Write');
assert.equal(locale.t('Range planner', 'de'), 'Reichweitenplaner');
assert.equal(locale.t('Historical average', 'de'), 'Bisheriger Durchschnitt');
assert.equal(locale.t('Write', 'de'), 'Schreiben');
locale.set('de');
assert.equal(load(preference).language, 'de');
assert.equal(locale.t('Report', 'en'), 'Report');
assert.equal(locale.t('  Connect via USB '), '  Über USB verbinden ');
assert.equal(locale.t('Pending changes (2)'), 'Vorgemerkte Änderungen (2)');
assert.equal(locale.t('1,250.3 km'), '1.250,3 km');
assert.equal(locale.t('13 Dec 2026'), '13. Dez 2026');
assert.equal(locale.t('Connection lost'), 'Verbindung unterbrochen');
assert.equal(locale.t('Log & Debug'), 'Protokoll & Debug');
assert.equal(locale.t('Delete backup $& from this browser?'), 'Sicherung $& aus diesem Browser löschen?');
for (const value of ['08 00', 'DriveUnit.BIKE_ID', 'Bluetooth (MCSP)', '12.3.4', '1.5', '20:31:06', '', null]) {
  assert.equal(locale.t(value), value);
}
locale.set('fr');
assert.equal(locale.language, 'de');
locale.set('en');
assert.equal(load(preference).language, 'en');
const privateMode = load({ getItem() { throw Error('private'); }, setItem() { throw Error('private'); } });
privateMode.set('de');
assert.equal(privateMode.t('Report'), 'Bericht');
console.log('Language preference, catalog, units and canonical register values passed.');

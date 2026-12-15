// Exercise the browser module with synthetic counters only.
import assert from 'node:assert/strict';
import '../web/workshop/battery-check.js';

const { checkPack, estimate, render } = globalThis.Bes3BatteryCheck;
const primary = { soc: 50, soh: 95, cycles: 0, remainingWh: 300 };
const secondary = { soc: 19, soh: 79, cycles: 500, remainingWh: 60 };
const modes = [
  { distance: 30000, energy: 300 },
  { distance: 10000, energy: 180 },
  { distance: 50000, energy: null },
  { distance: 0, energy: 120 },
  { distance: 25000, energy: 0 },
  { distance: -20, energy: 100 },
];
const packs = [checkPack(primary), checkPack(secondary)];
assert.deepEqual(estimate(packs, modes), { km: 30, rate: 12, remaining: 360 });
assert.equal(estimate(packs, modes, 20).km, 24);
assert.equal(estimate(packs, [modes[0]], 25).km, 27);
assert.equal(estimate(packs, [modes[1]], 50).km, 10);
for (const reserve of [-1, 101, Infinity, NaN]) assert.ok(estimate(packs, modes, reserve).reason);
assert.ok(estimate(packs, [modes[2]], 20).reason);
assert.doesNotMatch(render({ ...primary, modes: [] }), /type="range"/);
assert.equal(estimate(packs.slice(0, 1), modes).km, 25);
assert.equal(estimate([checkPack({ remainingWh: 0 })], modes).km, 0);
assert.ok(estimate([packs[0], checkPack({})], modes).reason);
assert.ok(estimate(packs, modes.slice(2)).reason);
assert.ok(estimate(packs, []).reason);
assert.equal(packs[0].cycles, 0);
assert.equal(packs[1].notes.length, 2);
assert.deepEqual(checkPack({ soc: 20, soh: 80 }).notes, []);
assert.equal(checkPack({ soc: 0, soh: 0 }).health, 0);
assert.match(checkPack({ soc: 50, remainingWh: 0 }).notes.join(' '), /Repeat/);
for (const value of [-1, Infinity, NaN, '<img src=x>']) {
  const pack = checkPack({ remainingWh: value, soh: value, cycles: value });
  assert.equal(pack.energy, null);
  assert.equal(pack.health, null);
  assert.equal(pack.cycles, null);
}
assert.equal(checkPack({ soh: 101 }).health, null);
assert.equal(checkPack({}).deepDischarges, null);
const flags = render({ ...primary, charging: false, lightReserve: true,
  battery2: { ...secondary, charging: true, lightReserve: false } });
assert.match(flags, /Charging<\/dt><dd>Inactive.*threshold<\/dt><dd>Reached.*Battery 2.*Charging<\/dt><dd>Active.*threshold<\/dt><dd>Not reached/s);
assert.doesNotMatch(render({ charging: 'false', lightReserve: 1 }), /Charging|Light reserve threshold/);
assert.equal(checkPack({ deepDischarges: -1 }).deepDischarges, null);
assert.match(render({ ...primary, battery2: { ...secondary, deepDischarges: 0 } }), /Deep discharges<\/dt><dd>0<\/dd>/);
assert.match(render({ ...primary, thermalSeconds: 0, cyclesOnBike: 12 }), /Thermal protection<\/dt><dd>0 s/);
const html = render({ ...primary, battery2: secondary, modes });
assert.match(html, /Battery 2/);
assert.match(html, /30 km/);
assert.doesNotMatch(render({ soh: '<img src=x>' }), /<img|NaN|Infinity|Battery 2/);
assert.equal(checkPack({ deliveredWh: 5000, cycles: 10 }).whPerCycle, 500);
assert.equal(checkPack({ deliveredWh: 0, cycles: 2 }).whPerCycle, 0);
for (const cycles of [0, -1, null, NaN, '3']) assert.equal(checkPack({ deliveredWh: 10, cycles }).whPerCycle, null);
assert.doesNotMatch(render({ deliveredWh: -2, cycles: 1 }), /Lifetime energy|Average per full cycle/);
assert.match(render({ battery2: { deliveredWh: 2300, cycles: 5 } }), /Battery 2.*2.3 kWh.*460 Wh/s);

await import('../web/workshop/readout-check.js');
const { assess } = globalThis.Bes3ReadoutCheck;
const ok = value => ({ status: 'ok', value });
const values = {
  'DriveUnit.ODOMETER': ok(0), 'RemoteControl.SERVICE_DUE': ok({ timestamp: 0 }),
  'Battery.STATE_OF_CHARGE': ok(0), 'Battery.STATE_OF_HEALTH': ok(100),
  'Battery.NUMBER_OF_FULL_CHARGE_CYCLES': ok(0), 'Battery.REMAINING_ENERGY': ok(0),
};
const summary = { issuesScanned: true, service: { readState: 'read' } };
assert.equal(assess(values, summary).available, 7);
const partial = assess({ ...values, 'Battery2.STATE_OF_CHARGE': ok(-1),
  'Battery2.STATE_OF_HEALTH': { status: 'timeout', value: 95 },
  'Battery2.REMAINING_ENERGY': { status: 'declined' },
}, { ...summary, battery2: {}, issuesTruncated: true });
assert.equal(partial.available, 6);
assert.equal(partial.rows.length, 11);
assert.equal(partial.rows[2].status, 'Partial readout');
assert.deepEqual(partial.rows.slice(-4).map(row => row.status), ['Invalid reading', 'No response', 'Not read', 'Read declined']);
assert.equal(assess({}, {}).available, 0);
console.log('Battery check and assisted range fixtures passed.');

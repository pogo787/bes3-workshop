// Read-only interpretation of the existing workshop snapshot. No device I/O.
(function (root) {
  'use strict';

  const number = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
  const nonNegative = (v) => Number.isFinite(v) && v >= 0;
  const percentage = (v) => nonNegative(v) && v <= 100;

  function checkPack({ soc, soh, cycles, remainingWh, deliveredWh, cyclesOnBike, cyclesOffBike, thermalSeconds, deepDischarges, charging, lightReserve }) {
    const notes = [];
    if (soc == null) notes.push('Charge unavailable.');
    else if (!percentage(soc)) notes.push('Charge outside 0–100%.');
    else if (soc < 20) notes.push('Low charge. Plan a recharge.');

    if (soh == null) notes.push('Health unavailable.');
    else if (!percentage(soh)) notes.push('Health outside 0–100%.');
    else if (soh < 80) notes.push('Compare runtime with earlier rides at a similar load.');

    if (cycles != null && !nonNegative(cycles)) notes.push('Invalid cycle count.');
    if (remainingWh != null && !nonNegative(remainingWh)) notes.push('Invalid energy reading.');
    if (remainingWh === 0 && percentage(soc) && soc > 0) {
      notes.push('Charge reported with no remaining energy. Repeat the readout.');
    }

    const perCycle = nonNegative(deliveredWh) && nonNegative(cycles) && cycles > 0 ? deliveredWh / cycles : null;
    return {
      lifetimeWh: nonNegative(deliveredWh) ? deliveredWh : null,
      whPerCycle: Number.isFinite(perCycle) ? perCycle : null,
      energy: nonNegative(remainingWh) ? remainingWh : null,
      charging: typeof charging === 'boolean' ? charging : null,
      lightReserve: typeof lightReserve === 'boolean' ? lightReserve : null,
      notes,
      cyclesOnBike: nonNegative(cyclesOnBike) ? cyclesOnBike : null,
      cyclesOffBike: nonNegative(cyclesOffBike) ? cyclesOffBike : null,
      thermalSeconds: nonNegative(thermalSeconds) ? thermalSeconds : null,
      deepDischarges: Number.isSafeInteger(deepDischarges) && deepDischarges >= 0 ? deepDischarges : null,
      health: percentage(soh) ? soh : null,
      cycles: nonNegative(cycles) ? cycles : null,
    };
  }

  function estimate(packs, modes, reserve = 0) {
    if (!percentage(reserve)) return { reason: 'Check the reserve percentage.' };
    // Keep counters paired. Taking an arithmetic mean of the per-mode rates
    // would give a short ride the same weight as a frequently used mode.
    let distance = 0;
    let energy = 0;
    for (const mode of modes) {
      if (!Number.isFinite(mode.distance) || mode.distance <= 0 ||
          !Number.isFinite(mode.energy) || mode.energy <= 0) continue;
      distance += mode.distance;
      energy += mode.energy;
    }
    const rate = energy / (distance / 1000);
    if (packs.some((pack) => pack.energy == null)) {
      return { reason: 'Remaining energy is needed for each battery.' };
    }
    if (!Number.isFinite(rate) || rate <= 0) {
      return { reason: 'An assist mode needs both distance and energy history.' };
    }
    const remaining = packs.reduce((sum, pack) => sum + pack.energy, 0);
    const usable = remaining * (1 - reserve / 100);
    const km = usable / rate;
    if (!Number.isFinite(km)) return { reason: 'Check the recorded energy and distance.' };
    return { km, rate, remaining: usable };
  }

  function renderPack(pack, title) {
    const { health, cycles, notes, energy } = pack;
    return `<div class="card kpi">
      <h3 class="kpi__head">${title}</h3>
      <dl class="kv">
        <dt>Health</dt><dd>${health == null ? '—' : number.format(health) + ' %'}</dd>
        <dt>Full cycles</dt><dd>${cycles == null ? '—' : number.format(cycles)}</dd>
        <dt>Remaining</dt><dd>${energy == null ? '—' : number.format(energy) + ' Wh'}</dd>
        ${pack.lifetimeWh == null ? '' : `<dt>Lifetime energy delivered</dt><dd>${number.format(pack.lifetimeWh / 1000)} kWh</dd>`}
        ${pack.whPerCycle == null ? '' : `<dt>Average per full cycle</dt><dd>${number.format(pack.whPerCycle)} Wh</dd>`}
        ${pack.charging == null ? '' : `<dt>Charging</dt><dd>${pack.charging ? 'Active' : 'Inactive'}</dd>`}
        ${pack.lightReserve == null ? '' : `<dt>Light reserve threshold</dt><dd>${pack.lightReserve ? 'Reached' : 'Not reached'}</dd>`}
        ${pack.cyclesOnBike == null ? '' : `<dt>On-bike cycles</dt><dd>${number.format(pack.cyclesOnBike)}</dd>`}
        ${pack.cyclesOffBike == null ? '' : `<dt>Off-bike cycles</dt><dd>${number.format(pack.cyclesOffBike)}</dd>`}
        ${pack.thermalSeconds == null ? '' : `<dt>Thermal protection</dt><dd>${number.format(pack.thermalSeconds)} s</dd>`}
        ${pack.deepDischarges == null ? '' : `<dt>Deep discharges</dt><dd>${number.format(pack.deepDischarges)}</dd>`}
      </dl>
      ${notes.map((note) => `<p class="field__hint">${note}</p>`).join('')}
    </div>`;
  }

  function readPacks(snapshot) {
    const packs = [checkPack(snapshot)];
    if (snapshot.battery2) packs.push(checkPack(snapshot.battery2));
    return packs;
  }

  function render(snapshot, modes = snapshot.modes || []) {
    return renderPacks(readPacks(snapshot), modes);
  }

  function renderPacks(packs, modes) {
    const range = estimate(packs, modes);
    return `<section class="section" aria-label="Battery check">
      <div class="section__head"><div>
        <h2 class="section__title">Battery check</h2>
        <p class="section__sub">Workshop reminders use 20% charge and 80% reported health as rules of thumb. Manufacturer service limits may differ.</p>
      </div></div>
      <div class="grid grid--kpi">
        ${packs.map((pack, i) => renderPack(pack, packs.length === 1 ? 'Battery' : 'Battery ' + (i + 1))).join('')}
        <div class="card kpi range-planner">
          <h3 class="kpi__head">Range planner</h3>
          ${range.reason ? `<p class="field__hint">${range.reason}</p>` : `
            <output class="kpi__value" aria-label="Estimated assisted range">≈ ${number.format(range.km)} km</output>
            <div class="kpi__meta">${number.format(range.remaining)} Wh ÷ ${number.format(range.rate)} Wh/km</div>
            <label class="range-mode">Ride mode
              <select class="select"><option value="all">Historical average</option></select>
            </label>
            <label class="range-reserve"><span>Reserve from remaining energy</span><strong>0 %</strong>
              <input type="range" min="0" max="50" value="0" step="5">
            </label>
            <p class="field__hint">Based on modes with recorded distance and energy use. Battery reserves, terrain, temperature and assist level can reduce range.</p>`}
        </div>
      </div>
    </section>`;
  }

  // The planner uses only the current readout. Keep mode names out of HTML.
  function mount(el, snapshot) {
    const modes = snapshot.modes || [];
    const packs = readPacks(snapshot);
    el.innerHTML = renderPacks(packs, modes);
    const card = el.querySelector('.range-planner');
    const select = card.querySelector('select');
    if (!select) return;
    const reserve = card.querySelector('input');
    const output = card.querySelector('output');
    const detail = card.querySelector('.kpi__meta');
    for (const [index, mode] of modes.entries()) {
      if (!mode.name || mode.active === false || estimate(packs, [mode]).reason) continue;
      const option = new Option(mode.name, String(index));
      option.setAttribute('translate', 'no');
      select.add(option);
    }
    if (select.options.length === 1) select.closest('label').hidden = true;
    const update = () => {
      const percent = Number(reserve.value);
      const selected = select.value === 'all' ? modes : [modes[Number(select.value)]];
      const result = estimate(packs, selected, percent);
      card.querySelector('strong').textContent = percent + ' %';
      output.textContent = '≈ ' + number.format(result.km) + ' km';
      detail.textContent = number.format(result.remaining) + ' Wh ÷ ' + number.format(result.rate) + ' Wh/km';
    };
    select.onchange = reserve.oninput = update;
  }

  root.Bes3BatteryCheck = Object.freeze({ checkPack, estimate, render, mount });
})(globalThis);

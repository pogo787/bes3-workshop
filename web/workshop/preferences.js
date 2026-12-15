// Guided editors only prepare payloads. The workshop owns staging and verification.
(function (root) {
  'use strict';
  const labels = new Map([
    ['DriveUnit.START_ASSIST_MODE_CONFIGURATION', 'Start mode'],
    ['RemoteControl.LANGUAGE', 'Display language'],
    ['RemoteControl.UNITS', 'Units'],
    ['RemoteControl.TIME', 'Bike clock'],
    ['DriveUnit.WALK_ASSIST_CONFIGURATION', 'Walk assist'],
  ]);

  // Change only the enable flag. Preserve the bike's speed bytes verbatim.
  function walkPayload(hex, enabled) {
    const raw = hex.trim().replace(/\s+/g, ' ');
    const match = /^(?:08 (?:00|01) )?(10 (?:[89a-f][0-9a-f] )?[0-7][0-9a-f])$/i.exec(raw);
    const bytes = match?.[1].slice(3).split(' ').map(b => parseInt(b, 16)) || [];
    const speed = (bytes[0] & 127) + (bytes[1] || 0) * 128;
    if (!match || speed < 1 || speed > 600 || bytes[1] === 0) throw new Error('Walk assist needs a recognised speed setting from the bike.');
    return '08 ' + (enabled ? '01 ' : '00 ') + match[1];
  }

  function choices(entry, languages, current, values) {
    if (entry.name === 'LANGUAGE') {
      // Preserve the wire format reported by this controller.
      const code = current?.value;
      if (typeof code !== 'string' || !Object.hasOwn(languages, code)) return [];
      return Object.entries(languages).filter(([id]) => id.length === code.length);
    }
    if (entry.name === 'WALK_ASSIST_CONFIGURATION') return [['0', 'Off'], ['1', 'On']];
    if (entry.name === 'TIME') return [['now', 'Use computer time']];
    const modes = values?.['DriveUnit.ACTIVE_ASSIST_MODES'];
    const count = modes?.status === 'ok' && Array.isArray(modes.value) ? modes.value.length : 0;
    return Object.entries(entry.enumTable || {}).filter(([id]) => entry.name === 'START_ASSIST_MODE_CONFIGURATION'
      ? Number(id) >= 1 && Number(id) <= 2 + count
      : Number(id) >= 0)
      .map(([id, option]) => [id, option.label]);
  }

  function prepare(entry, current, choice, languages, util, values) {
    const key = entry.component + '.' + entry.name;
    const selected = choices(entry, languages, current, values).find(([id]) => id === choice);
    if (!labels.has(key) || !entry.writable || !entry.readable || current?.status !== 'ok' || !selected) {
      throw new Error('Read this setting and select a supported value first.');
    }
    let intended = selected[1];
    let hex;
    if (entry.name === 'WALK_ASSIST_CONFIGURATION') {
      hex = walkPayload(current.hex, choice === '1');
      if ((/^08 01 /i.test(current.hex)) === (choice === '1')) throw new Error('Already set.');
    } else if (entry.name === 'TIME') {
      const seconds = Math.floor(Date.now() / 1000);
      intended = new Date(seconds * 1000).toLocaleString();
      hex = util.toHex(util.encodeSignedArg(seconds));
    } else if (entry.name === 'LANGUAGE') {
      hex = util.toHex(util.encodeStringArg(choice));
    } else {
      hex = util.toHex(util.encodeEnumArg(Number(choice)));
    }
    if (hex.toLowerCase() === current.hex.toLowerCase() ||
        (entry.kind === 'enum' && (current.value === Number(choice) || current.display === intended ||
          (current.hex === '' && choice === '0')))) throw new Error('Already set.');
    return { hex, intended };
  }

  // Match a saved value against the UI's choices. Never replay imported bytes.
  function restoreChoices(backup, values, simulated, entries, languages, util) {
    const serial = 'DriveUnit.SERIAL_NUMBER';
    const actual = values[serial];
    const saved = backup.values[serial];
    if (backup.anonymized || backup.simulated !== simulated ||
        actual?.status !== 'ok' || saved?.status !== 'ok' ||
        !actual.hex || actual.hex !== saved.hex) {
      throw new Error('Choose a full backup from this drive unit and session type.');
    }
    const result = new Map();
    for (const entry of entries) {
      const key = entry.component + '.' + entry.name;
      const previous = backup.values[key];
      const current = values[key];
      if (!labels.has(key) || entry.name === 'TIME' || previous?.status !== 'ok' ||
          typeof previous.hex !== 'string' || current?.status !== 'ok') continue;
      const hex = previous.hex.toLowerCase();
      for (const [id] of choices(entry, languages, current, values)) {
        try {
          const target = prepare(entry, current, id, languages, util, values).hex.toLowerCase();
          if (hex === target || (entry.kind === 'enum' && hex === '' && id === '0') ||
              (entry.name === 'WALK_ASSIST_CONFIGURATION' && id === '0' && target === '08 00 ' + hex)) {
            result.set(key, id);
            break;
          }
        } catch { /* Unchanged or unsupported on this bike. */ }
      }
    }
    return result;
  }

  // Only restore values the existing forms can represent without rounding.
  function cardDefaults(backup, values, util) {
    const result = {};
    function changed(key) {
      const saved = backup.values[key];
      const current = values[key];
      if (saved?.status !== 'ok' || current?.status !== 'ok' || typeof saved.hex !== 'string' ||
          typeof current.hex !== 'string' || saved.hex === current.hex) return null;
      return saved.hex;
    }
    for (const port of ['LOW', 'HIGH']) {
      const key = 'DriveUnit.' + port + '_POWER_PORT_ACTIVE';
      const hex = changed(key);
      const valid = ['', '08 00', '08 01'];
      if (!valid.includes(hex) || !valid.includes(values[key].hex)) continue;
      const on = hex === '08 01';
      if (on !== (values[key].hex === '08 01')) {
        result.ports ??= {};
        result.ports[port] = on ? 'enable' : 'disable';
      }
    }
    const mode = changed('DriveUnit.BIKE_LIGHT_CONFIGURATION');
    if (values['DriveUnit.BIKE_LIGHT_AVAILABLE']?.value === true && /^08 0[123]$/.test(mode)) {
      result.light = Number(mode.at(-1));
    }
    const service = changed('RemoteControl.SERVICE_DUE');
    if (service && /^(?:[\da-f]{2} ){0,15}[\da-f]{2}$/i.test(service)) {
      const bytes = service.split(' ').map(part => parseInt(part, 16));
      const target = util.decodeServiceDue(bytes);
      const { timestamp, odometer } = target;
      const odo = values['DriveUnit.ODOMETER'];
      const date = new Date(timestamp * 1000);
      const validDate = !timestamp || (date.getTime() > Date.now() && date.getHours() === 12 &&
        date.getMinutes() === 0 && date.getSeconds() === 0 && date.getFullYear() <= 9999);
      const validDistance = !odometer || (odo?.status === 'ok' && Number.isSafeInteger(odo.value) &&
        odo.value >= 0 && odometer > odo.value && odometer <= 0xffffffff);
      if (validDate && validDistance && util.toHex(util.encodeServiceDue(target)) === service) {
        result.service = { date: timestamp ? date : null, km: odometer ? (odometer - odo.value) / 1000 : '' };
      }
    }
    return result;
  }

  function mount(panel, entries, values, languages, util, canEdit, stage, simulated, fillCards) {
    const grid = panel.querySelector('.grid');
    const editors = new Map();
    for (const [key, label] of labels) {
      const entry = entries.find(e => e.component + '.' + e.name === key);
      const current = values[key];
      const row = document.createElement('div');
      row.className = 'form';
      grid.append(row);
      const title = document.createElement('strong');
      title.textContent = label;
      row.append(title);
      const status = document.createElement('span');
      status.className = 'field__hint';
      row.append(status);
      if (!entry?.writable || !entry.readable || current?.status !== 'ok') {
        status.textContent = 'Unavailable on this readout';
        continue;
      }
      status.textContent = current.display;
      const select = document.createElement('select');
      select.className = 'select';
      select.setAttribute('aria-label', label);
      select.add(new Option('Choose a setting', ''));
      for (const [id, name] of choices(entry, languages, current, values)) select.add(new Option(name, id));
      if (select.options.length === 1) {
        status.textContent = 'Unavailable on this readout';
        continue;
      }
      select.disabled = !canEdit;
      const action = document.createElement('button');
      action.className = 'btn btn--ghost btn--sm';
      action.textContent = 'Stage ' + label.toLowerCase();
      action.disabled = true;
      select.onchange = () => { action.disabled = !canEdit || !select.value; };
      action.onclick = () => {
        try {
          if (values[key] !== current) throw new Error('Value refreshed. Reopen Configuration.');
          stage([{ entry, prepared: prepare(entry, current, select.value, languages, util, values), label }]);
        } catch (error) { status.textContent = error.message; }
      };
      row.append(select, action);
      editors.set(key, { entry, select, current });
    }
    if (!canEdit) return;
    const label = document.createElement('label');
    label.className = 'form';
    label.textContent = 'Restore settings from a full Workshop backup';
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    status.className = 'field__hint';
    status.textContent = 'Preview changed settings for this bike. The clock stays current.';
    label.append(file, status);
    grid.after(label);
    const stageAll = document.createElement('button');
    stageAll.className = 'btn btn--ghost btn--sm';
    stageAll.textContent = 'Stage selected settings';
    stageAll.hidden = true;
    label.after(stageAll);
    const fill = document.createElement('button');
    fill.className = 'btn btn--ghost btn--sm';
    fill.hidden = true;
    stageAll.after(fill);
    stageAll.onclick = () => {
      try {
        const selected = [];
        for (const [key, { entry, select, current }] of editors) {
          if (!select.value) continue;
          if (values[key] !== current) throw new Error('Value refreshed. Reopen Configuration.');
          selected.push({ entry, prepared: prepare(entry, current, select.value, languages, util, values), label: labels.get(key) });
        }
        if (selected.length) stage(selected);
      } catch (error) { status.textContent = error.message; }
    };
    file.onchange = async () => {
      const source = file.files[0];
      if (!source) return;
      file.disabled = true;
      stageAll.hidden = true;
      fill.hidden = true;
      try {
        if (source.size > 8 * 1024 * 1024) throw new Error('Choose a backup up to 8 MB.');
        const backup = root.Bes3Snapshots.parse(await source.text());
        const restored = restoreChoices(backup, values, simulated, entries, languages, util);
        const cards = cardDefaults(backup, values, util);
        if (!panel.isConnected) return;
        const names = Object.keys(cards);
        fill.hidden = !names.length;
        fill.textContent = 'Fill forms for ' + names.join(', ');
        fill.onclick = () => {
          const prompt = 'Replace draft values in the listed forms for review?';
          if (panel.isConnected && root.confirm(root.Bes3Locale?.t(prompt) ?? prompt)) {
            fillCards(cards);
          }
        };
        for (const [key, { select }] of editors) {
          select.value = restored.get(key) || '';
          select.onchange();
        }
        stageAll.hidden = !restored.size;
        status.textContent = restored.size
          ? 'Review the selected values and stage the settings you want to restore.'
          : names.length ? 'Open the matching forms to review the saved values.' : 'No supported settings differ from this readout.';
      } catch (error) { status.textContent = error.message; }
      finally { file.disabled = false; file.value = ''; }
    };
  }

  root.Bes3Preferences = Object.freeze({ mount, prepare, restoreChoices, cardDefaults });
})(globalThis);

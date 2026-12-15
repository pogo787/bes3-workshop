// Local, opt-in backups. A restore always goes through the offline file reader.
(function (root) {
  'use strict';
  const MAX_BYTES = 8 * 1024 * 1024;
  const LIMIT = 20;
  let autoBackup = false;

  function parse(text) {
    if (typeof text !== 'string' || new Blob([text]).size > MAX_BYTES) {
      throw new Error('Choose a Workshop JSON readout up to 8 MB.');
    }
    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error('Invalid JSON. Choose a Workshop readout.'); }
    const record = value => value && typeof value === 'object' && !Array.isArray(value);
    if (data?.tool !== 'BES3 Workshop' || !record(data.values)) {
      throw new Error('Expected a BES3 Workshop readout.');
    }
    const keys = Object.keys(data.values);
    if (!keys.length || keys.length > 5000 || keys.some(k => k.length > 200 || !record(data.values[k]))) {
      throw new Error('Expected between 1 and 5,000 valid register entries.');
    }
    return data;
  }

  function describe(entry) {
    if (!entry) return 'Absent';
    const status = typeof entry.status === 'string' ? entry.status.slice(0, 32) : 'ok';
    const display = typeof entry.display === 'string' ? entry.display.slice(0, 2048) : '';
    const value = display || (['number', 'boolean', 'string'].includes(typeof entry.value)
      ? String(entry.value).slice(0, 2048) : '—');
    return status === 'ok' ? value : '[' + status + '] ' + value;
  }

  function compare(before, after) {
    const left = new Map(Object.entries(before.values));
    const right = new Map(Object.entries(after.values));
    const changes = [];
    for (const key of [...new Set([...left.keys(), ...right.keys()])].sort()) {
      const a = left.get(key);
      const b = right.get(key);
      const from = describe(a);
      const to = describe(b);
      let reason;
      if (!a) reason = 'Added';
      else if (!b) reason = 'Removed';
      else if ((a.status ?? 'ok') !== (b.status ?? 'ok')) reason = 'Status';
      else if (from !== to) reason = 'Value';
      else if (Number.isFinite(a.value) && Number.isFinite(b.value) && a.value !== b.value) {
        changes.push({ key, reason: 'Value', from: String(a.value), to: String(b.value) });
        continue;
      }
      else if (typeof a.hex === 'string' && typeof b.hex === 'string' && a.hex && b.hex &&
               a.hex.toLowerCase() !== b.hex.toLowerCase()) reason = 'Bytes differ';
      if (reason) changes.push({ key, reason, from, to });
    }
    return changes;
  }

  // Match complete, non-redacted serial bytes locally. Never put them in the summary.
  function identity(a, b, component) {
    function signature(data) {
      const entry = data.values[component + '.SERIAL_NUMBER'];
      if (data.anonymized || entry?.status !== 'ok' || typeof entry.hex !== 'string') return null;
      const bytes = entry.hex.replace(/\s/g, '').toLowerCase();
      return /^(?:[a-f0-9]{2})+$/.test(bytes) && !/^(?:00|ff)+$/.test(bytes) ? bytes : null;
    }
    const left = signature(a);
    const right = signature(b);
    return !left || !right ? 'unknown' : left === right ? 'matched' : 'different';
  }

  function trends(a, b) {
    const rows = [];
    const warnings = [];
    const result = { rows, warnings };
    if (!!a.simulated !== !!b.simulated || !!a.anonymized !== !!b.anonymized) {
      warnings.push('Simulation or anonymisation differs between these readouts.');
      return result;
    }
    const drive = identity(a, b, 'DriveUnit');
    if (drive !== 'matched') {
      warnings.push(drive === 'different' ? 'Different drive units. Trends are hidden.' : 'Drive unit identity unavailable. Trends are hidden.');
      return result;
    }
    if (typeof a.generatedAt === 'string' && typeof b.generatedAt === 'string' &&
        Date.parse(a.generatedAt) > Date.parse(b.generatedAt)) {
      warnings.push('The first readout is newer. Swap the files to see trends.');
      return result;
    }
    function metric(component, key, label, unit, divisor = 1, limit = Infinity) {
      const read = data => {
        const entry = data.values[component + '.' + key];
        const n = entry?.value;
        return entry?.status === 'ok' && Number.isFinite(n) && n >= 0 && n <= limit ? n : null;
      };
      const from = read(a);
      const to = read(b);
      if (from == null || to == null || from === to) return;
      rows.push({ component, label, unit, delta: (to - from) / divisor });
    }
    metric('DriveUnit', 'ODOMETER', 'Total distance', 'km', 1000);
    for (const pack of ['Battery', 'Battery2']) {
      if (![a, b].some(data => Object.keys(data.values).some(key => key.startsWith(pack + '.')))) continue;
      if (identity(a, b, pack) !== 'matched') {
        warnings.push(pack === 'Battery' ? 'Battery 1 could not be matched. Its trends are hidden.' : 'Battery 2 could not be matched. Its trends are hidden.');
        continue;
      }
      metric(pack, 'STATE_OF_HEALTH', 'Battery health', 'percentage points', 1, 100);
      metric(pack, 'NUMBER_OF_FULL_CHARGE_CYCLES', 'Full charge cycles', '');
      metric(pack, 'DELIVERED_WH_OVER_LIFETIME', 'Lifetime energy delivered', 'kWh', 1000);
    }
    if (rows.some(row => row.delta < 0 && row.unit !== 'percentage points')) {
      warnings.push('A cumulative counter decreased. Check the readout order and component history.');
    }
    return result;
  }

  // Keep the insert and eviction in one transaction, even across browser tabs.
  function store(action) {
    return new Promise((resolve, reject) => {
      const request = root.indexedDB.open('bes3-workshop-snapshots', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('backups', { autoIncrement: true });
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        try {
          const tx = db.transaction('backups', 'readwrite');
          const result = action(tx.objectStore('backups'));
          tx.oncomplete = () => resolve(result?.result);
          tx.onabort = () => reject(tx.error);
        } catch (error) { reject(error); }
        finally { db.close(); }
      };
    }).catch(() => { throw new Error('Browser storage unavailable or full. You can still compare JSON files.'); });
  }

  function insert(backups, entry) {
    backups.add(entry);
    const keys = backups.getAllKeys();
    keys.onsuccess = () => {
      for (const key of keys.result.slice(0, -LIMIT)) backups.delete(key);
    };
  }

  function download(entry) {
    const url = URL.createObjectURL(new Blob([entry.text], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bes3-backup-' + entry.savedAt + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function snapshot(capture, anonymize) {
    const text = JSON.stringify(capture(anonymize));
    const data = parse(text);
    return { text, savedAt: Date.now(), simulated: data.simulated, anonymized: data.anonymized };
  }

  // Capture before the caller starts its operation. Storage and downloads
  // are best effort and have no authority over hardware operations.
  function beforeChange(capture, toast) {
    if (!autoBackup) return;
    try {
      const entry = snapshot(capture, false);
      store(backups => insert(backups, entry)).catch(() => toast('Could not save the browser backup. Check your downloads.'));
      download(entry);
    } catch { toast('Could not create a backup download. Check browser storage.'); }
  }

  function mount(container, { open, capture }) {
    if (!container) return;
    function add(parent, tag, text, cls) {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      parent.append(el);
      return el;
    }
    const panel = add(container, 'details', '', 'snapshots card');
    add(panel, 'summary', 'Backups and readout comparison');
    const body = add(panel, 'div', '', 'snapshots__body');
    add(body, 'p', 'This browser keeps the latest 20 saved copies across sessions. Anyone using this profile can open them. Download a copy for long-term storage.', 'section__sub');
    const status = add(body, 'p');
    status.setAttribute('role', 'status');
    const actions = add(body, 'div', '', 'snapshots__actions');
    const list = add(body, 'div');
    const selectors = add(body, 'div', '', 'snapshots__selectors');
    const results = add(body, 'div', '', 'snapshots__results');
    let busy = false;
    async function run(action) {
      if (busy) return;
      busy = true;
      status.textContent = '';
      try { await action(); }
      catch (error) { status.textContent = error.message; }
      finally { busy = false; }
    }
    function button(parent, text, action) {
      const btn = add(parent, 'button', text, 'btn btn--ghost btn--sm');
      btn.type = 'button';
      btn.onclick = () => run(action);
    }
    if (capture) {
      const label = add(actions, 'label', '', 'check');
      const mask = add(label, 'input');
      mask.type = 'checkbox';
      mask.checked = true;
      label.append(' Anonymise identifiers in this backup');
      button(actions, 'Save backup', async () => {
        const entry = snapshot(capture, mask.checked);
        await store(backups => insert(backups, entry));
        await refresh();
        status.textContent = 'Backup saved in this browser.';
      });
      const automatic = add(actions, 'label', '', 'check');
      const enabled = add(automatic, 'input');
      enabled.type = 'checkbox';
      enabled.checked = autoBackup;
      enabled.onchange = () => { autoBackup = enabled.checked; };
      automatic.append(' Save and download a full backup before each batch until page reload (all bikes)');
      add(body, 'p', 'Full backups include identifiers and raw bytes. Close the session to open a backup from the start screen.', 'field__hint');
    }
    let revision = 0;
    function invalidateComparison() {
      revision++;
      results.replaceChildren();
      status.textContent = '';
    }
    const choices = ['Before', 'After'].map(name => {
      const group = add(selectors, 'div');
      const label = add(group, 'label', name);
      const select = add(label, 'select');
      add(select, 'option', 'Choose JSON file').value = '';
      const file = add(group, 'input');
      file.type = 'file';
      file.accept = '.json,application/json';
      file.setAttribute('aria-label', name + ' JSON file');
      select.onchange = () => {
        file.hidden = !!select.value;
        invalidateComparison();
      };
      file.onchange = invalidateComparison;
      return { select, async read() {
        if (select.value) return parse((await load(Number(select.value))).text);
        const source = file.files[0];
        if (!source || source.size > MAX_BYTES) throw new Error('Choose a ' + name.toLowerCase() + ' file up to 8 MB.');
        return parse(await source.text());
      } };
    });
    button(selectors, 'Compare', async () => {
      results.replaceChildren();
      const version = revision;
      const [a, b] = await Promise.all(choices.map(choice => choice.read()));
      if (version !== revision || !panel.open) return;
      const changes = compare(a, b);
      const summary = changes.length + ' register difference' + (changes.length === 1 ? '' : 's') +
        '. Comparing displayed values, status and available bytes.';
      status.textContent = summary;
      const trend = trends(a, b);
      for (const warning of trend.warnings) add(results, 'p', warning, 'field__hint');
      if (trend.rows.length) {
        const grid = add(results, 'div', '', 'trend-grid');
        const format = new Intl.NumberFormat('en', { signDisplay: 'always', maximumSignificantDigits: 5 });
        for (const row of trend.rows) {
          const card = add(grid, 'div');
          if (row.component !== 'DriveUnit') add(card, 'small', row.component === 'Battery' ? 'Battery 1' : 'Battery 2');
          add(card, 'span', row.label);
          const value = add(card, 'strong', format.format(row.delta));
          if (row.unit) add(value, 'small', row.unit === 'percentage points' && Math.abs(row.delta) === 1 ? 'percentage point' : row.unit);
        }
      }
      if (!changes.length) return;
      const controls = add(results, 'div', '', 'snapshots__actions');
      const table = add(results, 'table', '', 't');
      const row = table.createTHead().insertRow();
      for (const title of ['Register', 'Change', 'Before', 'After']) add(row, 'th', title);
      const rows = table.createTBody();
      const availability = change => ['Added', 'Removed', 'Status'].includes(change.reason);
      const coverage = changes.filter(availability);
      const measurements = changes.filter(change => !availability(change));
      function show(list) {
        rows.replaceChildren();
        for (const change of list) {
          const tr = rows.insertRow();
          for (const value of [change.key, change.reason, change.from, change.to]) add(tr, 'td', value);
        }
      }
      if (coverage.length && measurements.length) {
        for (const [label, list] of [['All differences', changes], ['Values and bytes', measurements], ['Availability', coverage]]) {
          const btn = add(controls, 'button', label, 'btn btn--ghost btn--sm');
          btn.type = 'button';
          btn.setAttribute('aria-pressed', String(list === changes));
          btn.onclick = () => {
            for (const other of controls.children) other.setAttribute('aria-pressed', String(other === btn));
            show(list);
          };
        }
      }
      show(changes);
    });
    async function load(key) {
      const entry = await store(backups => backups.get(key));
      if (!entry) throw new Error('Backup unavailable. Reopen this panel to refresh.');
      return entry;
    }
    async function refresh() {
      const entries = [];
      await store(backups => {
        const request = backups.openCursor(null, 'prev');
        request.onsuccess = () => {
          const cursor = request.result;
          if (!cursor) return;
          const { savedAt, simulated, anonymized } = cursor.value;
          entries.push({ key: cursor.key, savedAt, simulated, anonymized });
          cursor.continue();
        };
      });
      list.replaceChildren();
      results.replaceChildren();
      for (const { select } of choices) select.options.length = 1;
      if (!entries.length) add(list, 'p', 'No backups in this browser.', 'section__sub');
      for (const { key, savedAt, simulated, anonymized } of entries) {
        const name = '#' + key + ' · ' + new Date(savedAt).toLocaleString() +
          (simulated ? ' · Demo' : '') + (anonymized ? ' · Anonymised' : ' · Full');
        for (const { select } of choices) add(select, 'option', name).value = String(key);
        const row = add(list, 'div', '', 'snapshots__actions');
        add(row, 'span', name);
        if (open) button(row, 'Open offline', async () => open(parse((await load(key)).text)));
        button(row, 'Download', async () => download(await load(key)));
        button(row, 'Delete', async () => {
          const prompt = 'Delete backup ' + name + ' from this browser?';
          if (!root.confirm(root.Bes3Locale?.t(prompt) ?? prompt)) return;
          await store(backups => backups.delete(key));
          await refresh();
        });
      }
      for (const { select } of choices) select.onchange();
    }
    panel.ontoggle = () => {
      if (panel.open) run(refresh);
      else invalidateComparison();
    };
    // The start view stays mounted while a bike session is active. Close
    // its panel so the next open always reads newly created backups.
    const start = open && container.closest('#view-start');
    if (start) {
      const observer = new MutationObserver(() => {
        if (start.hidden) panel.open = false;
      });
      observer.observe(start, { attributes: true, attributeFilter: ['hidden'] });
    }
  }
  root.Bes3Snapshots = { mount, compare, trends, parse, insert, beforeChange };
})(window);

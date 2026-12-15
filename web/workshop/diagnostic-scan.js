// The engine owns reads and stores the decoded results in the current snapshot.
// Only progress and status counts are held here, scoped to that snapshot.
(function (root) {
  'use strict';

  const sessions = new WeakMap();
  const interrupted = new WeakMap();
  const command = /^(?:EXECUTE|GET|SET|RESET|DELETE|CLEAR|SEND|STORE|WRITE|READ|ERASE|RPC|REQUEST|UNLOCK|TRIGGER|ACTIVATE|UPDATE)(?:_|$)|_(?:COMMAND|REQUEST|RESPONSE|RPC|ACKNOWLEDGE)$|KEEP_?ALIVE/;
  const sensitive = /(?:^|_)(?:KEY|TOKENS?|NONCE|PASSWORD|SECRET|DATABASE|CERTIFICATE|PIN)(?:_|$)/;

  const excluded = /^(?:ENABLE|DISABLE|DEBUG|PREPARE|PREVENT|USER)_|_START$|(?:^|_)(?:LOCATION|SMARTPHONES|PAIRING|ADDRESS|SHUTDOWN)(?:_|$)/;

  function plan(entries, components, full) {
    const seen = new Set();
    return entries.filter((entry) => {
      if (components[entry.component] !== true || entry.readable !== true ||
          !Number.isInteger(entry.address) || entry.rpc || entry.kind === 'rpc' ||
          command.test(entry.name) || sensitive.test(entry.name) || excluded.test(entry.name) ||
          /CallableDataPoint|command trigger|ControlCommandEnum/i.test(entry.notes)) return false;
      if (!full && (!entry.kind || entry.kind === 'unknown')) return false;
      if (seen.has(entry.address)) return false;
      seen.add(entry.address);
      return true;
    });
  }

  // An interrupted cursor lives only in this page. Never merge readings from
  // two snapshots, even when the drive unit is the same.
  function driveSignature(snapshot) {
    const serial = snapshot['DriveUnit.SERIAL_NUMBER'];
    if (serial?.status !== 'ok' || typeof serial.hex !== 'string') return null;
    return /[1-9a-f]/i.test(serial.hex) ? serial.hex : null;
  }

  function bindSession(workshop, entries) {
    const snapshot = workshop.state.values;
    if (sessions.has(snapshot)) return sessions.get(snapshot);
    const scan = createScan(workshop, entries);
    sessions.set(snapshot, scan);
    if (!interrupted.has(workshop)) {
      interrupted.set(workshop, null);
      workshop.on('connectionlost', () => {
        const values = workshop.state.values;
        const current = sessions.get(values);
        const signature = driveSignature(values);
        if (!current || !signature || !current.done || current.done === current.targets.length) return;
        interrupted.set(workshop, {
          signature, full: current.targets === current.full, done: current.done,
          received: current.received, addresses: current.targets.map((entry) => entry.address),
        });
      });
    }
    const cursor = interrupted.get(workshop);
    if (cursor && workshop.isLive && workshop.state.mode === 'ready') {
      interrupted.set(workshop, null);
      const targets = cursor.full ? scan.full : scan.quick;
      if (cursor.signature === driveSignature(snapshot) && targets.length === cursor.addresses.length &&
          targets.every((entry, i) => entry.address === cursor.addresses[i])) {
        scan.targets = targets;
        scan.done = cursor.done;
        scan.received = cursor.received;
        scan.message = 'Interrupted scan. Resume for remaining registers or restart for a complete readout.';
        scan.resumed = true;
      }
    }
    return scan;
  }

  function createScan(workshop, entries, now = () => performance.now()) {
    const snapshot = workshop.state.values;
    // Failed extended reads must never replace inputs used by configuration checks.
    const additional = entries.filter(e => !workshop.isStandardRead?.(e.component, e.name));
    const quick = plan(additional, workshop.state.components, false);
    const full = plan(additional, workshop.state.components, true);
    const scan = {
      quick, full, targets: [], done: 0, received: 0, running: false, stopping: false,
      message: '', elapsedMs: 0, update() {},
    };

    scan.available = () => {
      const state = workshop.state;
      return state.values === snapshot && workshop.isLive && !workshop.busy &&
        !state.connectionLost && (state.mode === 'ready' || state.mode === 'demo') &&
        ['usb', 'ble-mcsp', 'demo'].includes(state.transportKind);
    };

    scan.pause = () => {
      if (!scan.running) return;
      scan.stopping = true;
      scan.message = 'Pausing after this read…';
      scan.update();
    };

    scan.run = async (profile) => {
      if (scan.running || !scan.available()) return;
      if (profile === 'quick' || profile === 'full') {
        scan.targets = profile === 'quick' ? quick : full;
        scan.resumed = false;
        scan.done = scan.received = 0;
        scan.elapsedMs = 0;
      }
      if (scan.done === scan.targets.length) return;
      scan.running = true;
      scan.stopping = false;
      scan.message = 'Scanning…';
      const start = now();
      const previous = scan.elapsedMs;
      scan.update();
      try {
        while (scan.done < scan.targets.length && !scan.stopping && scan.available()) {
          const entry = scan.targets[scan.done];
          scan.inFlight = workshop.readKey(entry.component, entry.name);
          const result = await scan.inFlight;
          if (!result || snapshot !== workshop.state.values || workshop.state.connectionLost) break;
          if (result.status === 'ok') scan.received++;
          scan.done++;
          scan.elapsedMs = previous + now() - start;
          scan.update();
        }
        scan.message = scan.done === scan.targets.length ? 'Complete.' : 'Paused.';
      } catch {
        scan.message = 'Read interrupted. Resume to retry this register.';
      } finally {
        scan.elapsedMs = previous + now() - start;
        scan.inFlight = null;
        scan.running = scan.stopping = false;
        scan.update();
      }
    };
    return scan;
  }

  function resultsTable(panel, values) {
    const search = panel.querySelector('input');
    const filter = panel.querySelector('select');
    const body = panel.querySelector('tbody');
    const count = panel.querySelector('output');
    function refresh() {
      if (!panel.open) return;
      const fragment = document.createDocumentFragment();
      const query = search.value.trim().toLowerCase();
      let total = 0;
      for (const [key, result] of Object.entries(values)) {
        if (!key.toLowerCase().includes(query)) continue;
        if (filter.value === 'read' && result.status !== 'ok') continue;
        if (filter.value === 'unavailable' && result.status === 'ok') continue;
        const row = document.createElement('tr');
        for (const text of [key, result.status, result.display]) {
          const cell = row.insertCell();
          cell.className = 'break-any';
          cell.textContent = text ?? '–';
        }
        fragment.append(row);
        total++;
      }
      count.textContent = total + (total === 1 ? ' register' : ' registers');
      body.replaceChildren(fragment);
    }
    search.oninput = filter.onchange = refresh;
    panel.ontoggle = () => panel.open ? refresh() : body.replaceChildren();
    return refresh;
  }

  function mount(el, workshop, entries, onFinish) {
    const scan = bindSession(workshop, entries);
    el.innerHTML = `<section class="section card kpi">
      <h2 class="section__title">Diagnostic scan</h2>
      <p class="section__sub">Extend the initial readout. Quick checks additional registers with known types. Full includes unknown types. Leaving Diagnostics pauses the scan.</p>
      <p class="field__hint">Keep the bike awake. Scans update the current readout, which can include identifiers. After a dropout, reconnect the same drive unit in this tab to resume a matching scan.</p>
      <div class="log-actions">
        <button type="button" class="btn btn--ghost btn--sm" data-scan="quick">Quick scan</button>
        <button type="button" class="btn btn--ghost btn--sm" data-scan="full">Full scan</button>
        <button type="button" class="btn btn--ghost btn--sm" data-scan="pause">Pause</button>
        <button type="button" class="btn btn--ghost btn--sm" data-scan="resume">Resume</button>
      </div>
      <progress aria-label="Registers checked"></progress>
      <span class="field__hint" role="status"></span>
      <p class="notice" role="alert" hidden>Long scan in progress. Check that the bike display is still awake.</p>
      <details>
        <summary>Inspect current readout (includes identifiers)</summary>
        <div class="log-actions">
          <input type="search" class="input" placeholder="Component or register" aria-label="Filter registers">
          <select class="select" aria-label="Read status">
            <option value="all">All results</option>
            <option value="read">Read successfully</option>
            <option value="unavailable">Unavailable</option>
          </select>
          <output></output>
        </div>
        <div class="table-wrap" style="max-height:24rem;overflow:auto">
          <table class="t"><thead><tr><th>Register</th><th>Status</th><th>Value</th></tr></thead><tbody></tbody></table>
        </div>
      </details>
    </section>`;
    const refresh = resultsTable(el.querySelector('details'), workshop.state.values);
    const progress = el.querySelector('progress');
    const status = el.querySelector('[role="status"]');
    const reminder = el.querySelector('[role="alert"]');
    const buttons = el.querySelectorAll('[data-scan]');
    for (const button of buttons) {
      const action = button.dataset.scan;
      if (action === 'quick' || action === 'full') button.textContent += ` (${scan[action].length})`;
      button.onclick = action === 'pause' ? scan.pause : async () => {
        await scan.run(action);
        if (el.isConnected) onFinish?.();
      };
    }
    scan.update = () => {
      const total = scan.targets.length;
      const available = scan.available();
      for (const button of buttons) {
        const action = button.dataset.scan;
        if (action === 'pause') button.disabled = !scan.running || scan.stopping;
        else if (action === 'resume') button.disabled = !available || scan.running || scan.done >= total;
        else button.disabled = !available || scan.running || !scan[action].length;
      }
      progress.hidden = !total;
      progress.max = total || 1;
      progress.value = scan.done;
      reminder.hidden = !scan.running || workshop.state.mode === 'demo' || scan.elapsedMs < 240000;
      if (!scan.running || scan.done % 25 === 0) refresh();
      let info = available ? scan.message : 'Requires an idle USB, Bluetooth MCSP or demo connection.';
      if (scan.resumed) info += ' Counts include the previous connection. Its readings are excluded from this snapshot.';
      status.textContent = total
        ? `${info} ${scan.done} of ${total} checked · ${scan.received} read · ${scan.done - scan.received} unavailable · ${Math.floor(scan.elapsedMs / 1000)} s active in this session`
        : info;
    };
    scan.update();
  }

  function pauseActive(workshop) {
    const scan = sessions.get(workshop.state.values);
    if (!scan?.running) return null;
    scan.pause();
    return Promise.resolve(scan.inFlight).catch(() => undefined);
  }

  root.Bes3DiagnosticScan = Object.freeze({ createScan, bindSession, mount, pauseActive });
})(globalThis);

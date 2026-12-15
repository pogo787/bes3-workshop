// Pure viewer. It has no reference to a transport or to the write controls.
(function (root) {
  'use strict';
  const limit = 80;
  const fields = ['id', 'ms', 'op', 'durationMs', 'category', 'result', 'register', 'problem'];
  function parse(text) {
    if (text.length > 2000000) throw Error('size');
    const data = JSON.parse(text);
    const valid = n => Number.isSafeInteger(n) && n >= 0;
    if (data?.schema !== 1 || !Array.isArray(data.events) || data.events.length > 4000 ||
      !valid(data.dropped)) throw Error('schema');
    const entries = data.events.map(e => {
      if (!e || !valid(e.id) || !valid(e.ms) || typeof e.problem !== 'boolean' ||
        Object.keys(e).some(key => !fields.includes(key)) ||
        (e.op !== undefined && !valid(e.op)) || (e.durationMs !== undefined && !valid(e.durationMs)) ||
        typeof e.category !== 'string' || !/^[a-z-]{1,24}$/.test(e.category) ||
        (e.register !== undefined && (typeof e.register !== 'string' || !/^(?:0x[a-f0-9]{4})?$/.test(e.register))) ||
        (e.result !== undefined && (typeof e.result !== 'string' || !/^[a-z]{1,24}$/.test(e.result)))) throw Error('event');
      return { id: e.id, t: e.ms, op: e.op, duration: e.durationMs, problem: e.problem,
        category: e.category, message: [e.register, e.result].filter(Boolean).join(' '),
        result: e.result, register: e.register };
    });
    return { entries, recorded: entries.length, dropped: data.dropped };
  }

  function match(e, q) {
    if (q.problem && !e.problem) return false;
    if (q.category && e.category !== q.category) return false;
    if (q.result && e.result !== q.result) return false;
    if (q.op != null && e.op !== q.op) return false;
    return !q.text || [e.category, e.message, e.register, e.key, '#' + e.op].join(' ').toLowerCase().includes(q.text);
  }

  function mount(el, log, entries) {
    if (!el || !log?.snapshot) return;
    const analysis = root.Bes3TraceAnalysis;
    const names = new Map(entries.map(e => [e.address, e.component + '.' + e.name]));
    el.innerHTML = `
      <div class="section__head"><h2 class="section__title">Protocol trace</h2>
        <button class="btn btn--ghost btn--sm" data-pause>Pause display</button></div>
      <div class="trace-tools" data-playback hidden>
        <button type="button" class="btn btn--ghost btn--sm" data-play>Play events</button>
        <input type="range" min="1" value="1" aria-label="Replay position">
        <span data-position></span>
        <span class="field__hint">Offline replay · no device traffic</span>
      </div>
      <div class="trace-tools">
        <input class="input" type="search" aria-label="Search events" placeholder="Search events">
        <select class="select" aria-label="All categories"><option value="">All categories</option></select>
        <select class="select" data-result aria-label="Result"><option value="">All results</option></select>
        <label class="check"><input type="checkbox" data-errors> Problems only</label>
        <label class="check"><input type="checkbox" data-payload> Show payloads</label>
      </div>
      <div class="trace-tools"><output></output>
        <button class="btn btn--ghost btn--sm" data-group hidden></button>
        <button class="btn btn--ghost btn--sm" data-prev aria-label="Previous">←</button>
        <button class="btn btn--ghost btn--sm" data-next aria-label="Next">→</button></div>
      <div data-inspector hidden><strong>Operation</strong> <bdi></bdi> · <span>In recorded order</span></div>
      <div class="table-wrap trace-table"><table class="t"><thead><tr><th>ms</th><th>ID</th><th>Type</th><th>Event</th><th>Δ ms</th></tr></thead>
      <tbody translate="no"></tbody></table></div>
      <p data-empty hidden>No matching events</p>
      <div class="trace-tools">
        <button class="btn btn--primary btn--sm" data-share>Download issue report</button>
        <label class="btn btn--ghost btn--sm">Open trace<input type="file" accept=".json" class="trace-import"></label>
        <button class="btn btn--ghost btn--sm" data-example>Try sample trace</button>
        <button class="btn btn--ghost btn--sm" data-back hidden>Live trace</button>
        <span role="status"></span></div>
      <details data-export><summary>Export preview</summary>
        <p class="field__hint">Filtered events only. No raw messages, payloads or serial numbers.</p>
        <pre translate="no"></pre></details>
      <details class="trace-analysis" data-analysis><summary>Timing and comparison</summary>
        <div class="trace-tools">
          <label class="btn btn--ghost btn--sm">Compare with trace<input type="file" accept=".json" data-baseline class="trace-import"></label>
          <button type="button" class="btn btn--ghost btn--sm" data-remove hidden>Remove comparison</button>
        </div>
        <p class="field__hint">Same filters on both traces. Reply times exclude timeouts and verification totals.</p>
        <table class="t"><thead><tr><th>Metric</th><th>Current</th><th data-reference>Reference</th></tr></thead><tbody data-metrics></tbody></table>
      </details>
      <details class="trace-analysis" data-explorer><summary>Register explorer</summary>
        <p class="field__hint">Select an address to filter the trace. No register is read.</p>
        <input class="input" data-lookup type="search" placeholder="Register name or address" aria-label="Register name or address">
        <div class="trace-tools"><button class="btn btn--ghost btn--sm" data-earlier aria-label="Previous">←</button>
          <span data-found></span><button class="btn btn--ghost btn--sm" data-later aria-label="Next">→</button></div>
        <div data-registers></div>
      </details>`;
    const get = selector => el.querySelector(selector);
    const body = get('tbody'), category = get('select'), group = get('[data-group]');
    let source = log.snapshot(), frozen = false, file = false, page = 0, op = null;
    let report, baseline = null, playback = null, lookupPage = 0;
    const position = get('[type=range]');
    const play = get('[data-play]');
    const preview = get('[data-export]');
    const status = get('[role=status]');
    let sourceVersion = 0;
    let referenceVersion = 0;
    let sourceLabel = '';
    const withKey = e => ({ ...e, key: e.register ? names.get(Number(e.register)) : '' });
    function comparison(rows, q) {
      const current = analysis.metrics(rows);
      // Operation IDs are local to a single trace and cannot be joined.
      const compare = baseline && op == null;
      const reference = compare && analysis.metrics(baseline.entries.filter(e => match(withKey(e), q)));
      get('[data-reference]').hidden = !compare;
      get('[data-remove]').hidden = !baseline;
      const table = get('[data-metrics]');
      table.replaceChildren();
      for (const [key, label] of [['events', 'Events'], ['operations', 'Operations'], ['problems', 'Problems'],
        ['timeouts', 'Timeouts'], ['replies', 'Timed replies'], ['median', 'Median reply (ms)'], ['p95', '95th percentile (ms)']]) {
        const tr = table.insertRow();
        tr.insertCell().textContent = label;
        tr.insertCell().textContent = current[key] ?? '–';
        if (compare) tr.insertCell().textContent = reference[key] ?? '–';
      }
    }
    function lookup() {
      const matches = analysis.registerList(entries, get('[data-lookup]').value);
      const start = lookupPage * 12;
      get('[data-earlier]').disabled = !start;
      get('[data-later]').disabled = start + 12 >= matches.length;
      get('[data-found]').textContent = (matches.length ? start + 1 : 0) + '–' + Math.min(matches.length, start + 12) + ' / ' + matches.length;
      const list = get('[data-registers]');
      list.replaceChildren();
      for (const item of matches.slice(start, start + 12)) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn--ghost';
        btn.translate = false;
        btn.textContent = [item.address, item.key, item.kind, item.unit].filter(Boolean).join(' · ');
        btn.onclick = () => {
          stop();
          clear();
          get('[type=search]').value = item.address;
          reset();
          get('[type=search]').focus();
        };
        const group = document.createElement('div');
        group.append(btn);
        if (item.choices.length) {
          const details = document.createElement('details');
          const label = document.createElement('summary');
          label.textContent = 'Registered enum values';
          const values = document.createElement('p');
          values.translate = false;
          values.textContent = item.choices.map(([key, value]) => key + ' = ' + value).join(' · ');
          details.append(label, values);
          group.append(details);
        }
        list.append(group);
      }
    }
    const seen = new Set();
    const results = new Set(), result = get('[data-result]');
    function draw() {
      const q = { op, text: get('[type=search]').value.trim().toLowerCase(), category: category.value, problem: get('[data-errors]').checked };
      q.result = result.value;
      const rows = [];
      const visible = file ? source.entries.slice(0, Number(position.value)) : source.entries;
      for (const e of visible) {
        if (e.result && !results.has(e.result)) {
          results.add(e.result);
          const option = new Option(e.result, e.result);
          option.translate = false;
          result.add(option);
        }
        if (!seen.has(e.category)) {
          seen.add(e.category);
          const option = new Option(e.category, e.category);
          option.translate = false;
          category.add(option);
        }
        const item = withKey(e);
        if (match(item, q)) rows.push(item);
      }
      const show = get('[data-payload]').checked;
      const fragment = document.createDocumentFragment();
      page = Math.min(page, Math.max(0, Math.ceil(rows.length / limit) - 1));
      const first = page * limit;
      const ordered = op == null ? rows.slice().reverse() : rows;
      for (const e of ordered.slice(first, first + limit)) {
        const tr = document.createElement('tr');
        if (e.problem) tr.className = 'trace-problem';
        tr.insertCell().textContent = e.t;
        const id = tr.insertCell();
        if (e.op != null && op == null) {
          const btn = document.createElement('button');
          btn.className = 'link';
          btn.textContent = '#' + e.op;
          btn.onclick = () => {
            op = e.op;
            page = 0;
            get('[type=search]').value = category.value = result.value = '';
            get('[data-errors]').checked = false;
            frozen = true;
            reset();
            group.focus();
          };
          id.append(btn);
        } else id.textContent = e.op == null ? '–' : '#' + e.op;
        tr.insertCell().textContent = e.category;
        const detail = tr.insertCell();
        detail.textContent = [e.key, e.message, e.seq == null ? '' : 'seq ' + e.seq].filter(Boolean).join(' · ');
        if (show && e.data != null) {
          const bytes = document.createElement('code');
          bytes.textContent = String(e.data);
          detail.append(bytes);
        }
        tr.insertCell().textContent = e.duration ?? '–';
        fragment.append(tr);
      }
      body.replaceChildren(fragment);
      get('[data-empty]').hidden = rows.length !== 0;
      get('[data-inspector]').hidden = group.hidden = op == null;
      get('bdi').textContent = '#' + op;
      group.textContent = '#' + op + ' ×';
      get('[data-prev]').disabled = !page;
      get('[data-next]').disabled = first + limit >= rows.length;
      const dropped = document.createElement('span');
      dropped.textContent = 'Dropped';
      get('output').replaceChildren((rows.length ? first + 1 : 0) + '–' + Math.min(rows.length, first + limit) +
        ' / ' + rows.length + ' · ', dropped, ' ' + source.dropped);
      get('[data-pause]').hidden = file;
      get('[data-pause]').textContent = frozen ? 'Resume display' : 'Pause display';
      get('[data-back]').hidden = !file;
      get('[data-share]').disabled = file;
      preview.hidden = file;
      get('[data-payload]').disabled = file;
      get('[data-playback]').hidden = !file;
      get('[data-position]').textContent = visible.length + ' / ' + source.entries.length;
      if (get('[data-analysis]').open) comparison(rows, q);
      report = () => JSON.stringify(log.issueReport({ ...source, entries: rows }), null, 2);
      if (preview.open && !file) get('pre').textContent = report();
    }
    function reset() { page = 0; get('.trace-table').scrollTop = 0; draw(); }
    function clear() {
      op = null;
      get('[type=search]').value = '';
      get('[data-errors]').checked = get('[data-payload]').checked = false;
      category.length = result.length = 1;
      results.clear();
      seen.clear();
      reset();
    }
    get('[type=search]').oninput = reset;
    result.onchange = category.onchange = get('[data-errors]').onchange = get('[data-payload]').onchange = reset;
    get('[data-prev]').onclick = () => { page--; draw(); };
    get('[data-next]').onclick = () => { page++; frozen = true; draw(); };
    group.onclick = () => { op = null; reset(); };
    get('[data-pause]').onclick = () => {
      frozen = !frozen;
      if (!frozen) { source = log.snapshot(); op = null; }
      reset();
    };
    preview.ontoggle = () => {
      if (preview.open) { frozen = true; draw(); }
      else get('pre').textContent = '';
    };
    get('[data-share]').onclick = () => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([report()], { type: 'application/json' }));
      link.download = 'bes3-issue.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    };
    function stop() {
      clearInterval(playback);
      playback = null;
      play.textContent = 'Play events';
    }
    function openTrace(trace, label) {
      stop();
      source = trace;
      file = true;
      preview.open = false;
      get('pre').textContent = '';
      position.max = String(Math.max(1, trace.entries.length));
      position.value = position.max;
      position.disabled = play.disabled = !trace.entries.length;
      sourceLabel = label;
      status.textContent = sourceLabel;
      clear();
    }
    get('[data-example]').onclick = () => {
      sourceVersion++;
      openTrace(parse(JSON.stringify(analysis.example())), 'Sample trace');
    };
    get('[data-analysis]').ontoggle = draw;
    get('[data-explorer]').ontoggle = lookup;
    get('[data-lookup]').oninput = () => { lookupPage = 0; lookup(); };
    get('[data-earlier]').onclick = () => { lookupPage--; lookup(); };
    get('[data-later]').onclick = () => { lookupPage++; lookup(); };
    get('[data-remove]').onclick = () => { referenceVersion++; baseline = null; status.textContent = sourceLabel; draw(); };
    position.oninput = () => { stop(); reset(); };
    play.onclick = () => {
      if (playback) return stop();
      if (position.value === position.max) position.value = '1';
      play.textContent = 'Pause replay';
      reset();
      playback = setInterval(() => {
        if (!el.isConnected || !body.isConnected || el.closest('[hidden]')) return stop();
        position.stepUp();
        if (position.value === position.max) stop();
        reset();
      }, 250);
    };
    async function importTrace(event) {
      const f = event.target.files[0];
      if (!f) return;
      event.target.value = '';
      const reference = event.target.hasAttribute('data-baseline');
      const revision = reference ? ++referenceVersion : ++sourceVersion;
      const current = () => revision === (reference ? referenceVersion : sourceVersion) && body.isConnected;
      try {
        if (f.size > 2000000) throw Error('size');
        const imported = parse(await f.text());
        if (!current()) return;
        if (reference) {
          status.textContent = sourceLabel;
          baseline = imported;
          get('[data-analysis]').open = true;
          draw();
        } else openTrace(imported, 'Offline trace');
      } catch {
        if (!current()) return;
        if (reference) { baseline = null; draw(); }
        status.textContent = 'Invalid trace file.';
      }
    }
    for (const input of el.querySelectorAll('[type=file]')) input.onchange = importTrace;
    get('[data-back]').onclick = () => {
      stop();
      sourceVersion++;
      sourceLabel = '';
      file = frozen = false;
      source = log.snapshot();
      status.textContent = '';
      clear();
    };
    draw();
    const timer = setInterval(() => {
      if (!el.isConnected || !body.isConnected) { clearInterval(timer); return; }
      if (file || frozen || el.closest('[hidden]')) return;
      const next = log.snapshot();
      if (source.recorded !== next.recorded) { source = next; draw(); }
    }, 750);
  }
  root.Bes3TraceView = { mount, parse, match };
})(window);

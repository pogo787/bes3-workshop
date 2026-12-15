// Lightweight in-memory diagnostic log, exportable as a file. Exists so a
// failed/odd USB or Web Bluetooth connection can be captured and shared
// precisely — raw protocol bytes and exact error messages — instead of relying
// on a verbal description or the user having to dig through DevTools manually.
//
// Everything logged here is local protocol/diagnostic detail (hex bytes,
// phase transitions, error messages) about the user's own bike session —
// nothing is sent anywhere; "export" is a local file download only.

(function () {
  const MAX_ENTRIES = 4000;
  const entries = [];
  const clock = () => window.performance?.now?.() ?? Date.now();
  const startedAt = clock();
  let recorded = 0;
  let operation = 0;
  const outcomes = new Set(['start', 'sent', 'ok', 'timeout', 'declined', 'blocked',
    'interrupted', 'failed', 'verified', 'unchanged', 'unverified', 'staged', 'opened', 'complete']);
  const kinds = new Set(['read', 'write', 'rpc', 'verify', 'session', 'scan', 'report', 'stage']);
  const categories = new Set(['error', 'workshop', 'usb', 'ble-rx', 'ble-tx', 'ble', 'transport']);
  const bounded = v => typeof v === 'string' ? v.slice(0, 2048) : v;

  function toHex(bytes) {
    if (!bytes) return '';
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' ');
  }

  function formatData(data) {
    if (data === undefined) return undefined;
    if (data instanceof Uint8Array || Array.isArray(data)) return toHex(data);
    if (typeof data === 'object' && data !== null) {
      // Serialize plain objects here (e.g. a decoded {label, display, value}
      // result, or a raw read result like {declined, payload}). Storing the live
      // reference and interpolating it later in buildReport() would produce
      // "[object Object]" and lose the data in the exported log. Fall back to
      // String(data) only when JSON.stringify cannot serialize the object, such
      // as a circular reference.
      try { return JSON.stringify(data); } catch (_) { return String(data); }
    }
    return data;
  }

  function log(category, message, data, meta) {
    const event = {
      id: ++recorded, t: Math.round(clock() - startedAt),
      category: bounded(String(category || 'workshop')),
      message: bounded(String(message)), data: bounded(formatData(data)), ...meta,
    };
    event.problem = category === 'error' || (event.result
      ? !['start', 'sent', 'ok', 'verified', 'staged', 'opened', 'complete'].includes(event.result)
      : /failed|timeout|declined|blocked|unverified|applied=false|lost:|interrupted|ok=false/i.test(event.message));
    entries.push(event);
    if (entries.length > MAX_ENTRIES) entries.shift();
  }

  // This token belongs to one local operation. It never becomes a protocol field.
  function begin(kind, address, parent) {
    if (!kinds.has(kind)) return;
    const id = parent?.id || ++operation;
    const started = clock();
    const register = Number.isInteger(address) && address >= 0 && address <= 65535
      ? '0x' + address.toString(16).padStart(4, '0') : '';
    function record(result, data, seq) {
      if (!outcomes.has(result)) return;
      log(kind, [register, result].filter(Boolean).join(' '), data, {
        op: id, register, result, seq, duration: Math.max(0, Math.round(clock() - started)),
        direction: result === 'sent' ? 'tx' : ['ok', 'declined'].includes(result) ? 'rx' : '',
      });
    }
    record('start');
    return { id, record };
  }

  // Export only enumerated fields and local counters. Arbitrary transport
  // messages, exception strings and device payloads can all contain identifiers.
  function snapshot() {
    return { recorded, dropped: recorded - entries.length, entries: entries.slice() };
  }
  function issueReport(source = snapshot()) {
    return {
      schema: 1, version: window.document?.documentElement?.dataset?.version || 'unknown',
      dropped: source.dropped,
      events: source.entries.map(e => ({
        id: e.id, ms: e.t, op: e.op, durationMs: e.duration,
        category: kinds.has(e.category) || categories.has(e.category) ? e.category : 'other',
        result: outcomes.has(e.result) ? e.result : undefined,
        register: e.register, problem: e.problem,
      })),
    };
  }

  function buildReport(options) {
    const anonymize = !!(options && options.anonymize === true);
    if (anonymize) return JSON.stringify(issueReport(), null, 2);
    const lines = [];
    lines.push(`BES3 Workshop debug log`);
    lines.push(`Generated: ${new Date().toISOString()}`);
    lines.push(`User agent: ${navigator.userAgent}`);
    lines.push(`WebUSB available: ${'usb' in navigator}`);
    lines.push(`Web Bluetooth available: ${'bluetooth' in navigator}`);
    lines.push('');
    lines.push('This file can contain personal data of the bike: serial numbers, the');
    lines.push('System ID (BIKE_ID), the battery key-lock number and the raw bytes of');
    lines.push('every write and RPC (which can carry those identifiers).');
    lines.push('');
    lines.push('--- Timeline (ms since page load) ---');
    for (const e of entries) {
      const dataStr = e.data === undefined ? '' : `  | ${e.data}`;
      lines.push(`[${String(e.t).padStart(7, ' ')}] ${e.category.padEnd(10, ' ')} ${e.message}${dataStr}`);
    }
    return lines.join('\n');
  }

  function download(options) {
    const blob = new Blob([buildReport(options)], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bes3-debug-log-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Revoke after the current task so the download has started in every
    // browser that defers the fetch.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  window.addEventListener('error', (e) => {
    log('error', 'uncaught exception', `${e.message} @ ${e.filename}:${e.lineno}`);
  });
  window.addEventListener('unhandledrejection', (e) => {
    log('error', 'unhandled promise rejection', String(e.reason && e.reason.stack ? e.reason.stack : e.reason));
  });

  window.Bes3DebugLog = { log, begin, snapshot, issueReport, download, toHex, getText: buildReport };
})();

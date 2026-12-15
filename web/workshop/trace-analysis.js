// Offline analysis of trace metadata. No transport, raw messages or payloads.
(function (root) {
  'use strict';
  function metrics(entries) {
    const operations = new Set();
    const timed = [];
    let problems = 0;
    for (const e of entries) {
      if (e.problem) problems++;
      if (e.op != null) operations.add(e.op);
      // A reply time is measured from its own request. Do not mix in sent
      // frames, timeouts or the total write duration after verification.
      if ((e.result === 'ok' || e.result === 'declined') &&
          ['read', 'verify', 'write', 'rpc'].includes(e.category) &&
          Number.isFinite(e.duration) && e.duration >= 0) timed.push(e.duration);
    }
    timed.sort((a, b) => a - b);
    const middle = Math.floor(timed.length / 2);
    return {
      events: entries.length, operations: operations.size, problems,
      timeouts: entries.filter(e => e.result === 'timeout').length,
      replies: timed.length,
      median: !timed.length ? null : timed.length % 2 ? timed[middle] : (timed[middle - 1] + timed[middle]) / 2,
      p95: timed[Math.ceil(timed.length * .95) - 1] ?? null,
    };
  }

  function registerList(entries, query) {
    const terms = query.toLowerCase().split(/[\s._-]+/).filter(Boolean);
    return entries.filter(e => Number.isInteger(e.address)).map(e => ({
      address: '0x' + e.address.toString(16).padStart(4, '0'),
      key: e.component + '.' + e.name, kind: e.kind || '–', label: e.label || '',
      unit: e.unit || '', choices: Object.entries(e.enumTable || {}).filter(([key]) => key !== '-1'),
    })).filter(e => {
      const text = [e.address, e.key, e.kind, e.label].join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    });
  }

  function example() {
    // Includes a timeout and recovery. No commands or bike data are stored.
    const events = [];
    for (const [i, duration] of [15, 19, 800, 17, 25].entries()) {
      const op = i + 1;
      const start = i * 1000;
      const problem = i === 2;
      for (const [result, ms] of [['start', 0], ['sent', 1], [problem ? 'timeout' : 'ok', duration]]) {
        events.push({ id: events.length + 1, ms: start + ms, op, durationMs: ms,
          category: 'read', result, problem: result === 'timeout' });
      }
    }
    return { schema: 1, dropped: 0, events };
  }

  root.Bes3TraceAnalysis = { metrics, registerList, example };
})(window);

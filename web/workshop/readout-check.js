// Coverage of the summary's core readings, independent of the extended scan.
(function (root) {
  'use strict';
  const nonNegative = n => Number.isFinite(n) && n >= 0;
  const percent = n => nonNegative(n) && n <= 100;
  const fields = [
    ['STATE_OF_CHARGE', 'State of charge', percent],
    ['STATE_OF_HEALTH', 'Battery health', percent],
    ['NUMBER_OF_FULL_CHARGE_CYCLES', 'Full charge cycles', nonNegative],
    ['REMAINING_ENERGY', 'Remaining energy', nonNegative],
  ];

  function assess(values, summary) {
    const rows = [];
    function check(group, label, key, valid) {
      const entry = values[key];
      const status = !entry ? 'Not read'
        : entry.status === 'timeout' ? 'No response'
        : entry.status === 'declined' ? 'Read declined'
        : entry.status !== 'ok' ? 'Read failed'
        : valid(entry.value) ? 'Available' : 'Invalid reading';
      rows.push({ group, label, status });
    }
    check('', 'Total distance', 'DriveUnit.ODOMETER', nonNegative);
    check('', 'Service interval', 'RemoteControl.SERVICE_DUE', () => summary.service.readState === 'read');
    rows.push({ group: '', label: 'Fault memory',
      status: summary.issuesTruncated ? 'Partial readout' : summary.issuesScanned ? 'Available' : 'Not read' });
    const packs = summary.battery2 ? ['Battery', 'Battery2'] : ['Battery'];
    for (const [i, pack] of packs.entries()) {
      const group = packs.length > 1 ? 'Battery ' + (i + 1) : 'Battery';
      for (const [key, label, valid] of fields) check(group, label, pack + '.' + key, valid);
    }
    return { rows, available: rows.filter(row => row.status === 'Available').length };
  }

  function mount(el, values, summary) {
    if (!el) return;
    const { rows, available } = assess(values, summary);
    const add = (parent, tag, text) => {
      const node = document.createElement(tag);
      if (text) node.textContent = text;
      parent.append(node);
      return node;
    };
    el.replaceChildren();
    const heading = add(el, 'summary');
    add(heading, 'span', 'Core readings');
    add(heading, 'strong', available + ' / ' + rows.length);
    el.classList.toggle('has-gaps', available < rows.length);
    if (available < rows.length) add(el, 'p', 'Missing readings are not counted as faults.');
    const list = add(el, 'ul');
    let previousGroup;
    for (const { group, label, status } of rows) {
      if (group && group !== previousGroup) add(list, 'li', group).className = 'pack-heading';
      previousGroup = group;
      const item = add(list, 'li');
      add(item, 'span', label);
      add(item, 'span', status);
      if (status !== 'Available') item.className = 'has-gaps';
    }
  }
  root.Bes3ReadoutCheck = { assess, mount };
})(globalThis);

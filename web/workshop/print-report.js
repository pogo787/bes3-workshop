// Compact, identifier-free report for the browser's print and Save as PDF dialog.
(function (root) {
  'use strict';

  // Only documented drive families may influence the filename. A model name,
  // arbitrary product text or a serial number never enters the output path.
  function fileName(data) {
    const code = data.comps?.find(component => component.key === 'DriveUnit' && component.present)?.code;
    const known = typeof code === 'string' && /^BDU(?:306|314|332|334|336|338|344|346|347|348|374|376|378|384|386|388)[0-9xX]$/.test(code);
    return known ? 'bes3-summary-' + code + '.txt' : 'bes3-summary.txt';
  }

  function plainText(report) {
    const lines = ['BES3 Workshop', report.title, report.date];
    if (report.source) lines.push(report.source);
    for (const section of report.sections) {
      lines.push('', section.label);
      for (const [label, value] of section.rows) lines.push(label + '\t' + value);
      if (section.codes) lines.push(section.codes);
    }
    return lines.join('\r\n') + '\r\n';
  }

  function download(data) {
    const text = plainText(model(data));
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName(data);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function model(data) {
    const formatter = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
    const metric = (value, unit = '') => Number.isFinite(value) ? formatter.format(value) + unit : '—';
    const sections = [{
      label: 'BES3',
      rows: [['Total distance', metric(data.odoKm, ' km')], ['Motor distance', metric(data.odoMotorKm, ' km')],
        ['Operating time', metric(data.powerOnH, ' h')], ['Motor assistance', metric(data.supportH, ' h')]],
    }];
    for (const [index, pack] of [data, data.battery2].entries()) {
      if (!pack) continue;
      sections.push({
        label: 'Battery' + (data.battery2 ? ' ' + (index + 1) : ''),
        rows: [['Charge', metric(pack.soc, ' %')], ['Health', metric(pack.soh, ' %')],
          ['Full cycles', metric(pack.cycles)], ['Remaining energy', metric(pack.remainingWh, ' Wh')],
          ...(Number.isSafeInteger(pack.deepDischarges) && pack.deepDischarges >= 0
            ? [['Deep discharges', metric(pack.deepDischarges)]] : []),
          ...(Number.isFinite(pack.thermalSeconds) && pack.thermalSeconds >= 0
            ? [['Thermal protection', metric(pack.thermalSeconds, ' s')]] : [])],
      });
    }
    const codes = data.issues.filter(issue => typeof issue.code === 'string' && /^[a-f0-9]{6}$/i.test(issue.code));
    const count = data.issuesScanned ? metric(data.issues.length) + (data.issuesTruncated ? '+' : '') : 'Not checked';
    sections.push({ label: 'Fault memory' + ' · ' + count, rows: [], codes: codes.map(issue => issue.code).join(' · ') });
    return {
      title: 'Diagnostic summary', sections,
      date: new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(data.readAt),
      source: data.simulated || data.source === 'demo' ? 'Simulated data' : data.source === 'file' ? 'Saved readout' : '',
    };
  }

  function print(report, dark) {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;left:-200vw;top:0;width:210mm;height:297mm;border:0';
    frame.title = report.title;
    document.body.append(frame);
    try {
      const doc = frame.contentDocument;
      const add = (parent, tag, text = '') => {
        const element = doc.createElement(tag);
        element.textContent = text;
        parent.append(element);
        return element;
      };
      doc.documentElement.lang = 'en';
      doc.title = report.title;
      add(doc.head, 'style', `
        @page { size: A4; margin: 12mm; }
        body { --accent: #006c68; --line: #cad9df; --card: #f1f6f8;
          margin: 0; padding: 8mm; font: 11pt/1.45 system-ui, sans-serif;
          print-color-adjust: exact; -webkit-print-color-adjust: exact; color: #172d40; }
        body.dark { --accent: #67dfcd; --line: #436176; --card: #213e54; background: #172d40; color: #fff; }
        body::before { content: ''; display: block; height: 1.6mm; margin-bottom: 4mm;
          background: linear-gradient(90deg, #172d40 33.33%, #006c68 33.33% 66.67%, #2ab8a4 66.67%); }
        body > strong:first-child, h2 { color: var(--accent); }
        h1 { margin: 4mm 0 0; font-size: 23pt; }
        h2 { font-size: 13pt; margin: 5mm 0 1mm; border-bottom: 1px solid var(--line); }
        section { break-inside: avoid; }
        p { margin: 1mm 0; }
        div { display: flex; justify-content: space-between; padding: 1mm 2mm; }
        div:nth-of-type(odd) { background: var(--card); }
        strong { font-variant-numeric: tabular-nums; }
      `);
      doc.body.classList.toggle('dark', dark);
      add(doc.body, 'strong', 'BES3 Workshop');
      add(doc.body, 'h1', report.title);
      add(doc.body, 'p', report.date);
      if (report.source) add(doc.body, 'strong', report.source);
      for (const section of report.sections) {
        const block = add(doc.body, 'section');
        add(block, 'h2', section.label);
        for (const [label, value] of section.rows) {
          const row = add(block, 'div');
          add(row, 'span', label);
          add(row, 'strong', value);
        }
        if (section.codes) add(block, 'p', section.codes);
      }
      frame.contentWindow.onafterprint = () => frame.remove();
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 120000);
    } catch (error) {
      frame.remove();
      throw error;
    }
  }

  let dark = false;
  function mount(form, summary) {
    if (!form) return;
    const theme = document.createElement('label');
    theme.className = 'check';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = dark;
    checkbox.onchange = () => { dark = checkbox.checked; };
    theme.append(checkbox, ' Dark print summary');
    const button = document.createElement('button');
    button.className = 'btn btn--ghost';
    button.type = 'button';
    button.textContent = 'Print summary / Save as PDF';
    const hint = document.createElement('p');
    hint.className = 'field__hint';
    hint.textContent = 'The summary excludes identifiers, customer reference and notes. Enable background graphics for dark printing.';
    button.onclick = () => {
      try { print(model(summary()), dark); }
      catch { hint.textContent = 'Could not open the print dialog. Try Download PDF instead.'; }
    };
    const text = document.createElement('button');
    text.className = 'btn btn--ghost';
    text.type = 'button';
    text.textContent = 'Download summary (.txt)';
    text.onclick = () => {
      try { download(summary()); }
      catch { hint.textContent = 'Could not download the summary. Check browser download settings.'; }
    };
    form.append(theme, button, text, hint);
  }
  root.Bes3PrintReport = { mount, model, plainText, fileName };
})(window);

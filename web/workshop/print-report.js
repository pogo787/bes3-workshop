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
    lines.push('', report.notice);
    return lines.join('\r\n') + '\r\n';
  }

  function download(data, opts) {
    const text = plainText(model(data, opts));
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName(data);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function model(data, opts = {}) {
    const de = opts.language === 'de';
    const locale = de ? 'de-DE' : 'en-GB';
    const t = (en, german) => de ? german : en;
    const formatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    const metric = (value, unit = '') => Number.isFinite(value) ? formatter.format(value) + unit : '—';
    const service = data.service;
    const reminder = service?.readState === 'failed' ? t('Read failed', 'Lesen fehlgeschlagen')
      : !service || service.readState === 'missing' || service.set == null ? t('Not read', 'Nicht ausgelesen')
      : !service.set ? t('Not set', 'Nicht eingestellt')
      : [service.timestamp ? new Date(service.timestamp * 1000).toLocaleDateString(locale, { dateStyle: 'medium' }) : '',
        service.odometer ? new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(service.odometer / 1000) + ' km' : '']
        .filter(Boolean).join(' / ');
    const sections = [{
      label: 'BES3',
      rows: [
        [t('Total distance', 'Gesamtstrecke'), metric(data.odoKm, ' km')],
        [t('Service interval', 'Serviceintervall'), service?.dueAtRead ? reminder + ' · ' + t('Service due', 'Wartung fällig') : reminder],
        [t('Motor distance', 'Motorstrecke'), metric(data.odoMotorKm, ' km')],
        [t('Operating time', 'Betriebszeit'), metric(data.powerOnH, ' h')],
        [t('Motor assistance', 'Mit Unterstützung'), metric(data.supportH, ' h')],
      ],
    }];
    for (const [index, pack] of [data, data.battery2].entries()) {
      if (!pack) continue;
      const rows = [
        [t('Charge', 'Ladestand'), metric(pack.soc, ' %')],
        [t('Health', 'Akkuzustand'), metric(pack.soh, ' %')],
        [t('Full cycles', 'Vollladezyklen'), metric(pack.cycles)],
        [t('Remaining energy', 'Restenergie'), metric(pack.remainingWh, ' Wh')],
      ];
      if (Number.isSafeInteger(pack.deepDischarges) && pack.deepDischarges >= 0) {
        rows.push([t('Deep discharges', 'Tiefentladungen'), metric(pack.deepDischarges)]);
      }
      if (Number.isFinite(pack.thermalSeconds) && pack.thermalSeconds >= 0) {
        rows.push([t('Thermal protection', 'Temperaturschutz'), metric(pack.thermalSeconds, ' s')]);
      }
      if (typeof pack.charging === 'boolean') {
        rows.push([t('Charging', 'Ladevorgang aktiv'), pack.charging ? t('Yes', 'Ja') : t('No', 'Nein')]);
      }
      if (typeof pack.lightReserve === 'boolean') {
        rows.push([t('Light reserve reached', 'Lichtreserve erreicht'), pack.lightReserve ? t('Yes', 'Ja') : t('No', 'Nein')]);
      }
      sections.push({ label: t('Battery', 'Akku') + (data.battery2 ? ' ' + (index + 1) : ''), rows });
    }
    const issues = data.issues || [];
    const codes = issues.filter(issue => typeof issue.code === 'string' && /^[a-f0-9]{6}$/i.test(issue.code));
    const count = data.issuesScanned ? metric(issues.length) + (data.issuesTruncated ? '+' : '') : t('Not checked', 'Nicht geprüft');
    sections.push({ label: t('Fault memory', 'Fehlerspeicher') + ' · ' + count, rows: [], codes: codes.map(issue => issue.code).join(' · ') });
    const dt = new Date(data.readAt);
    return {
      title: t('Diagnostic summary', 'Diagnoseübersicht'), sections, locale,
      date: data.readAt != null && Number.isFinite(dt.getTime())
        ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(dt) : '—',
      source: data.simulated || data.source === 'demo' ? t('Simulated data', 'Simulierte Daten')
        : data.source === 'file' ? t('Saved readout', 'Gespeicherte Auslesung') : '',
      notice: 'https://github.com/pogo787/bes3-workshop',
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
      doc.documentElement.lang = report.locale;
      doc.title = report.title;
      add(doc.head, 'style', `
        @page { size: A4; margin: 15mm; }
        body { --accent: #006c68; --line: #cad9df; --card: #f1f6f8;
          margin: 0; padding: 0; font: 9.5pt/1.35 Arial, sans-serif;
          print-color-adjust: exact; -webkit-print-color-adjust: exact; color: #172d40; }
        body.dark { --accent: #67dfcd; --line: #436176; --card: #213e54; background: #172d40; color: #fff; }
        body > strong:first-child::after { content: ''; display: block; height: 1.6mm; margin: 2mm 0 7mm;
          background: linear-gradient(90deg, #172d40 55%, #006c68 55% 85%, #2ab8a4 85%); }
        body > strong:first-child, h2 { color: var(--accent); }
        h1 { margin: 4mm 0 0; font-size: 23pt; }
        h2 { font-size: 10pt; padding-bottom: 1mm; margin: 5mm 0 1mm; border-bottom: 1px solid currentColor; }
        section { break-inside: avoid; }
        h1, h2 { break-after: avoid; }
        div { break-inside: avoid; overflow-wrap: anywhere; }
        p { margin: 1mm 0; }
        div { display: grid; grid-template-columns: 52mm minmax(0, 1fr); padding: 0.9mm 0; }
        footer { margin-top: 8mm; padding-top: 2mm; border-top: 1px solid var(--line); font-size: 8pt; }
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
      const footer = add(doc.body, 'footer');
      const link = add(footer, 'a', report.notice);
      link.href = report.notice;
      link.style.color = 'inherit';
      frame.contentWindow.onafterprint = () => frame.remove();
      frame.contentWindow.print();
      setTimeout(() => frame.remove(), 120000);
    } catch (error) {
      frame.remove();
      throw error;
    }
  }

  let dark = false;
  function mount(form, summary, opts = {}) {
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
      try { print(model(summary(), opts), dark); }
      catch { hint.textContent = 'Could not open the print dialog. Try Download PDF instead.'; }
    };
    const text = document.createElement('button');
    text.className = 'btn btn--ghost';
    text.type = 'button';
    text.textContent = 'Download summary (.txt)';
    text.onclick = () => {
      try { download(summary(), opts); }
      catch { hint.textContent = 'Could not download the summary. Check browser download settings.'; }
    };
    form.append(theme, button, text, hint);
  }
  root.Bes3PrintReport = { mount, model, plainText, fileName };
})(window);

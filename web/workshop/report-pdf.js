// BES3 Workshop – eBike report (PDF, A4, vector via jsPDF)
// Deliberately without any Bosch logo or trademarks of Bosch tools: unofficial report.
(function () {
  'use strict';

  const C = {
    ink: [0, 0, 0], ink2: [49, 68, 80], ink3: [77, 97, 111],
    slate: [23, 45, 64], teal: [0, 108, 104], mint: [42, 184, 164],
    line: [202, 217, 223],
  };
  // Clean generic accent stripe (slate → workshop teal)
  const STRIPE = [C.slate, C.teal, C.mint];
  // One side elevation for the screen and PDF. All dimensions are in the same
  // drawing units, including stroke widths. Only the palette and scale change.
  const GEO = {
    width: 420, height: 236,
    bb: [171, 157],
    tubes: [
      [[80, 153], [171, 157]], [[80, 153], [148, 97]],
      [[135, 49], [171, 157]], [[150, 94], [284, 48]],
      [[276, 31], [340, 153]], [[171, 157], [297, 72]],
    ],
    batt: [[194, 141], [280, 84]],
    draw(line, circle) {
      for (const hub of [[80, 153], [340, 153]]) {
        circle(hub, 69, 'slate', 13);
        circle(hub, 7, 'slate');
      }
      for (const [a, b] of this.tubes) line(a, b, 'slate', 9);
      line([117, 48], [154, 48], 'slate', 10);
      line([276, 31], [300, 20], 'slate', 8);
      line([300, 20], [310, 20], 'slate', 8);
      line(...this.batt, 'teal', 22);
      circle(this.bb, 17, 'slate');
      circle(this.bb, 7, 'teal');
    },
  };
  window.Bes3BikeGeometry = GEO;
  const PAGE_W = 210; const PAGE_H = 297; const M = 14; const CW = PAGE_W - 2 * M;

  // The cadence bar is deliberately neutral: a grey track and a blue fill stay
  // distinguishable in the PDF preview and in the exported file, and the black
  // value text keeps a 21:1 contrast on the white page.
  const CADENCE_COLORS = {
    track: [215, 216, 218],
    fill: [0, 98, 168],
    text: [0, 0, 0],
    background: [255, 255, 255],
  };

  // The report and the on-screen readout share the Other segment: amber, last
  // in the stack, and based only on the bike's own totals.
  const OTHER_COLOR = '#f59e0b';
  const OTHER_NOTE = 'Riding in assist modes that are not tracked by the bike (for example eMTB, Turbo).';

  function finiteNumber(value) {
    if (value === null || value === undefined || typeof value === 'boolean') return null;
    if (typeof value === 'string' && value.trim() === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  // Cadence fill in percent, clamped to the 0..120 rpm scale of the bar.
  // Numeric strings are accepted because a saved readout may carry them.
  function cadenceFill(value, max = 120) {
    const v = finiteNumber(value);
    const m = finiteNumber(max);
    if (v === null || m === null || m <= 0) return 0;
    return Math.max(0, Math.min(100, (v / m) * 100));
  }

  // Other = total - sum(tracked parts), in the unit of the caller (metres or
  // Wh). A missing or invalid total means there is no reliable residual, so
  // value is null and the segment must not be drawn. Values below the display
  // rounding (minVisible) are hidden instead of shown as a 0.0 segment.
  function otherShare(total, parts, minVisible = 0) {
    const t = finiteNumber(total);
    if (t === null || t < 0) return { value: null, visible: false };
    let sum = 0;
    for (const part of Array.isArray(parts) ? parts : []) {
      const n = finiteNumber(part);
      if (n !== null && n > 0) sum += n;
    }
    const value = Math.max(0, t - sum);
    const threshold = Math.max(0, finiteNumber(minVisible) || 0);
    return { value, visible: value > 0 && value >= threshold };
  }

  // Append the Other segment last. The helper does not mutate the caller's
  // items, so the same tracked-mode list can be reused for both charts.
  function withOtherSegment(items, other, key) {
    const out = Array.isArray(items) ? items.slice() : [];
    if (!other || !other.visible) return out;
    const value = finiteNumber(other.value);
    if (value === null || value <= 0) return out;
    const segment = { name: 'Other', color: OTHER_COLOR, other: true };
    segment[key === 'energy' ? 'energy' : 'distance'] = value;
    out.push(segment);
    return out;
  }

  // A probe row "returned a value" only when the read succeeded and the decoded
  // display is not an empty-payload placeholder.
  function probeRowHasValue(row) {
    if (!row || row.redacted === true || row.status !== 'ok') return false;
    const display = String(row.display === null || row.display === undefined ? '' : row.display).trim();
    if (!display || /^\(empty\)$/i.test(display) || display === '–' || display === '-') return false;
    return true;
  }

  function probeSummary(rows) {
    const list = Array.isArray(rows) ? rows : [];
    let read = 0;
    for (const row of list) if (probeRowHasValue(row)) read += 1;
    return { total: list.length, read, empty: list.length - read };
  }

  // Average consumption of the untracked remainder: residual energy divided by
  // residual distance. Hidden when the residual distance is zero or either
  // total is missing, so a guess is never shown.
  function otherEfficiency(otherDistance, otherEnergy) {
    const d = otherDistance && finiteNumber(otherDistance.value);
    const e = otherEnergy && finiteNumber(otherEnergy.value);
    if (d === null || d <= 0 || e === null) return { visible: false, value: null };
    return { visible: true, value: e / (d / 1000) };
  }

  function hexToRgb(h) {
    const m = /^#?([0-9a-f]{6})$/i.exec(h || '');
    if (!m) return [176, 180, 186];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const fill = (doc, c) => doc.setFillColor(c[0], c[1], c[2]);
  const stroke = (doc, c) => doc.setDrawColor(c[0], c[1], c[2]);
  const color = (doc, c) => doc.setTextColor(c[0], c[1], c[2]);
  function font(doc, size, style = 'normal', c = C.ink) { doc.setFont('helvetica', style); doc.setFontSize(size); color(doc, c); }
  // One clean line style for every report glyph: a single stroke width with
  // rounded caps and joins. Restored afterwards so frames and tables keep their
  // default square style.
  function glyphLine(doc, w = 0.5) {
    doc.setLineWidth(w); doc.setLineCap('round'); doc.setLineJoin('round');
  }
  function glyphLineReset(doc) {
    doc.setLineCap('butt'); doc.setLineJoin('miter');
  }

  // EB13100000 -> "EB13 100 000" (grouped for readability)
  function fmtPart(p) {
    if (!p) return p;
    const m = /^([A-Z]{2}\d{2})(\w{3})(\w{3})$/.exec(String(p).replace(/\s/g, ''));
    return m ? `${m[1]} ${m[2]} ${m[3]}` : p;
  }

  // A dependency-free vector glyph per component type. Used in the report when
  // neither the embedded base64 images nor the session-only remote photos are
  // available, so the thumbnail column is never empty. Keys are the component
  // keys used by the UI (the same ones that receive a photograph).
  const COMPONENT_GLYPHS = Object.freeze({
    DriveUnit: 'motor',
    Battery: 'battery',
    Battery2: 'battery2',
    RemoteControl: 'control',
    MiniRemote: 'mini',
    HeadUnit: 'display',
    ConnectModule: 'module',
    AntiLockBrakeSystem: 'abs',
  });
  const COMPONENT_GLYPH_KEYS = Object.freeze(Object.keys(COMPONENT_GLYPHS));
  function hasComponentGlyph(key) {
    return Object.prototype.hasOwnProperty.call(COMPONENT_GLYPHS, key);
  }

  // Draws an 18 × 14 mm tile. All coordinates are relative to the tile, so the
  // same glyph works at any page size. Returns false for an unknown key.
  function drawComponentGlyph(doc, key, x, y, w = 18, h = 14) {
    if (!hasComponentGlyph(key)) return false;
    const kind = COMPONENT_GLYPHS[key];
    const cx = x + w / 2;
    const cy = y + h / 2;
    const line = [70, 72, 76];
    fill(doc, [243, 244, 246]);
    doc.roundedRect(x, y, w, h, 1.2, 1.2, 'F');
    stroke(doc, [208, 211, 215]);
    doc.setLineWidth(0.2);
    doc.roundedRect(x, y, w, h, 1.2, 1.2, 'S');
    color(doc, line);
    doc.setDrawColor(line[0], line[1], line[2]);
    glyphLine(doc, 0.5);
    if (kind === 'motor') {
      doc.circle(cx, cy, 3.3, 'S');
      doc.circle(cx, cy, 1.0, 'F');
      doc.line(cx - 4.6, cy - 2.2, cx - 3.3, cy - 1.1);
      doc.line(cx - 4.6, cy + 2.2, cx - 3.3, cy + 1.1);
      doc.line(cx + 4.6, cy - 2.2, cx + 3.3, cy - 1.1);
      doc.line(cx + 4.6, cy + 2.2, cx + 3.3, cy + 1.1);
    } else if (kind === 'battery' || kind === 'battery2') {
      const bx = kind === 'battery2' ? cx - 5.2 : cx - 4.6;
      doc.roundedRect(bx, cy - 2.8, 8.0, 5.6, 0.9, 0.9, 'S');
      doc.rect(bx + 8.0, cy - 1.2, 1.2, 2.4, 'F');
      doc.line(bx + 2.0, cy - 1.7, bx + 2.0, cy + 1.7);
      doc.line(bx + 4.0, cy - 1.7, bx + 4.0, cy + 1.7);
      doc.line(bx + 6.0, cy - 1.7, bx + 6.0, cy + 1.7);
      if (kind === 'battery2') doc.line(cx + 6.0, cy - 3.4, cx + 8.2, cy - 3.4);
    } else if (kind === 'control') {
      doc.roundedRect(cx - 5.8, cy - 1.7, 11.6, 3.4, 1.7, 1.7, 'S');
      doc.circle(cx - 3.6, cy, 0.8, 'F');
      doc.circle(cx, cy, 0.8, 'F');
      doc.circle(cx + 3.6, cy, 0.8, 'F');
    } else if (kind === 'mini') {
      doc.roundedRect(cx - 3.1, cy - 1.6, 6.2, 3.2, 1.6, 1.6, 'S');
      doc.circle(cx - 1.3, cy, 0.6, 'F');
      doc.circle(cx + 1.3, cy, 0.6, 'F');
    } else if (kind === 'display') {
      doc.roundedRect(cx - 4.4, cy - 3.6, 8.8, 5.4, 0.7, 0.7, 'S');
      doc.line(cx, cy + 1.8, cx, cy + 3.2);
      doc.line(cx - 2.6, cy + 3.2, cx + 2.6, cy + 3.2);
      doc.line(cx - 2.6, cy - 1.4, cx + 2.6, cy - 1.4);
    } else if (kind === 'module') {
      doc.roundedRect(cx - 4.4, cy - 1.8, 8.8, 4.4, 0.7, 0.7, 'S');
      doc.line(cx + 1.4, cy - 1.8, cx + 3.4, cy - 4.2);
      doc.circle(cx + 3.9, cy - 4.6, 0.5, 'F');
      doc.line(cx - 5.2, cy + 3.6, cx + 5.2, cy + 3.6);
    } else if (kind === 'abs') {
      doc.circle(cx, cy, 4.4, 'S');
      doc.circle(cx, cy, 2.4, 'S');
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        doc.line(cx + Math.cos(a) * 4.4, cy + Math.sin(a) * 4.4, cx + Math.cos(a) * 5.0, cy + Math.sin(a) * 5.0);
      }
      font(doc, 3.4, 'bold', line);
      doc.text('ABS', cx, cy + 1.2, { align: 'center' });
    }
    glyphLineReset(doc);
    return true;
  }

  // One distinct line glyph per battery metric. All share a single stroke width
  // and colour, matching the monochrome vector glyphs used for component
  // thumbnails and in the Configuration cards. Returns false for an unknown kind.
  const BATTERY_GLYPH_KEYS = Object.freeze(['soc', 'volt', 'cyc', 'kwh', 'cold', 'hot', 'soh', 'remaining']);
  function hasBatteryGlyph(kind) {
    return BATTERY_GLYPH_KEYS.indexOf(kind) !== -1;
  }
  function drawBatteryGlyph(doc, kind, x, y0, col = C.ink) {
    if (!hasBatteryGlyph(kind)) return false;
    stroke(doc, col); fill(doc, col); glyphLine(doc, 0.5);
    const cell = () => {
      doc.roundedRect(x + 1.2, y0 + 1.6, 5.6, 7.8, 0.8, 0.8, 'S');
      doc.roundedRect(x + 3.1, y0 + 0.8, 1.8, 0.8, 0.2, 0.2, 'S');
    };
    if (kind === 'soc') {
      // Battery with three even level bars.
      cell();
      [0, 1, 2].forEach((k) => doc.rect(x + 2.2, y0 + 3.0 + k * 2.2, 3.6, 1.4, 'F'));
    } else if (kind === 'volt') {
      // Lightning bolt.
      doc.line(x + 4.8, y0 + 1.2, x + 2.8, y0 + 5.2);
      doc.line(x + 2.8, y0 + 5.2, x + 4.2, y0 + 5.2);
      doc.line(x + 4.2, y0 + 5.2, x + 3.0, y0 + 9.2);
      doc.line(x + 3.0, y0 + 9.2, x + 5.6, y0 + 4.4);
      doc.line(x + 5.6, y0 + 4.4, x + 4.2, y0 + 4.4);
      doc.line(x + 4.2, y0 + 4.4, x + 4.8, y0 + 1.2);
    } else if (kind === 'cyc') {
      // Circular arrow: a smooth open arc with one clear arrowhead.
      const cx = x + 4.0, cy = y0 + 5.2, r = 3.3;
      const a0 = -Math.PI * 0.30, steps = 24;
      const a1 = a0 + Math.PI * 1.85; // leave a 27-degree gap for the arrowhead
      let px = cx + Math.cos(a0) * r, py = cy + Math.sin(a0) * r;
      for (let i = 1; i <= steps; i++) {
        const a = a0 + (a1 - a0) * (i / steps);
        const nx = cx + Math.cos(a) * r, ny = cy + Math.sin(a) * r;
        doc.line(px, py, nx, ny);
        px = nx; py = ny;
      }
      const tx = -Math.sin(a1), ty = Math.cos(a1);
      const px2 = -ty, py2 = tx;
      doc.line(px, py, px - tx * 1.6 + px2 * 0.9, py - ty * 1.6 + py2 * 0.9);
      doc.line(px, py, px - tx * 1.6 - px2 * 0.9, py - ty * 1.6 - py2 * 0.9);
    } else if (kind === 'kwh') {
      // Ascending bars on a baseline: energy delivered over lifetime.
      [3.0, 4.8, 6.6].forEach((h, i) => doc.rect(x + 1.4 + i * 2.0, y0 + 9.2 - h, 1.4, h, 'S'));
      doc.line(x + 0.9, y0 + 9.4, x + 7.4, y0 + 9.4);
    } else if (kind === 'cold' || kind === 'hot') {
      // Thermometer: mercury height plus a compact - / + mark for min / max.
      doc.roundedRect(x + 3.3, y0 + 1.2, 1.6, 5.8, 0.8, 0.8, 'S');
      doc.circle(x + 4.1, y0 + 8.0, 1.4, 'S');
      doc.line(x + 4.1, y0 + 7.0, x + 4.1, y0 + (kind === 'hot' ? 2.0 : 4.8));
      doc.line(x + 1.2, y0 + 2.6, x + 2.4, y0 + 2.6);
      if (kind === 'hot') doc.line(x + 1.8, y0 + 2.0, x + 1.8, y0 + 3.2);
    } else if (kind === 'soh') {
      // Shield with a check: state of health.
      doc.line(x + 1.4, y0 + 2.0, x + 4.0, y0 + 1.0);
      doc.line(x + 4.0, y0 + 1.0, x + 6.6, y0 + 2.0);
      doc.line(x + 6.6, y0 + 2.0, x + 6.2, y0 + 6.0);
      doc.line(x + 6.2, y0 + 6.0, x + 4.0, y0 + 9.2);
      doc.line(x + 4.0, y0 + 9.2, x + 1.8, y0 + 6.0);
      doc.line(x + 1.8, y0 + 6.0, x + 1.4, y0 + 2.0);
      doc.line(x + 2.6, y0 + 4.8, x + 3.6, y0 + 5.8);
      doc.line(x + 3.6, y0 + 5.8, x + 5.5, y0 + 3.8);
    } else {
      // Remaining energy: one half-height fill, distinct from the three SoC bars.
      cell();
      doc.rect(x + 2.2, y0 + 5.4, 3.6, 3.8, 'F');
    }
    glyphLineReset(doc);
    return true;
  }

  // Page measurements are millimetres. Keep document language independent of the UI.
  function build(d, opts = {}) {
    opts = { ...opts, anonymize: opts.anonymize !== false };
    const { jsPDF } = window.jspdf;
    const H = opts.helpers || {};
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const de = opts.language === 'de';
    const locale = de ? 'de-DE' : 'en-GB';
    const t = (en, german) => de ? german : en;
    const title = t('eBike diagnostic report', 'eBike-Diagnosebericht');
    const repository = 'github.com/pogo787/bes3-workshop';
    doc.setProperties({ title, subject: repository, creator: 'BES3 Workshop' });
    doc.setLanguage?.(locale);

    const nf = [0, 1, 2].map(maximumFractionDigits => new Intl.NumberFormat(locale, { maximumFractionDigits }));
    const dash = '–';
    const metric = (v, unit = '', places = 1, divisor = 1) =>
      Number.isFinite(v) ? nf[places].format(v / divisor) + (unit ? ' ' + unit : '') : dash;
    const date = (value, withTime = false) => {
      const dt = new Date(value);
      if (value == null || !Number.isFinite(dt.getTime())) return dash;
      return dt.toLocaleString(locale, { dateStyle: 'medium', ...(withTime ? { timeStyle: 'short' } : {}) });
    };
    const yesNo = (v) => typeof v === 'boolean' ? (v ? t('Yes', 'Ja') : t('No', 'Nein')) : dash;
    const onOff = (v) => typeof v === 'boolean' ? (v ? t('On', 'Ein') : t('Off', 'Aus')) : dash;
    const redacted = t('Hidden', 'Ausgeblendet');
    const identifier = (v) => !v ? dash : opts.anonymize ? redacted : v;
    const display = (v) => v == null || v === '' ? dash : String(v).replace(/[\r\n\t]+/g, ' ');
    const componentTitle = t('Components and software', 'Komponenten und Software');
    const components = d.comps || [];
    const issues = d.issues || [];
    const modes = d.modes || [];
    const demo = d.simulated || d.source === 'demo';
    const source = demo ? t('Demo · Simulated data', 'Demo · Simulierte Daten')
      : d.source === 'file' ? t('Saved readout', 'Gespeicherte Auslesung') : t('Bike readout', 'Fahrzeugauslesung');
    const readAt = date(d.readAt, true);
    const created = date(new Date());
    const componentName = (key, fallback) => ({
      RemoteControl: t('Control unit', 'Bedieneinheit'), DriveUnit: t('Drive unit', 'Antrieb'),
      HeadUnit: 'Display', Battery: t('Battery', 'Akku'), Battery2: t('Battery 2', 'Akku 2'),
      MiniRemote: 'Mini Remote', AntiLockBrakeSystem: 'ABS', GearShift: t('Gear system', 'Schaltung'),
    })[key] || fallback || key;
    let page = 0;
    let pageHeading = title;
    const version = window.Bes3WritePolicy?.VERSION?.version;
    let y = 0;
    const bottom = PAGE_H - 23;
    const right = PAGE_W - M;
    function rule(at, c = C.line, width = 0.2) {
      stroke(doc, c); doc.setLineWidth(width); doc.line(M, at, right, at);
    }
    function newPage(heading) {
      pageHeading = heading;
      if (page) doc.addPage();
      page++;
      font(doc, 9, 'normal', C.ink2);
      doc.text(source + '   /   ' + readAt, M, 14);
      font(doc, 12, 'bold', C.teal);
      doc.text('BES3 Workshop' + (version ? '  v' + version : ''), right, 14, { align: 'right' });
      let x = M;
      STRIPE.forEach((c, i) => {
        const w = CW * [0.55, 0.3, 0.15][i];
        fill(doc, c); doc.rect(x, 16.5, w, 1.65, 'F'); x += w;
      });
      rule(278);
      font(doc, 8, 'bold', C.slate);
      doc.text(t('Page ', 'Seite ') + page + ' / {bes3pages}', M, 282.5);
      font(doc, 8, 'normal', C.ink2);
      doc.text(title + '   /   ' + t('Created ', 'Erstellt ') + created, right, 282.5, { align: 'right' });
      font(doc, 8, 'normal', C.teal);
      doc.textWithLink(repository, M, 287, { url: 'https://' + repository });
      font(doc, 22.5, 'bold', C.slate);
      doc.text(heading, M, 36);
      y = 46;
    }
    function ensure(height, heading) {
      if (y + height > bottom) newPage(heading);
    }
    function section(label) {
      font(doc, 10, 'bold', C.teal); doc.text(label, M, y);
      rule(y + 1.9, C.slate, 0.26);
      y += 7;
    }
    function wrap(text, width, bold = false, size = 9) {
      font(doc, size, bold ? 'bold' : 'normal', bold ? C.slate : C.ink2);
      return doc.splitTextToSize(display(text), width);
    }
    function paragraph(lines, heading, bold = false) {
      for (const ln of lines) {
        ensure(4.5, heading);
        font(doc, 9, bold ? 'bold' : 'normal', bold ? C.slate : C.ink2);
        doc.text(ln, M, y);
        y += 4.5;
      }
    }
    // A block consists of pairs of label/value columns. Calculate line breaks
    // before page placement, including the longer labels used in German.
    function block(label, rows, component) {
      const inset = component ? 23 : 0;
      const widths = component ? [39, 41, 38, CW - inset - 118] : [48, 44, 44, CW - 136];
      const layout = rows.map(row => row.map((v, i) =>
        wrap(v, (row.length === 2 && i === 1 ? CW - inset - widths[0] : widths[i]) - 3, i % 2 === 1)));
      const heights = layout.map(row => Math.max(1, ...row.map(lines => lines.length)) * 4.1 + 1.5);
      const titleLines = wrap(label, CW - (component ? 24 : 0), true, 10);
      const extent = titleLines.length * 4.5 + 6 + heights.reduce((a, b) => a + b, 0);
      const continued = component ? componentTitle : pageHeading;
      ensure(Math.min(extent, 130), continued);
      if (component) {
        if (!drawComponentPhoto(component, M, y - 2, 18, 14)) drawComponentGlyph(doc, component.key, M, y - 2);
      }
      for (const ln of titleLines) {
        ensure(10, continued);
        font(doc, 10, 'bold', C.teal); doc.text(ln, M + (component ? 23 : 0), y);
        y += 4.5;
      }
      stroke(doc, C.slate); doc.setLineWidth(0.25);
      doc.line(M + inset, y - 2.6, right, y - 2.6); y += 2.5;
      layout.forEach((row, i) => {
        const lines = Math.max(1, ...row.map(col => col.length));
        if (heights[i] < 210 && y + heights[i] > bottom) newPage(continued);
        for (let j = 0; j < lines; j++) {
          ensure(4.1, continued);
          let x = M + inset;
          row.forEach((cell, k) => {
            font(doc, 9, k % 2 ? 'bold' : 'normal', k % 2 ? C.slate : C.ink2);
            if (cell[j]) doc.text(cell[j], x, y);
            x += widths[k];
          });
          y += 4.1;
        }
        y += 1.5;
      });
      y += 5;
    }
    function bike(x, y, w) {
      const scale = w / GEO.width;
      const point = ([px, py]) => [x + px * scale, y + py * scale];
      doc.setLineCap('round');
      GEO.draw((a, b, ink, width) => {
        stroke(doc, C[ink]);
        doc.setLineWidth(width * scale);
        doc.line(...point(a), ...point(b));
      }, (center, radius, ink, width) => {
        if (width) {
          stroke(doc, C[ink]);
          doc.setLineWidth(width * scale);
        } else fill(doc, C[ink]);
        doc.circle(...point(center), radius * scale, width ? 'S' : 'F');
      });
      doc.setLineCap('butt');
    }

    // The component photo for a component: the embedded base64 map when the
    // private tree ships it, otherwise the JPEG that was converted from the
    // session's remote photo (loaded with the header button).
    function componentPhoto(c) {
      if (!c) return null;
      const P = window.Bes3PartImages;
      if (P && typeof P.getPdfImage === 'function') return P.getPdfImage(c.key, c.code);
      const f = H.partImg && H.partImg(c.key, c.code);
      const tbl = window.Bes3PartImagesPdf;
      if (!f || !tbl) return null;
      const name = f.split('/').pop();
      return tbl[name] && Array.isArray(tbl[name + '#size']) ? { data: tbl[name], size: tbl[name + '#size'] } : null;
    }

    // Draws a component photo into a box; returns false when there is none or
    // the image cannot be embedded (the caller then draws the vector icon).
    function drawComponentPhoto(c, x, y0, maxW, maxH) {
      const entry = componentPhoto(c);
      if (!entry || !entry.data || !Array.isArray(entry.size)) return false;
      const [iw, ih] = entry.size;
      if (!iw || !ih) return false;
      const sc = Math.min(maxW / iw, maxH / ih);
      try {
        doc.addImage(entry.data, 'JPEG', x, y0, iw * sc, ih * sc);
        return true;
      } catch (_) {
        return false;
      }
    }

    const translated = value => value && typeof value === 'string'
      ? (window.Bes3Locale?.t(value, de ? 'de' : 'en') || value) : value;
    const service = d.service || {};
    const reminder = service.readState === 'failed' ? t('Read failed', 'Lesen fehlgeschlagen')
      : service.readState === 'missing' || service.set == null ? t('Not read', 'Nicht ausgelesen')
      : service.set ? [
      service.timestamp ? date(service.timestamp * 1000) : '',
      service.odometer ? metric(service.odometer, 'km', 0, 1000) : '',
    ].filter(Boolean).join(' / ') : t('Not set', 'Nicht eingestellt');
    const findings = d.issuesTruncated && !issues.length ? t('Incomplete', 'Unvollständig')
      : !d.issuesScanned ? t('Not checked', 'Nicht geprüft')
      : issues.length || d.issuesTruncated ? String(issues.length) + (d.issuesTruncated ? '+' : '') + t(' stored', ' gespeichert')
        : t('No faults stored', 'Kein Eintrag');
    newPage(title);
    font(doc, 11, 'normal', C.ink2);
    doc.text(t('Odometer', 'Kilometerstand') + '   ' + metric(d.odoKm, 'km'), M, 42);
    bike(right - 47, 20, 47);
    y = 52;
    block(t('Overview', 'Übersicht'), [
      [t('Fault memory', 'Fehlerspeicher'), findings, t('Service interval', 'Serviceintervall'),
        service.dueAtRead ? reminder + ' · ' + t('Service due', 'Wartung fällig') : reminder],
      [t('Battery charge', 'Ladestand'), metric(d.soc, '%'), t('Battery health', 'Akkuzustand'), metric(d.soh, '%')],
      ...(d.battery2 ? [[t('Battery 2 charge', 'Ladestand Akku 2'), metric(d.battery2.soc, '%'),
        t('Battery 2 health', 'Zustand Akku 2'), metric(d.battery2.soh, '%')]] : []),
      [t('Distance with motor', 'Motorstrecke'), metric(d.odoMotorKm, 'km'), t('eBike Lock engaged', 'eBike Lock aktiv'), yesNo(d.locked)],
    ]);
    block(t('eBike information', 'eBike-Informationen'), [
      [t('Brand', 'Marke'), d.brand, t('Product line', 'Produktlinie'), d.line],
      [t('Category', 'Kategorie'), translated(d.category), t('Motor assist limit', 'Unterstützungsgrenze'), metric(d.legal, 'km/h')],
      ...(opts.anonymize ? [] : [
        [t('Bike model ID', 'Modell-ID'), d.modelId, 'eBike ID', d.oemBikeId],
        ['Bosch System ID', d.bikeId, t('Battery key number', 'Schlüsselnummer'), d.keyLock],
      ]),
    ]);
    const refText = opts.anonymize ? 'Redacted' : (opts.ref || dash);
    const noteText = opts.anonymize ? 'Redacted' : (opts.notes || '');
    font(doc, 9);
    const notes = doc.splitTextToSize(noteText, CW);
    const logo = !opts.anonymize && opts.logo;
    ensure(logo ? 36 : 18, title);
    section(t('Workshop information', 'Werkstattangaben'));
    if (opts.anonymize) {
      paragraph([t('Customer reference and notes withheld', 'Kundenreferenz und Notizen ausgeblendet')], title);
    } else {
      if (logo && logo.ratio > 0) {
        const height = Math.min(11, 42 / logo.ratio);
        doc.addImage(logo.data, 'PNG', M, y - 2, height * logo.ratio, height);
        y += height + 3;
      }
      if (opts.shop) paragraph(wrap(opts.shop, CW, true), title, true);
      if (opts.ref) paragraph(wrap(t('Customer reference', 'Kundenreferenz') + ' · ' + refText, CW, true), title, true);
      if (opts.bikeRef) paragraph(wrap(t('Bicycle reference', 'Fahrradreferenz') + ' · ' + opts.bikeRef, CW), title);
      if (noteText) paragraph(notes, title);
      if (opts.advice) {
        y += 3;
        ensure(14, title);
        section(t('Service recommendations', 'Serviceempfehlungen'));
        font(doc, 9);
        paragraph(doc.splitTextToSize(opts.advice, CW), title);
      }
    }
    y += 6;
    const resultsTitle = t('Diagnostic results', 'Diagnoseergebnisse');
    ensure(issues.length ? 39 : 15, resultsTitle);
    section(t('Fault memory', 'Fehlerspeicher') + '   /   ' + findings);
    if (!issues.length) paragraph([!d.issuesScanned || d.issuesTruncated
      ? t('No complete fault check available.', 'Keine vollständige Fehlerprüfung verfügbar.')
      : t('No stored faults at the time of this readout.', 'Zum Zeitpunkt der Auslesung waren keine Fehler gespeichert.')], resultsTitle);
    for (const item of issues) {
      ensure(28, resultsTitle);
      const code = item.code || item.issueId;
      const label = componentName(item.component, item.componentDe);
      const severity = translated(item.severityDe || item.severity);
      paragraph(wrap([code, label, severity].filter(Boolean).join('   /   '), CW, true), resultsTitle, true);
      const meta = [
        item.timestamp ? date(item.timestamp * 1000, true) : '',
        item.activationCount != null ? t('Occurrences ', 'Häufigkeit ') + item.activationCount : '',
      ].filter(Boolean);
      if (meta.length) paragraph(wrap(meta.join('   /   '), CW), resultsTitle);
      for (const text of [item.title, item.description, item.measures].filter(Boolean)) {
        paragraph(wrap(translated(text), CW), resultsTitle);
      }
      y += 4;
    }

    const usage = t('eBike statistics', 'eBike-Statistik');
    newPage(usage);
    block(t('Operating hours', 'Betriebsstunden'), [
      [t('Total operating time', 'Betriebszeit gesamt'), metric(d.powerOnH, 'h'), t('With motor support', 'Mit Unterstützung'), metric(d.supportH, 'h')],
    ]);
    const cadenceRpm = finiteNumber(d.cadence);
    if (cadenceRpm != null && cadenceRpm >= 0) {
      ensure(19, usage);
      font(doc, 9, 'normal', C.ink2);
      doc.text(t('Average rider cadence', 'Durchschnittliche Trittfrequenz'), M, y);
      font(doc, 9, 'bold', C.ink);
      doc.text(metric(cadenceRpm, t('rpm', 'U/min')), right, y, { align: 'right' });
      fill(doc, CADENCE_COLORS.track); doc.rect(M, y + 3, CW, 2.5, 'F');
      fill(doc, CADENCE_COLORS.fill); doc.rect(M, y + 3, CW * cadenceFill(cadenceRpm) / 100, 2.5, 'F');
      font(doc, 8, 'normal', C.ink3);
      doc.text(t('0 rpm', '0 U/min'), M, y + 10);
      doc.text(t('120 rpm', '120 U/min'), right, y + 10, { align: 'right' });
      y += 20;
    }

    // Use the same mode colours and thresholds as the readout. A missing
    // counter never contributes a fictitious zero to the efficiency calculation.
    const tracked = modes.filter(m => Number.isFinite(m.distance) || Number.isFinite(m.energy));
    const otherD = otherShare(d.odoKm == null ? null : d.odoKm * 1000, tracked.map(m => m.distance), 50);
    const otherE = otherShare(d.totalEnergyWh, tracked.map(m => m.energy), 5);
    const otherEff = otherEfficiency(otherD, otherE);
    const effModes = tracked.filter(m => m.distance > 0 && Number.isFinite(m.energy));
    if (otherEff.visible) effModes.push({ name: 'Other', color: OTHER_COLOR, other: true, distance: otherD.value, energy: otherE.value });
    const sum = (list, key) => list.reduce((total, m) => total + m[key], 0);
    function segBar(en, german, key, list) {
      const available = list.filter(m => Number.isFinite(m[key]) && m[key] >= 0);
      if (!available.length) return;
      const total = sum(available, key);
      const average = list === effModes;
      const totalDistance = average ? sum(available, 'distance') : 0;
      const label = t(en, german);
      const format = (n, distance) => average ? metric(n / (distance / 1000), 'Wh/km', 2)
        : key === 'energy' ? metric(n, 'kWh', 2, 1000) : metric(n, 'km', 1, 1000);
      ensure(23 + Math.ceil(available.length / 4) * 6, usage);
      font(doc, 10, 'bold', C.teal); doc.text(label, M, y);
      doc.text(format(total, totalDistance), right, y, { align: 'right' });
      y += 3;
      // Rates cannot be added. Use a rule instead of a stacked bar for Wh/km.
      if (average) {
        rule(y); y += 6;
      } else {
        fill(doc, C.line); doc.rect(M, y, CW, 3.5, 'F');
        let x = M;
        for (const m of available) {
          const w = total > 0 ? CW * m[key] / total : 0;
          if (w) { fill(doc, hexToRgb(m.color)); doc.rect(x, y, w, 3.5, 'F'); }
          x += w;
        }
        y += 9;
      }
      available.forEach((m, i) => {
        if (i && i % 4 === 0) { y += 6; ensure(6, usage); }
        const left = M + (i % 4) * CW / 4;
        fill(doc, hexToRgb(m.color)); doc.roundedRect(left, y - 2.5, 2.7, 2.7, 0.5, 0.5, 'F');
        const name = m.other ? t('Other', 'Sonstige') : m.name;
        font(doc, 8, 'bold', C.slate); doc.text(doc.splitTextToSize(display(name), 18)[0], left + 4, y);
        font(doc, 8, 'normal', C.ink2); doc.text(format(m[key], m.distance), left + CW / 4 - 2, y, { align: 'right' });
      });
      y += 12;
    }
    segBar('Distance ridden', 'Gefahrene Strecke', 'distance', withOtherSegment(tracked, otherD, 'distance'));
    segBar('Energy consumption', 'Energieverbrauch', 'energy', withOtherSegment(tracked, otherE, 'energy'));
    segBar('Average energy consumption', 'Durchschnittlicher Energieverbrauch', 'energy', effModes);
    if (otherD.visible || otherE.visible) {
      paragraph(wrap(t('Other · ' + OTHER_NOTE, 'Sonstige · Differenz zwischen Gesamtwert und den erfassten Unterstützungsmodi.'), CW), usage);
      y += 4;
    }
    newPage(componentTitle);
    const fitted = components.filter(c => c.present);
    for (const c of fitted) {
      const name = componentName(c.key, c.type);
      block(name + (c.name && c.name !== name ? '   ' + translated(c.name) : ''), [
        [t('Software version', 'Softwareversion'), c.sw, t('Product code', 'Produktcode'), c.code],
        [t('Hardware version', 'Hardwareversion'), c.hw, t('Serial number', 'Seriennummer'), identifier(c.serial)],
        [t('Part number', 'Teilenummer'), fmtPart(c.part)],
      ], c);
    }
    const mini = fitted.find(c => c.key === 'MiniRemote');
    const accessory = mini && mini.present ? ' A Mini Remote (BRC3300) is paired in addition.' : '';
    if (accessory) paragraph([t(accessory.trim(), 'Eine Mini Remote (BRC3300) ist gekoppelt.')], componentTitle);
    const missing = components.filter(c => c.core && !c.present && c.key !== 'MiniRemote');
    if (missing.length) {
      paragraph(wrap(t('Not detected', 'Nicht erkannt') + ' · ' + missing.map(c => componentName(c.key, c.type)).join(', '), CW), componentTitle);
    }

    const packs = d.battery2 ? [d, d.battery2] : [d];
    packs.forEach((pack, i) => {
      const rows = [
        [t('State of charge', 'Ladestand'), metric(pack.soc, '%'), t('Battery health', 'Akkuzustand'), metric(pack.soh, '%')],
        [t('Full charge cycles', 'Vollladezyklen'), metric(pack.cycles), t('Remaining energy', 'Restenergie'), metric(pack.remainingWh, 'Wh')],
      ];
      if (i === 0) rows.push(
        [t('Cell voltage', 'Zellspannung'), metric(pack.voltage, 'V', 2),
          t('Energy delivered', 'Abgegebene Energie'), metric(pack.deliveredWh, 'kWh', 1, 1000)],
        [t('Min. temperature', 'Min. Temperatur'), metric(pack.tMin, '°C'), t('Max. temperature', 'Max. Temperatur'), metric(pack.tMax, '°C')],
      );
      if (pack.cyclesOnBike != null || pack.cyclesOffBike != null) rows.push(
        [t('Cycles on bike', 'Zyklen am Rad'), metric(pack.cyclesOnBike), t('Cycles off bike', 'Zyklen extern'), metric(pack.cyclesOffBike)]);
      if (pack.deepDischarges != null || pack.thermalSeconds != null) rows.push(
        [t('Deep discharges', 'Tiefentladungen'), metric(pack.deepDischarges), t('Thermal protection', 'Temperaturschutz'), metric(pack.thermalSeconds, 's')]);
      if (pack.charging != null || pack.lightReserve != null) rows.push(
        [t('Charging', 'Ladevorgang aktiv'), yesNo(pack.charging), t('Light reserve reached', 'Lichtreserve erreicht'), yesNo(pack.lightReserve)]);
      block(t('Battery', 'Akku') + (packs.length > 1 ? ' ' + (i + 1) : ''), rows);
    });
    const config = t('Configuration', 'Konfiguration');
    newPage(config);
    const light = d.light || {};
    const startup = [
      t('Not set', 'Nicht eingestellt'), t('Always on (DRL)', 'Immer an (Tagfahrlicht)'),
      t('Manual', 'Manuell'), t('Automatic', 'Automatisch'),
    ][light.config] ?? light.config;
    block(t('General settings', 'Allgemeine Einstellungen'), [
      [t('Speed class', 'Geschwindigkeitsklasse'), translated(d.speedClass),
        t('Assistance cut-off', 'Abschaltgrenze'), metric(d.maxAssist, 'km/h')],
      [t('System language', 'Systemsprache'), translated(d.language), t('Units', 'Einheiten'), translated(d.units)],
      [t('Date and time', 'Datum und Uhrzeit'), d.time ? date(d.time * 1000, true) : null,
        t('Time zone', 'Zeitzone'), d.tz],
      [t('Start mode', 'Startmodus'), translated(d.startMode), t('Gear system', 'Schaltung'), translated(d.gearing)],
    ]);
    block(t('Security', 'Sicherheit'), [
      [t('Lock enabled', 'Sperre eingerichtet'), yesNo(d.lockFeature), t('Lock engaged', 'Sperre aktiv'), yesNo(d.locked)],
      [t('Tuning detected', 'Tuning erkannt'), yesNo(d.tuning?.flag), t('System IDs', 'System-IDs'),
        d.duId && d.rcId ? (d.idConflict ? t('Mismatch', 'Abweichung') : t('Matching', 'Identisch')) : null],
    ]);
    block(t('Lights and power', 'Licht und Stromversorgung'), [
      [t('Light installed', 'Licht installiert'), yesNo(light.available), t('Startup', 'Einschaltverhalten'), startup],
      [t('Light at readout', 'Licht beim Auslesen'), onOff(light.on), t('Light register', 'Lichtregister'), metric(light.powerW, 'W')],
      [t('Low power port', 'Kleiner Stromanschluss'), onOff(d.ports?.low?.status === 'ok' ? d.ports.low.value : null),
        t('High power port', 'Großer Stromanschluss'), onOff(d.ports?.high?.status === 'ok' ? d.ports.high.value : null)],
    ]);
    block(t('Drivetrain and wheels', 'Antrieb und Laufräder'), [
      [t('Walk assist enabled', 'Schiebehilfe aktiv'), yesNo(d.walk?.enabled), t('Walk assist speed', 'Schiebehilfe'), metric(d.walk?.speed, 'km/h')],
      [t('Rear wheel (factory)', 'Hinterradumfang (Werk)'), metric(d.wheelOem, 'mm', 0),
        t('Rear wheel (user)', 'Hinterradumfang (Nutzer)'), metric(d.wheelUser, 'mm', 0)],
      [t('Max. gear ratio', 'Max. Übersetzung'), metric(d.gearRatio, '', 2), 'eShift', yesNo(d.eShift)],
    ]);

    const heading = t('Support modes', 'Unterstützungsmodi');
    const labels = de ? ['Anzeigename', 'Anwendung', 'Drehmoment', 'Assist.', 'Max. km/h', 'Dynamik', 'Leistung', 'Traktion', 'Spanner']
      : ['Display name', 'Application', 'Torque', 'Assist', 'Max. km/h', 'Dynamics', 'Power', 'Traction', 'Tensioner'];
    const starts = [0, 29, 59, 82, 98, 115, 134, 151, 167, CW];
    function tableHead() {
      ensure(23, config);
      section(heading);
      font(doc, 7, 'normal', C.ink2);
      labels.forEach((v, i) => doc.text(v, M + starts[i], y));
      y += 6;
    }
    tableHead();
    for (const mode of modes) {
      const u = mode.udam || {};
      const cells = [
        mode.name, mode.configId && String(mode.configId) !== '0' ? mode.configId : dash,
        metric(u.maximumMotorTorque, 'Nm'), metric(u.assistLevel, '%'), metric(u.maximumBikeSpeed, '', 1, 100),
        metric(u.accelerationResponse, '%'), metric(u.maximumMotorPower, 'W'), metric(u.tractionControl), onOff(u.driveTrainTensioner),
      ].map((v, i) => wrap(v, starts[i + 1] - starts[i] - (i ? 1 : 5), true, 8));
      const count = Math.max(...cells.map(c => c.length));
      if (y + Math.min(count * 4 + 2, 195) > bottom) { newPage(config); tableHead(); }
      fill(doc, hexToRgb(mode.color)); doc.roundedRect(M, y - 2.5, 2.7, 2.7, 0.6, 0.6, 'F');
      for (let j = 0; j < count; j++) {
        if (y + 4 > bottom) { newPage(config); tableHead(); }
        font(doc, 8, 'bold', C.slate);
        cells.forEach((cell, i) => { if (cell[j]) doc.text(cell[j], M + starts[i] + (i ? 0 : 4), y); });
        y += 4;
      }
      y += 1.5;
    }
    if (!modes.length) paragraph([t('No mode values read', 'Keine Moduswerte ausgelesen')], config);
    y += 5;
    if (!opts.anonymize && opts.changes?.length) {
      const changesTitle = t('Last write results', 'Letzte Schreibergebnisse');
      newPage(changesTitle);
      paragraph(wrap(t('Only verified steps matched the requested value on read-back.',
        'Nur bei verifizierten Schritten entsprach der Rücklesewert dem angeforderten Wert.'), CW), changesTitle);
      y += 5;
      for (const row of opts.changes) {
        block(translated(row.label), [
          [t('Result', 'Ergebnis'), translated(row.status)],
          [t('Before', 'Vorher'), translated(row.before)],
          [t('Requested', 'Angefordert'), translated(row.requested)],
          [t('Read-back', 'Rücklesewert'), translated(row.after)],
        ]);
      }
    }
    doc.putTotalPages('{bes3pages}');
    return doc;
  }

  window.Bes3WorkshopReport = { build };
  window.Bes3WorkshopPresentation = {
    cadenceFill, otherShare, withOtherSegment, otherEfficiency, probeRowHasValue, probeSummary,
    OTHER_COLOR, OTHER_NOTE, CADENCE_COLORS,
    COMPONENT_GLYPH_KEYS, hasComponentGlyph, drawComponentGlyph,
    BATTERY_GLYPH_KEYS, hasBatteryGlyph, drawBatteryGlyph,
  };
})();

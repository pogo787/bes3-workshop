// Own the report form, preview URL and download lifecycle for one workshop window.
window.Bes3ReportView = function createReportView(context) {
  'use strict';
  const { document, esc, connBanner, summary, partImg, localISODate, toast } = context;
  const $ = id => document.getElementById(id);
  const reportOpts = { ref: '', notes: '', anonymize: true, language: window.Bes3Locale?.language || 'en' };
  const privateFields = { rRef: 'ref', rNotes: 'notes', rShop: 'shop', rBike: 'bikeRef', rAdvice: 'advice' };
  let lastBatch = [];
  let logoRequest = 0;
  let reportLanguageChosen = false;
  let previewTimer;
  let reportUrl = null;
  function enableDownload(ready) {
    const button = $('view-report')?.querySelector('[data-act="pdfDownload"]');
    if (button) button.disabled = !ready;
  }
  function releasePreview() {
    logoRequest++;
    clearTimeout(previewTimer);
    if (reportUrl) URL.revokeObjectURL(reportUrl);
    reportUrl = null;
    enableDownload(false);
  }
  function renderReport() {
    const el = $('view-report');
    el.innerHTML = `${connBanner()}<div class="section report">
      <div class="card">
        <h2 class="section__title">Diagnostic report</h2>
        <p class="section__sub" style="margin-bottom:20px">Multi-page A4 PDF.</p>
        <div class="form">
          <label>Report language<select class="select" id="rLanguage">
            <option value="en">English</option><option value="de">German</option>
          </select></label>
          <label class="check"><input type="checkbox" id="rAnon" ${reportOpts.anonymize ? 'checked' : ''}> Anonymize identifiers (serial numbers, IDs, key lock number)</label>
          <p class="field__hint" id="reportPrivacy">${reportOpts.anonymize
            ? 'Private fields, branding and write results are excluded.'
            : 'Private PDF. Review all details before sharing.'}</p>
          <fieldset class="report-fields" ${reportOpts.anonymize ? 'disabled' : ''}>
            <legend>Workshop details</legend>
            <label>Workshop name<input class="input" id="rShop" maxlength="80" value="${reportOpts.anonymize ? '' : esc(reportOpts.shop)}"></label>
            <label>Workshop logo (PNG or JPEG, up to 2 MB)<input class="input" id="rLogo" type="file" accept="image/png,image/jpeg"></label>
            ${reportOpts.logo && !reportOpts.anonymize ? '<button id="rRemoveLogo" type="button" class="btn btn--ghost btn--sm">Remove logo</button>' : ''}
            <label>Customer reference<input class="input" id="rRef" maxlength="140" value="${reportOpts.anonymize ? '' : esc(reportOpts.ref)}"></label>
            <label>Bicycle reference<input class="input" id="rBike" maxlength="140" value="${reportOpts.anonymize ? '' : esc(reportOpts.bikeRef)}"></label>
            <label>Technician notes<textarea id="rNotes" maxlength="5000">${reportOpts.anonymize ? '' : esc(reportOpts.notes)}</textarea></label>
            <label>Service recommendations<textarea id="rAdvice" maxlength="2500">${reportOpts.anonymize ? '' : esc(reportOpts.advice)}</textarea></label>
            ${lastBatch.length ? `<label class="check"><input type="checkbox" id="rChanges" ${reportOpts.includeBatch && !reportOpts.anonymize ? 'checked' : ''}> Include last write results</label>` : ''}
          </fieldset>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
            <button class="btn btn--primary" data-act="pdfDownload" disabled>Download PDF</button>
            <button class="btn btn--ghost" data-act="pdfPreview">Refresh preview</button>
          </div>
        </div>
      </div>
      <div class="report__preview" id="pdfPreview"><div class="report__empty">Generating preview …</div></div>
    </div>`;
    $('rLanguage').value = reportOpts.language;
    $('rLanguage').onchange = e => {
      reportLanguageChosen = true;
      reportOpts.language = e.target.value;
      renderReport();
    };
    window.Bes3PrintReport?.mount(el.querySelector('.form'), summary, reportOpts);
    $('rRef').disabled = $('rNotes').disabled = reportOpts.anonymize;
    $('rAnon').setAttribute('aria-describedby', 'reportPrivacy');
    const schedule = () => {
      enableDownload(false);
      clearTimeout(previewTimer);
      previewTimer = setTimeout(previewPdf, 400);
    };
    for (const [id, key] of Object.entries(privateFields)) {
      $(id).oninput = e => { reportOpts[key] = e.target.value; schedule(); };
    }
    $('rAnon').onchange = e => {
      reportOpts.anonymize = e.target.checked;
      reportOpts.includeBatch = false;
      renderReport();
    };
    if ($('rChanges')) $('rChanges').onchange = e => { reportOpts.includeBatch = e.target.checked; previewPdf(); };
    if ($('rRemoveLogo')) $('rRemoveLogo').onclick = () => { delete reportOpts.logo; renderReport(); };
    $('rLogo').onchange = loadLogo;
    previewPdf();
  }

  // Decode locally and keep a small raster copy without original file metadata.
  async function loadLogo(event) {
    const file = event.target.files[0];
    if (!file || reportOpts.anonymize) return;
    const request = ++logoRequest;
    clearTimeout(previewTimer);
    enableDownload(false);
    let bitmap;
    try {
      if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 2 * 1024 * 1024) throw new Error();
      bitmap = await createImageBitmap(file);
      if (request !== logoRequest) return;
      const scale = Math.min(1, 420 / bitmap.width, 140 / bitmap.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      reportOpts.logo = { data: canvas.toDataURL('image/png'), ratio: canvas.width / canvas.height };
      renderReport();
    } catch {
      if (request !== logoRequest) return;
      event.target.value = '';
      toast('Choose a valid PNG or JPEG up to 2 MB.');
      previewPdf();
    } finally { bitmap?.close(); }
  }

  function recordBatch(rows) {
    lastBatch = rows;
    reportOpts.includeBatch = false;
  }

  function buildPdf() {
    const options = { ...reportOpts, helpers: { partImg } };
    if (options.anonymize) {
      for (const key of Object.values(privateFields)) options[key] = '';
      delete options.logo;
    } else if (options.includeBatch) options.changes = lastBatch;
    return window.Bes3WorkshopReport.build(summary(), options);
  }
  function previewPdf() {
    releasePreview();
    const box = $('pdfPreview'); if (!box) return;
    try {
      const doc = buildPdf();
      const nextUrl = URL.createObjectURL(doc.output('blob'));
      reportUrl = nextUrl;
      box.innerHTML = `<iframe title="Diagnostic report preview" src="${reportUrl}#view=FitH"></iframe>`;
      enableDownload(true);
    } catch (err) {
      console.error(err);
      box.innerHTML = `<div class="report__empty">Preview unavailable: ${esc(err.message)}</div>`;
    }
  }
  function downloadPdf() {
    try {
      // Never regenerate from a newer reading behind the visible preview.
      if (!reportUrl || !$('view-report')?.querySelector('[data-act="pdfDownload"]:enabled')) return;
      const stamp = localISODate();
      const link = document.createElement('a');
      link.href = reportUrl;
      link.download = `eBike-Diagnostic-Report-${stamp}.pdf`;
      link.click();
      toast('Diagnostic report saved');
    } catch (err) {
      console.error(err);
      toast(`Report could not be saved: ${err && err.message ? err.message : err}`);
    }
  }

  function reset() {
    releasePreview();
    for (const key of Object.values(privateFields)) reportOpts[key] = '';
    delete reportOpts.logo;
    recordBatch([]);
    reportOpts.anonymize = true;
    // A disconnected bike must not leave private form values in the hidden tab.
    $('view-report').innerHTML = '';
  }

  function syncLanguage(language) {
    if (!reportLanguageChosen) reportOpts.language = language;
  }

  return { render: renderReport, preview: previewPdf, download: downloadPdf, release: releasePreview, reset, syncLanguage, recordBatch };
};

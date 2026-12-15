// Presentation and navigation only. No transport, writer or device state.
(function (root) {
  'use strict';
  let activeTool = 'svcCard';
  let panel = 'summary';
  const byId = id => document.getElementById(id);
  const buttons = (container, choices, activate) => {
    const list = [];
    for (const [id, label] of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'section-choice';
      button.setAttribute('aria-controls', id);
      button.textContent = label;
      button.onclick = () => activate(id);
      container.append(button);
      list.push([id, button]);
    }
    return current => {
      for (const [id, button] of list) button.setAttribute('aria-pressed', String(current === id));
    };
  };

  function bindLanguage(button) {
    if (!button || !root.Bes3Locale) return;
    function update() {
      const next = root.Bes3Locale.language === 'de' ? 'English' : 'Deutsch';
      button.title = next;
      button.setAttribute('aria-label', next);
    }
    button.onclick = () => root.Bes3Locale.set(root.Bes3Locale.language === 'de' ? 'en' : 'de');
    update();
    document.addEventListener('bes3languagechange', update);
  }

  function tools(el, ids, cards) {
    const nav = el.querySelector('.tool-list');
    const choices = [
      ['svcCard', 'Service interval'], ['lightCard', 'Bike light'],
      ['portCard', 'Power ports'], ['preferences', 'Display and ride settings'],
      ['idCard', 'System ID'], ['advCard', 'Write Lab'],
    ];
    const picker = document.createElement('select');
    picker.className = 'select tool-picker';
    picker.setAttribute('aria-label', 'Tools');
    for (const [id, label] of choices) picker.add(new Option(label, id));
    const select = id => {
      activeTool = id;
      picker.value = id;
      highlight(id);
      for (const [key] of choices) {
        const card = byId(key);
        card.hidden = key !== id;
        card.open = key === id;
        cards[ids[key]] = card.open;
      }
    };
    const highlight = buttons(nav, choices, select);
    // Use the real header as the only heading for each tool.
    for (const [id, button] of choices.map(([id], i) => [id, nav.children[i]])) {
      const icon = byId(id).querySelector('.wcard__icon svg');
      if (icon) button.prepend(icon.cloneNode(true));
    }
    picker.onchange = () => select(picker.value);
    nav.append(picker);
    select(activeTool);
  }

  function readout(el, workshop, entries, refresh) {
    const choices = [['summary', 'Summary'], ['diagnosticScan', 'Diagnostics'], ['savedReadouts', 'Saved readouts']];
    const select = async id => {
      if (panel === 'diagnosticScan' && id !== panel) {
        const pause = root.Bes3DiagnosticScan.pauseActive(workshop);
        if (pause) await pause;
      }
      if (!nav.isConnected) return;
      panel = id;
      highlight(id);
      for (const [key] of choices) byId(key).hidden = key !== id;
    };
    const nav = el.querySelector('.read-list');
    const highlight = buttons(nav, choices, select);
    root.Bes3Snapshots.mount(byId('savedReadouts'), { capture: anonymize => workshop.exportState({ anonymize }) });
    root.Bes3DiagnosticScan.mount(byId('diagnosticScan'), workshop, entries, refresh);
    select(panel);
    // The scan panel owns availability, the registered plan and all I/O.
    const quick = el.querySelector('[data-quick]');
    const full = document.createElement('button');
    full.type = 'button';
    full.className = quick.className;
    full.textContent = 'Full scan';
    quick.after(full);
    for (const [profile, shortcut] of [['quick', quick], ['full', full]]) {
      const target = el.querySelector('[data-scan="' + profile + '"]');
      const sync = () => { shortcut.disabled = target.disabled; };
      sync();
      new MutationObserver(sync).observe(target, { attributeFilter: ['disabled'] });
      shortcut.setAttribute('aria-controls', 'diagnosticScan');
      shortcut.onclick = () => {
        if (!target.isConnected || target.disabled) return;
        select('diagnosticScan');
        target.click();
        const status = el.querySelector('#diagnosticScan [role="status"]');
        if (status) {
          status.tabIndex = -1;
          status.focus();
        }
      };
    }
  }

  root.Bes3Workspace = {
    readout, tools, bindLanguage,
    chooseTool(id) { activeTool = id; },
    reset() { activeTool = 'svcCard'; panel = 'summary'; },
  };
})(window);

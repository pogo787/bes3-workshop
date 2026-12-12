// Only register after an explicit request. Directly opened local files already
// work offline and do not support service workers.
(async function () {
  'use strict';
  const controls = document.getElementById('offlineControls');
  if (!controls || !window.isSecureContext || !('serviceWorker' in navigator) ||
      !['http:', 'https:'].includes(location.protocol)) return;

  const scope = new URL('./', location.href).href;
  const script = new URL('sw.js', scope).href;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn--ghost btn--sm';
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  controls.append(button, ' ', status);
  let registration;

  function display() {
    button.disabled = !!registration?.installing;
    button.textContent = registration ? 'Remove offline copy' : 'Save offline copy';
    status.textContent = registration?.installing ? 'Downloading Workshop files…'
      : registration?.waiting ? 'Update ready. Close all Workshop tabs to use the new release.'
      : registration ? 'Workshop and demo available offline in this browser.'
      : 'Save the app and demo here for use without a network connection.';
  }

  function trackInstall() {
    const worker = registration?.installing;
    display();
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (!registration) return;
      if (worker.state === 'redundant') {
        if (!registration.active) registration = null;
        display();
        status.textContent = 'Download failed. Check your connection and try again.';
      } else {
        display();
      }
    });
  }

  async function current() {
    const found = await navigator.serviceWorker.getRegistration(scope);
    if (found?.scope !== scope) return null;
    const workers = [found.installing, found.waiting, found.active].filter(Boolean);
    if (workers.some((worker) => worker.scriptURL !== script)) throw new Error('Scope already in use');
    return workers.length ? found : null;
  }

  try {
    registration = await current();
    controls.hidden = false;
    registration?.addEventListener('updatefound', trackInstall);
    trackInstall();
  } catch (_) {
    return;
  }

  button.onclick = async () => {
    button.disabled = true;
    try {
      const active = await current();
      if (registration) {
        if (active) await active.unregister();
        const prefix = 'bes3-shell:' + scope + ':';
        const keys = await caches.keys();
        await Promise.all(keys.filter((key) => key.startsWith(prefix)).map((key) => caches.delete(key)));
        registration = null;
        display();
        status.textContent = 'Offline copy removed. Close all Workshop tabs to finish.';
      } else {
        registration = active || await navigator.serviceWorker.register(script, { scope, updateViaCache: 'none' });
        registration.addEventListener('updatefound', trackInstall);
        trackInstall();
      }
    } catch (_) {
      display();
      status.textContent = 'Offline storage unavailable. Check your connection and browser settings.';
    }
  };
})();

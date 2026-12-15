// Opt-in static shell. Each release installs as one batch. The browser activates
// it only after tabs using the previous release have closed.
'use strict';
const release = '0.80.0';
const scope = self.registration.scope;
const prefix = 'bes3-shell:' + scope + ':';
const cacheName = prefix + release;
const files = [
  'index.html',
  'favicon.svg',
  'web/workshop/workshop.css',
  'web/workshop/snapshots.css',
  'web/debug-log.js',
  'src/address-registry.generated.js',
  'src/protocol.js',
  'src/messageTypes.js',
  'web/workshop/usb-ack.js',
  'web/transport-webusb.js',
  'web/transport-webble.js',
  'web/transport-webble-mcsp.js',
  'web/vendor/jspdf.umd.min.js',
  'web/workshop/local-assets.js',
  'web/workshop/part-images.js',
  'web/workshop/issues.js',
  'web/workshop/write-policy.js',
  'web/workshop/engine.js',
  'web/workshop/demo-data.js',
  'web/workshop/demo.js',
  'web/workshop/report-pdf.js',
  'web/workshop/connection-doctor.js',
  'web/workshop/readout-check.js',
  'web/workshop/battery-check.js',
  'web/workshop/snapshots.js',
  'web/workshop/preferences.js',
  'web/workshop/diagnostic-scan.js',
  'web/workshop/offline.js',
  'web/workshop/print-report.js',
  'web/workshop/workspace.css',
  'web/workshop/locale.js',
  'web/workshop/workspace.js',
  'web/workshop/trace-analysis.js',
  'web/workshop/trace-view.js',
  'web/workshop/report-view.js',
  'web/workshop/write-review.js',
  'web/workshop/ui.js',
];
const urls = new Set(files.map((file) => new URL(file, scope).href));
const home = new URL('index.html', scope).href;

self.addEventListener('install', (event) => {
  const requests = Array.from(urls, (url) => new Request(url, {
    cache: 'reload', credentials: 'omit', redirect: 'error',
  }));
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith(prefix) && key !== cacheName)
    .map((key) => caches.delete(key)))));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = request.url === scope ? home : request.url;
  if (request.method !== 'GET' || !urls.has(url) || request.headers.has('Range')) return;
  event.respondWith(caches.match(url, { cacheName }).then((response) => response || fetch(request)));
});

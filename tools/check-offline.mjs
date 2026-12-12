// Exercise the real service worker against a fake, nested site and in-memory caches.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const load = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const index = load('index.html');
const release = index.match(/data-version="([^"]+)"/)[1];
const scope = 'https://workshop.invalid/nested/';
const cacheName = 'bes3-shell:' + scope + ':' + release;
const old = 'bes3-shell:' + scope + ':old';
const events = {};
const removed = [];
let installed;
const self = { registration: { scope }, addEventListener(type, handler) { events[type] = handler; } };
const caches = {
  async open(name) {
    assert.equal(name, cacheName, 'Update the offline shell version alongside index.html');
    return { async addAll(requests) { installed = Array.from(requests); } };
  },
  async keys() { return [cacheName, old, 'other', 'bes3-shell:https://workshop.invalid/:old']; },
  async delete(name) { removed.push(name); },
  async match(url, options) {
    assert.equal(options.cacheName, cacheName);
    return installed.some((request) => request.url === url) ? url : null;
  },
};
vm.runInNewContext(load('sw.js'), { self, caches, URL, Request });
for (const name of ['install', 'activate']) {
  let task;
  events[name]({ waitUntil(work) { task = work; } });
  await task;
}
assert.deepEqual(removed, [old]);
const assets = Array.from(index.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g), (match) => match[1]);
assert.deepEqual(installed.map((request) => request.url).sort(), ['index.html', ...assets].map((path) => scope + path).sort());
assert.ok(installed.every((request) => request.credentials === 'omit' && request.redirect === 'error'));

function intercept(path, options) {
  let response;
  const request = new Request(new URL(path, scope), options);
  events.fetch({ request, respondWith(promise) { response = promise; } });
  return response;
}
assert.equal(await intercept('./'), scope + 'index.html');
assert.equal(await intercept('web/workshop/demo.js'), scope + 'web/workshop/demo.js');
for (const path of ['private.json', 'session.log', 'dev.html', 'index.html?extra', 'https://another.invalid/index.html']) {
  assert.equal(intercept(path), undefined);
}
assert.equal(intercept('index.html', { method: 'POST' }), undefined);
assert.equal(intercept('index.html', { headers: { Range: 'bytes=0-5' } }), undefined);

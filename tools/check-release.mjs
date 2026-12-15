// Offline checks for both private and filtered public copies.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checksPassed, releaseNotes, releaseReady, runtimeFiles } from './release.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const html = read('index.html');
const tag = 'v' + html.match(/data-version="([^"]+)"/)[1];
const notes = releaseNotes(tag, read('docs/CHANGELOG.md'));
assert.ok(notes.includes('bes3-workshop-' + tag + '.zip'));
assert.equal(releaseNotes('v1.2.3', '## 1.2.3 — today\r\n- New\r\n## 1.2.2\r\n- Old').includes('- Old'), false);
assert.throws(() => releaseNotes('v1.2.2', '## 1.2.3\n- New'));
assert.throws(() => releaseNotes('v1.2.3', '## 1.2.3\n\n## 1.2.2\n- Old'));
const paths = runtimeFiles(html);
for (const name of ['index.html', 'sw.js', 'LICENSE', 'LICENSE-DATA', 'THIRD_PARTY_NOTICES.md',
  'docs/sources.md', 'web/workshop/ui.js', 'web/vendor/jspdf.umd.min.js']) assert.ok(paths.includes(name), name);
for (const bad of ['../test.js', 'tools/test.js', 'web/dev/test.js', 'web/workshop/part-images-pdf.js']) {
  assert.throws(() => runtimeFiles(html + '<script src="' + bad + '"></script>'));
}
const run = { id: 1, head_sha: 'abc', head_branch: 'main', event: 'push', status: 'completed', conclusion: 'success' };
assert.ok(checksPassed([run], 'abc'));
assert.equal(checksPassed([run], 'def'), false);
assert.equal(checksPassed([{ ...run, event: 'pull_request' }], 'abc'), false);
assert.equal(checksPassed([run, { ...run, id: 2, status: 'queued' }], 'abc'), false);
assert.throws(() => checksPassed([{ ...run, conclusion: 'failure' }], 'abc'));
const release = { tag_name: tag, assets: [{ name: 'bes3-workshop-' + tag + '.zip', state: 'uploaded', size: 100 }] };
assert.ok(releaseReady(release, tag));
for (const change of [{ draft: true }, { prerelease: true }, { assets: [] }, { tag_name: 'other' }]) {
  assert.throws(() => releaseReady({ ...release, ...change }, tag));
}

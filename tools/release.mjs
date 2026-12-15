// Public release helpers. No credentials, uploads or tag creation here.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const api = 'https://api.github.com/repos/pogo787/bes3-workshop';
const validTag = /^v\d+\.\d+\.\d+$/;

export function releaseNotes(tag, changelog) {
  const [, first] = changelog.replaceAll('\r\n', '\n').split(/^## /m);
  const [heading, ...lines] = (first || '').split('\n');
  const changes = lines.join('\n').trim();
  if (!validTag.test(tag) || 'v' + heading.split(' ')[0] !== tag || !changes) {
    throw Error('Expected a nonempty first changelog entry for ' + tag);
  }
  return [
    'Download **bes3-workshop-' + tag + '.zip** below. Extract the whole folder and open ' +
      '`index.html` in Chrome or Edge. Choose **Explore demo** to try it without a bike.',
    '## Changes', changes,
    'All writes are experimental. BES3 Workshop is independent of Robert Bosch GmbH.',
  ].join('\n\n') + '\n';
}

export function runtimeFiles(html) {
  const paths = ['index.html', 'sw.js', 'LICENSE', 'LICENSE-DATA', 'THIRD_PARTY_NOTICES.md', 'docs/sources.md'];
  for (const [, file] of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)) {
    if (!/^(?:favicon\.svg|(?:src|web)(?:\/[\w-]+)*\/[\w.-]+\.(?:js|css))$/.test(file)
        || file.includes('..') || file.startsWith('web/dev/') || file.endsWith('/part-images-pdf.js')) {
      throw Error('Unexpected runtime asset: ' + file);
    }
    paths.push(file);
  }
  if (!paths.includes('web/workshop/local-assets.js')) throw Error('Missing public asset marker');
  return [...new Set(paths)];
}

// Use the checked index, including during the offline rehearsal with no HEAD.
function packageApp(tag, output) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
  const tree = git('write-tree').trim();
  const read = file => git('show', tree + ':' + file);
  const html = read('index.html');
  const notes = releaseNotes(tag, read('docs/CHANGELOG.md'));
  if (!html.includes('data-version="' + tag.slice(1) + '"') ||
      !read('web/workshop/local-assets.js').includes('window.Bes3LocalPartPhotos = false;')) {
    throw Error('Release requires the matching filtered public tree');
  }
  const name = 'bes3-workshop-' + tag;
  const paths = runtimeFiles(html);
  git('archive', '--format=zip', '--prefix=' + name + '/',
    '--output=' + join(output, name + '.zip'), tree, '--', ...paths);
  writeFileSync(join(output, 'release-notes.md'), notes);
  console.log('Prepared ' + name + '.zip with ' + paths.length + ' files');
}

export function checksPassed(runs, sha) {
  const run = runs.filter(r => r.head_sha === sha && r.head_branch === 'main' && r.event === 'push')
    .sort((a, b) => b.id - a.id)[0];
  if (!run || run.status !== 'completed') return false;
  if (run.conclusion !== 'success') throw Error('Main checks did not pass: ' + run.html_url);
  return true;
}

export function releaseReady(release, tag) {
  if (release.tag_name !== tag || release.draft || release.prerelease ||
      !release.assets.some(a => a.name === 'bes3-workshop-' + tag + '.zip' &&
        a.state === 'uploaded' && a.size > 0)) throw Error('Existing release is incomplete or unexpected');
  return true;
}

async function waitFor(kind, value) {
  const ci = kind === 'wait-ci';
  if (!(ci ? /^[a-f0-9]{40}$/ : validTag).test(value)) throw Error('Invalid release target');
  const endpoint = ci
    ? '/actions/workflows/check.yml/runs?event=push&branch=main&head_sha=' + value
    : '/releases/tags/' + value;
  console.log('Waiting for ' + (ci ? 'main checks on ' : 'published ZIP for ') + value);
  // Anonymous REST calls share an hourly quota. Bound both polling phases.
  for (let attempt = 0; attempt < 20; attempt++) {
    if (attempt) await sleep(30000);
    const response = await fetch(api + endpoint, { signal: AbortSignal.timeout(15000) });
    if (response.status === 404 && !ci) continue;
    if (!response.ok) throw Error('GitHub API HTTP ' + response.status + '. Check Actions before retrying.');
    const data = await response.json();
    if (ci ? checksPassed(data.workflow_runs, value) : releaseReady(data, value)) {
      console.log(ci ? 'Main checks passed.' : data.html_url);
      return;
    }
  }
  throw Error('Timed out. Check GitHub Actions and retry the same command. Existing tags are never moved.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , command, value, output] = process.argv;
  if (command === 'package' && output) packageApp(value, output);
  else if (command === 'wait-ci' || command === 'wait-release') await waitFor(command, value);
  else throw Error('Expected package <tag> <output-directory>, wait-ci <sha> or wait-release <tag>');
}

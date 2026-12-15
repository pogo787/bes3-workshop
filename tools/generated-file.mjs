// Shared by the deterministic registry and documentation generators.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';

export function generatedFile(file, content) {
  const command = 'node tools/' + basename(process.argv[1]);
  const args = process.argv.slice(2);
  if (args.length === 0) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content, 'utf8');
    console.log('Generated ' + basename(file));
    return;
  }
  if (args.length !== 1 || args[0] !== '--check') throw Error('Usage: ' + command + ' [--check]');
  if (readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== content) {
    throw Error('Stale ' + basename(file) + '. Regenerate with ' + command);
  }
}

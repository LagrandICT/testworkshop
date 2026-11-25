import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistry } from './flags';

const registry = loadRegistry();
const starts = registry.filter((b) => b.set === 'start').map((b) => b.id);
const vitestDir = dirname(fileURLToPath(import.meta.resolve('vitest/package.json')));
const vitestBin = join(vitestDir, 'vitest.mjs');

function run(label: string, bugs: string, skip: string[]): boolean {
  const args = [vitestBin, 'run'];
  if (skip.length) args.push('-t', String.raw`^(?!.*@(${skip.join('|')})\b)`);
  console.log(`\n== ${label} (BUGS=${bugs}) ==`);
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', shell: false, env: { ...process.env, BUGS: bugs } });
  if (r.error) throw r.error;
  return r.status === 0;
}

const failed: string[] = [];
if (!run('all off', 'none', [])) failed.push('none');
for (const b of registry) if (!run(`bug ${b.id}`, b.id, [b.id])) failed.push(b.id);
if (!run('start profile', 'start', starts)) failed.push('start');

if (failed.length) {
  console.error(`\nMatrix failed for: ${failed.join(', ')}`);
  process.exit(1);
}
console.log('\nMatrix green');

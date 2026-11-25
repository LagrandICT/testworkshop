import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistry } from './flags';

const uiBugs = ['S1', 'S2', 'M4', 'B5', 'B6'];
const starts = loadRegistry().filter((b) => b.set === 'start').map((b) => b.id);
const playwrightBin = join(dirname(fileURLToPath(import.meta.resolve('@playwright/test/package.json'))), 'cli.js');

function run(label: string, bugs: string, skip: string[], bugSpec?: string): boolean {
  const args = [playwrightBin, 'test'];
  if (skip.length) args.push('--grep-invert', `@(${skip.join('|')})`);
  const env: NodeJS.ProcessEnv = { ...process.env, BUGS: bugs };
  delete env.E2E_BUG_SPEC;
  if (bugSpec) env.E2E_BUG_SPEC = bugSpec;
  console.log(`\n== ${label} (BUGS=${bugs}) ==`);
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', shell: false, env });
  if (r.error) throw r.error;
  return r.status === 0;
}

const failed: string[] = [];
for (const id of uiBugs) {
  const hasSpec = existsSync(join('e2e', 'bugs', `${id}.spec.ts`));
  if (!run(`bug ${id}`, id, [id], hasSpec ? id : undefined)) failed.push(id);
}
const startSpecs = starts.filter((id) => existsSync(join('e2e', 'bugs', `${id}.spec.ts`)));
console.log(`
Start bug specs included: ${startSpecs.join(', ') || 'none'}`);
if (!run('start profile', 'start', starts, startSpecs.length ? `(${startSpecs.join('|')})` : undefined)) failed.push('start');

if (failed.length) {
  console.error(`\nE2E matrix failed for: ${failed.join(', ')}`);
  process.exit(1);
}
console.log('\nE2E matrix green');

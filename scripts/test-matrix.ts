import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistry } from './flags';
import { startIdsWithoutProof, unitProof } from './start-proof';

const registry = loadRegistry();
const starts = registry.filter((b) => b.set === 'start').map((b) => b.id);
const vitestDir = dirname(fileURLToPath(import.meta.resolve('vitest/package.json')));
const vitestBin = join(vitestDir, 'vitest.mjs');

function run(label: string, bugs: string, skip: string[], report?: string): boolean {
  const args = [vitestBin, 'run'];
  if (report) args.push('--reporter=default', '--reporter=json', `--outputFile.json=${report}`);
  if (skip.length) args.push('-t', String.raw`^(?!.*@(${skip.join('|')})\b)`);
  console.log(`\n== ${label} (BUGS=${bugs}) ==`);
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', shell: false, env: { ...process.env, BUGS: bugs } });
  if (r.error) throw r.error;
  return r.status === 0;
}

const failed: string[] = [];
for (const id of startIdsWithoutProof(starts)) {
  console.error(`Start bug ${id} has neither test/bugs/${id}.test.ts nor e2e/bugs/${id}.spec.ts`);
  failed.push(`start:${id}`);
}
if (!run('all off', 'none', [])) failed.push('none');
for (const b of registry) if (!run(`bug ${b.id}`, b.id, [b.id])) failed.push(b.id);
const report = join(mkdtempSync(join(tmpdir(), 'matrix-')), 'start.json');
if (!run('start profile', 'start', starts, report)) failed.push('start');
else {
  const files = (JSON.parse(readFileSync(report, 'utf8')) as { testResults: { name: string; assertionResults: { status: string }[] }[] }).testResults;
  let ran = 0;
  for (const id of starts) {
    if (!existsSync(unitProof(id))) continue;
    const results = files.filter((f) => f.name.replaceAll('\\', '/').endsWith(`test/bugs/${id}.test.ts`)).flatMap((f) => f.assertionResults);
    const passed = results.filter((r) => r.status === 'passed').length;
    console.log(`Start bug ${id}: ${passed} of ${results.length} bug tests passed`);
    if (passed === 0 || passed !== results.length) failed.push(`start:${id}`);
    ran += passed;
  }
  console.log(`Start bug tests that ran: ${ran}`);
}

if (failed.length) {
  console.error(`\nMatrix failed for: ${failed.join(', ')}`);
  process.exit(1);
}
console.log('\nMatrix green');

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILD_PROFILES, loadRegistry, resolveActive } from './flags';
import { BUILDS_DIR, FIXED_IN_BUILD2, profileProofProblems, uiBugs, unitProof } from './start-proof';

const registry = loadRegistry();
const vitestDir = dirname(fileURLToPath(import.meta.resolve('vitest/package.json')));
const vitestBin = join(vitestDir, 'vitest.mjs');
mkdirSync(BUILDS_DIR, { recursive: true });
const reportDir = mkdtempSync(join(BUILDS_DIR, 'matrix-'));

function run(label: string, bugs: string, skip: string[], report?: string): boolean {
  const args = [vitestBin, 'run'];
  if (report) args.push('--reporter=default', '--reporter=json', `--outputFile.json=${report}`);
  if (skip.length) args.push('-t', String.raw`^(?!.*@(${skip.join('|')})\b)`);
  console.log(`\n== ${label} (BUGS=${bugs}) ==`);
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', shell: false, env: { ...process.env, BUGS: bugs } });
  if (r.error) throw r.error;
  return r.status === 0;
}

// Mirror tests that skipIf the bug is on; they are the only skips a proof file may have in a profile.
const MIRRORS: Record<string, string[]> = { P1: ['lists every product exactly once across the pages of Alle'], R1: ['adds Trui Heide XL'], B1: ['refuses WELKOM10 on a state with the code used'] };

type Assertion = { fullName?: string; title?: string; status: string };
const failed: string[] = [];

try {
  const profiles = Object.keys(BUILD_PROFILES) as (keyof typeof BUILD_PROFILES)[];
  for (const name of profiles) {
    for (const p of profileProofProblems(resolveActive(name, registry))) {
      console.error(p.message);
      failed.push(`${name}:${p.id}`);
    }
  }
  if (!run('all off', 'none', [])) failed.push('none');
  for (const b of registry) if (!run(`bug ${b.id}`, b.id, [b.id])) failed.push(b.id);
  for (const name of profiles) {
    const ids = resolveActive(name, registry);
    const report = join(reportDir, `${name}.json`);
    if (!run(`${name} profile`, name, ids, report)) {
      failed.push(name);
      continue;
    }
    const files = (JSON.parse(readFileSync(report, 'utf8')) as { testResults: { name: string; assertionResults: Assertion[] }[] }).testResults;
    let ran = 0;
    for (const id of ids) {
      if (!existsSync(unitProof(id))) continue;
      const results = files.filter((f) => f.name.replaceAll('\\', '/').endsWith(`test/bugs/${id}.test.ts`)).flatMap((f) => f.assertionResults).filter((r) => !(r.status === 'skipped' && (MIRRORS[id] ?? []).some((t) => (r.fullName ?? r.title ?? '').includes(t))));
      const passed = results.filter((r) => r.status === 'passed').length;
      console.log(`Profile ${name} bug ${id}: ${passed} of ${results.length} bug tests passed`);
      if (passed === 0 || passed !== results.length) failed.push(`${name}:${id}`);
      ran += passed;
    }
    console.log(`Profile ${name} bug tests that ran: ${ran}`);
    if (name === 'build2') {
      const all = files.flatMap((f) => f.assertionResults);
      for (const id of FIXED_IN_BUILD2.filter((x) => !uiBugs.includes(x))) {
        const tagged = all.filter((r) => new RegExp(`@${id}\\b`).test(r.fullName ?? r.title ?? ''));
        const passed = tagged.filter((r) => r.status === 'passed').length;
        console.log(`Profile ${name} fixed bug ${id}: ${passed} of ${tagged.length} tagged tests passed`);
        if (passed === 0 || passed !== tagged.length) failed.push(`${name}:fixed-${id}`);
      }
    }
  }
} finally {
  rmSync(reportDir, { recursive: true, force: true });
}

if (failed.length) {
  console.error(`\nMatrix failed for: ${failed.join(', ')}`);
  process.exit(1);
}
console.log('\nMatrix green');

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILD_PROFILES, loadRegistry, resolveActive } from './flags';
import { BUILDS_DIR, FIXED_IN_BUILD2, e2eProof, profileProofProblems, uiBugs } from './start-proof';

const registry = loadRegistry();
const playwrightBin = join(dirname(fileURLToPath(import.meta.resolve('@playwright/test/package.json'))), 'cli.js');
mkdirSync(BUILDS_DIR, { recursive: true });
const reportDir = mkdtempSync(join(BUILDS_DIR, 'matrix-'));
const basePort = 4180;

type Suite = { file?: string; suites?: Suite[]; specs?: { file: string; title: string; tests: { status: string }[] }[] };
type Result = { file: string; title: string; status: string };
type Report = { suites?: Suite[]; errors?: { message?: string }[]; stats?: { expected: number; unexpected: number; flaky: number } };
const specTests = (suite: Suite): Result[] => [
  ...(suite.specs ?? []).flatMap((s) => s.tests.map((t) => ({ file: s.file, title: s.title, status: t.status }))),
  ...(suite.suites ?? []).flatMap(specTests),
];

type Profile = { label: string; bugs: string; grep?: string; skip?: string[]; bugSpec?: string };
const durations: string[] = [];
let index = 0;

function run(p: Profile): { ok: boolean; tests: Result[] } {
  const slug = p.label.replaceAll(' ', '-');
  const report = join(reportDir, `${slug}.json`);
  const args = [playwrightBin, 'test', '--reporter=list,json'];
  if (p.grep) args.push('--grep', p.grep);
  if (p.skip?.length) args.push('--grep-invert', `@(${p.skip.join('|')})`);
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    BUGS: p.bugs,
    PLAYWRIGHT_JSON_OUTPUT_NAME: report,
    E2E_PORT: String(basePort + index++),
    E2E_OUT_DIR: `${BUILDS_DIR}/e2e-${slug}`,
  };
  delete env.E2E_BUG_SPEC;
  if (p.bugSpec) env.E2E_BUG_SPEC = p.bugSpec;
  console.log(`\n== ${p.label} (BUGS=${p.bugs}) ==`);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', shell: false, env });
  rmSync(env.E2E_OUT_DIR as string, { recursive: true, force: true });
  rmSync(`${BUILDS_DIR}/build-e2e-${slug}.json`, { force: true });
  if (r.error) throw r.error;
  durations.push(`${p.label}: ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const parsed: Report = existsSync(report) ? (JSON.parse(readFileSync(report, 'utf8')) as Report) : {};
  const tests = (parsed.suites ?? []).flatMap(specTests);
  if (parsed.errors?.some((e) => /timed out waiting/i.test(e.message ?? ''))) console.error(`Profile ${p.label} timed out`);
  const ran = tests.filter((t) => t.status === 'expected' || t.status === 'unexpected' || t.status === 'flaky').length;
  console.log(`Profile ${p.label}: ${ran} tests ran`);
  return { ok: r.status === 0 && ran > 0, tests };
}

const failed: string[] = [];
const ownPassed = (tests: Result[], id: string): { passed: number; total: number } => {
  const own = tests.filter((t) => t.file.replaceAll('\\', '/').endsWith(`bugs/${id}.spec.ts`));
  return { passed: own.filter((t) => t.status === 'expected').length, total: own.length };
};

const profiles = Object.keys(BUILD_PROFILES) as (keyof typeof BUILD_PROFILES)[];
try {
  for (const name of profiles) {
    for (const p of profileProofProblems(resolveActive(name, registry))) {
      console.error(p.message);
      failed.push(`${name}:${p.id}`);
    }
  }

  if (!run({ label: 'none', bugs: 'none' }).ok) failed.push('none');

  for (const id of uiBugs) {
    const hasSpec = existsSync(e2eProof(id));
    const r = run({ label: `bug ${id}`, bugs: id, grep: hasSpec ? `@smoke|bugs.${id}.spec` : '@smoke', skip: [id], bugSpec: hasSpec ? id : undefined });
    let ok = r.ok;
    if (ok && hasSpec) {
      const { passed, total } = ownPassed(r.tests, id);
      console.log(`Bug spec ${id}: ${passed} of ${total} passed`);
      ok = passed > 0 && passed === total;
    }
    if (!ok) failed.push(id);
  }

  for (const name of profiles) {
    const ids = resolveActive(name, registry);
    const specs = ids.filter((id) => existsSync(e2eProof(id)));
    const result = run({ label: `${name} profile`, bugs: name, skip: ids, bugSpec: specs.length ? `(${specs.join('|')})` : undefined });
    if (!result.ok) {
      failed.push(name);
      continue;
    }
    for (const id of specs) {
      const { passed, total } = ownPassed(result.tests, id);
      console.log(`Profile ${name} bug spec ${id}: ${passed} of ${total} passed`);
      if (passed === 0 || passed !== total) failed.push(`${name}:${id}`);
    }
    if (name === 'build2') {
      for (const id of FIXED_IN_BUILD2) {
        const tagged = result.tests.filter((t) => new RegExp(`@${id}\\b`).test(t.title));
        const passed = tagged.filter((t) => t.status === 'expected').length;
        console.log(`Profile ${name} fixed bug ${id}: ${passed} of ${tagged.length} tagged tests passed`);
        if (passed === 0 || passed !== tagged.length) failed.push(`${name}:fixed-${id}`);
      }
    }
  }
} finally {
  rmSync(reportDir, { recursive: true, force: true });
}

console.log(`\nDurations: ${durations.join(', ')}`);
if (failed.length) {
  console.error(`\nE2E matrix failed for: ${failed.join(', ')}`);
  process.exit(1);
}
console.log('\nE2E matrix green');

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistry } from './flags';
import { e2eProof, startProofProblems, uiBugs } from './start-proof';

const starts = loadRegistry().filter((b) => b.set === 'start').map((b) => b.id);
const playwrightBin = join(dirname(fileURLToPath(import.meta.resolve('@playwright/test/package.json'))), 'cli.js');
const reportDir = mkdtempSync(join(tmpdir(), 'matrix-'));
const basePort = 4180;

type Suite = { file?: string; suites?: Suite[]; specs?: { file: string; tests: { status: string }[] }[] };
type Report = { suites?: Suite[]; errors?: { message?: string }[]; stats?: { expected: number; unexpected: number; flaky: number } };
const specTests = (suite: Suite): { file: string; status: string }[] => [
  ...(suite.specs ?? []).flatMap((s) => s.tests.map((t) => ({ file: s.file, status: t.status }))),
  ...(suite.suites ?? []).flatMap(specTests),
];

type Profile = { label: string; bugs: string; grep?: string; skip?: string[]; bugSpec?: string };
const durations: string[] = [];
let index = 0;

function run(p: Profile): { ok: boolean; tests: { file: string; status: string }[] } {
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
    E2E_OUT_DIR: `dist-e2e-${slug}`,
  };
  delete env.E2E_BUG_SPEC;
  if (p.bugSpec) env.E2E_BUG_SPEC = p.bugSpec;
  console.log(`\n== ${p.label} (BUGS=${p.bugs}) ==`);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', shell: false, env });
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
const ownPassed = (tests: { file: string; status: string }[], id: string): { passed: number; total: number } => {
  const own = tests.filter((t) => t.file.replaceAll('\\', '/').endsWith(`bugs/${id}.spec.ts`) && t.status !== 'skipped');
  return { passed: own.filter((t) => t.status === 'expected').length, total: own.length };
};

for (const p of startProofProblems(starts)) {
  console.error(p.message);
  failed.push(`start:${p.id}`);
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

const startSpecs = starts.filter((id) => existsSync(e2eProof(id)));
const start = run({ label: 'start profile', bugs: 'start', skip: starts, bugSpec: startSpecs.length ? `(${startSpecs.join('|')})` : undefined });
if (!start.ok) failed.push('start');
else {
  for (const id of startSpecs) {
    const { passed, total } = ownPassed(start.tests, id);
    console.log(`Start bug spec ${id}: ${passed} of ${total} passed`);
    if (passed === 0 || passed !== total) failed.push(`start:${id}`);
  }
}

console.log(`\nDurations: ${durations.join(', ')}`);
if (failed.length) {
  console.error(`\nE2E matrix failed for: ${failed.join(', ')}`);
  process.exit(1);
}
console.log('\nE2E matrix green');

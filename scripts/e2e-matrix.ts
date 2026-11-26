import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistry } from './flags';
import { e2eProof, startIdsWithoutProof } from './start-proof';

const uiBugs = ['S1', 'S2', 'M4', 'B5', 'B6'];
const starts = loadRegistry().filter((b) => b.set === 'start').map((b) => b.id);
const playwrightBin = join(dirname(fileURLToPath(import.meta.resolve('@playwright/test/package.json'))), 'cli.js');

function run(label: string, bugs: string, skip: string[], bugSpec?: string, report?: string): boolean {
  const args = [playwrightBin, 'test'];
  if (skip.length) args.push('--grep-invert', `@(${skip.join('|')})`);
  if (report) args.push('--reporter=list,json');
  const env: NodeJS.ProcessEnv = { ...process.env, BUGS: bugs };
  if (report) env.PLAYWRIGHT_JSON_OUTPUT_NAME = report;
  delete env.E2E_BUG_SPEC;
  if (bugSpec) env.E2E_BUG_SPEC = bugSpec;
  console.log(`\n== ${label} (BUGS=${bugs}) ==`);
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', shell: false, env });
  if (r.error) throw r.error;
  return r.status === 0;
}

const failed: string[] = [];
for (const id of uiBugs) {
  const hasSpec = existsSync(e2eProof(id));
  if (!run(`bug ${id}`, id, [id], hasSpec ? id : undefined)) failed.push(id);
}
for (const id of startIdsWithoutProof(starts)) {
  console.error(`Start bug ${id} has neither test/bugs/${id}.test.ts nor e2e/bugs/${id}.spec.ts`);
  failed.push(`start:${id}`);
}
type Suite = { file?: string; suites?: Suite[]; specs?: { file: string; tests: { status: string }[] }[] };
const specTests = (suite: Suite): { file: string; status: string }[] => [
  ...(suite.specs ?? []).flatMap((s) => s.tests.map((t) => ({ file: s.file, status: t.status }))),
  ...(suite.suites ?? []).flatMap(specTests),
];
const startSpecs = starts.filter((id) => existsSync(e2eProof(id)));
const report = join(mkdtempSync(join(tmpdir(), 'matrix-')), 'start.json');
const startOk = run('start profile', 'start', starts, startSpecs.length ? `(${startSpecs.join('|')})` : undefined, report);
if (!startOk) failed.push('start');
else {
  const tests = (JSON.parse(readFileSync(report, 'utf8')) as Suite).suites?.flatMap(specTests) ?? [];
  for (const id of startSpecs) {
    const own = tests.filter((t) => t.file.replaceAll('\\', '/').endsWith(`bugs/${id}.spec.ts`));
    const passed = own.filter((t) => t.status === 'expected').length;
    console.log(`Start bug spec ${id}: ${passed} of ${own.length} passed`);
    if (passed === 0 || passed !== own.length) failed.push(`start:${id}`);
  }
}

if (failed.length) {
  console.error(`\nE2E matrix failed for: ${failed.join(', ')}`);
  process.exit(1);
}
console.log('\nE2E matrix green');

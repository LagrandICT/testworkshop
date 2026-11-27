import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadRegistry } from './flags.ts';
import type { BugId } from './flags.ts';

// Bugs that have code behind them; each bug task appends its ids.
export const IMPLEMENTED: BugId[] = ['M3', 'D1', 'D2', 'M1', 'M2', 'D3', 'S1', 'S2', 'M4', 'B1', 'B2', 'B3', 'B4', 'B8', 'B5', 'B6', 'B7', 'R1'];

const BUILD_ID = 'verify';
const KEY_HEADINGS = ['Antwoordsleutel', 'Voorbeeldmandjes', 'Bekende artefacten'];
const MIN_TEXT = 20;

// Constant-condition remnants as the oxc minifier leaves them (a folded flag becomes a bare boolean literal).
const REMNANTS: RegExp[] = [
  /if\s*\(\s*(?:!0|!1|true|false)\s*\)/,
  /(?<![\w$.])(?:!0|!1|true|false)\s*(?:&&|\|\||\?)/,
  /(?:&&|\|\|)\s*(?:!0|!1|true|false)(?![\w$.])/,
];

export function findRemnants(code: string): string[] {
  return REMNANTS.flatMap((re) => {
    const m = re.exec(code);
    return m ? [code.slice(Math.max(0, m.index - 20), m.index + m[0].length + 20)] : [];
  });
}

type Files = Map<string, string>;

const viteBin = join(dirname(fileURLToPath(import.meta.resolve('vite/package.json'))), 'bin', 'vite.js');

function build(label: string, bugs: string, hooks = ''): { dir: string; files: Files } {
  const dir = `dist-verify-${label}`;
  rmSync(dir, { recursive: true, force: true });
  const env = { ...process.env, BUGS: bugs, BUILD_ID, OUT_DIR: dir, E2E_HOOKS: hooks };
  const r = spawnSync(process.execPath, [viteBin, 'build'], { env, shell: false, encoding: 'utf8' });
  if (r.error || r.status !== 0) throw new Error(`Build ${label} failed:\n${r.stdout}\n${r.stderr}`);
  const files: Files = new Map();
  const walk = (sub: string): void => {
    for (const e of readdirSync(join(dir, sub), { withFileTypes: true })) {
      const rel = sub ? `${sub}/${e.name}` : e.name;
      if (e.isDirectory()) walk(rel);
      else files.set(rel, readFileSync(join(dir, rel), 'latin1'));
    }
  };
  walk('');
  return { dir, files };
}

const same = (a: Files, b: Files): boolean =>
  a.size === b.size && [...a].every(([name, text]) => b.get(name) === text);

const isAppChunk = (name: string): boolean => name.endsWith('.js') && !/(^|\/)vendor-/.test(name);

function registryTexts(): { source: string; text: string }[] {
  const texts = KEY_HEADINGS.map((text) => ({ source: 'sleutel-kop', text }));
  for (const b of loadRegistry()) {
    texts.push({ source: `${b.id} title`, text: b.title }, { source: `${b.id} expected`, text: b.expected }, { source: `${b.id} actual`, text: b.actual });
    b.repro.forEach((line, i) => texts.push({ source: `${b.id} repro ${i + 1}`, text: line }));
  }
  return texts.filter((t) => KEY_HEADINGS.includes(t.text) || (t.text ?? '').length >= MIN_TEXT);
}

// Strings only the e2e failure hook contains.
const HOOK_TRACES = ['__failNext', 'Injected failure'];
export const hookTraces = (text: string): string[] => HOOK_TRACES.filter((t) => text.includes(t));

const failures: string[] = [];
function report(check: string, bug: string, file: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  (${check})  bug ${bug.padEnd(5)} ${file}${detail ? `  ${detail}` : ''}`);
  if (!ok) failures.push(`(${check}) ${bug} ${file}`);
}

function main(): void {
  const none = build('none', 'none');
  const again = build('none-again', 'none');
  report('a', 'none', 'two builds of the same profile', same(none.files, again.files), 'two builds must be byte-identical');
  const builds: { label: string; bugs: string; dir: string; files: Files }[] = [{ label: 'none', bugs: 'none', ...none }];
  builds.push({ label: 'start', bugs: 'start', ...build('start', 'start') });
  for (const id of IMPLEMENTED) {
    const b = build(id, id);
    builds.push({ label: id, bugs: id, ...b });
    const differs = !same(none.files, b.files);
    report('a', id, b.dir, differs, differs ? 'bundle differs from the none bundle' : 'bundle is byte-identical to the none bundle');
  }
  for (const b of builds.filter((x) => x.label === 'none' || x.label === 'start')) {
    for (const [name, text] of b.files) {
      if (!isAppChunk(name)) continue;
      const hits = findRemnants(text);
      report('b', b.label, `${b.dir}/${name}`, hits.length === 0, hits.length ? `remnant: ${hits[0].replace(/\s+/g, ' ')}` : '');
    }
  }
  const texts = registryTexts();
  for (const b of builds) {
    let clean = true;
    for (const [name, text] of b.files) {
      const found = [
        ...(text.includes('__BUG_') ? ['__BUG_'] : []),
        ...texts.filter((t) => text.includes(Buffer.from(t.text, 'utf8').toString('latin1'))).map((t) => `${t.source}: ${t.text}`),
      ];
      for (const f of found) {
        clean = false;
        report('c', b.label, `${b.dir}/${name}`, false, f);
      }
    }
    if (clean) report('c', b.label, b.dir, true);
  }
  for (const b of builds.filter((x) => x.label === 'none' || x.label === 'start')) {
    const found = [...b.files].flatMap(([name, text]) => hookTraces(text).map((t) => `${name}: ${t}`));
    report('d', b.label, b.dir, found.length === 0, found[0] ?? '');
  }
  const hooked = build('hooks', 'none', '1');
  const present = [...hooked.files.values()].some((text) => hookTraces(text).length === HOOK_TRACES.length);
  report('d', 'hooks', hooked.dir, present, 'a build with E2E_HOOKS=1 must show the hook traces');
  if (failures.length) {
    console.error(`\nverify-dist failed: ${failures.length} problem(s)`);
    process.exit(1);
  }
  console.log('\nverify-dist green');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

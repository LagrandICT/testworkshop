import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadRegistry, resolveActive } from './flags.ts';
import type { BugId } from './flags.ts';
import { BUILDS_DIR, FIXED_IN_BUILD2 } from './start-proof.ts';

// Bugs that have code behind them; each bug task appends its ids.
export const IMPLEMENTED: BugId[] = ['M3', 'D1', 'D2', 'M1', 'M2', 'D3', 'S1', 'S2', 'M4', 'B1', 'B2', 'B3', 'B4', 'B8', 'B5', 'B6', 'B7', 'R1', 'P1', 'P2', 'P3', 'P4'];

const BUILD_ID = 'verify';
const BUILD2_BUGS: BugId[] = ['S2', 'M2', 'M3', 'D1', 'D2', 'R1', 'B1', 'B2', 'B8', 'P2'];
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

const created: string[] = [];

function cleanup(): void {
  for (const dir of created) {
    rmSync(dir, { recursive: true, force: true });
    rmSync(`${BUILDS_DIR}/build-${dir.slice(BUILDS_DIR.length + 1)}.json`, { force: true });
  }
}

function build(label: string, bugs: string, hooks = ''): { dir: string; files: Files } {
  const dir = `${BUILDS_DIR}/verify-${label}`;
  mkdirSync(BUILDS_DIR, { recursive: true });
  rmSync(dir, { recursive: true, force: true });
  created.push(dir);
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

export const hasEggWord = (text: string): boolean => /luchtballon/i.test(text);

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
  const build2 = build('build2', 'build2');
  builds.push({ label: 'build2', bugs: 'build2', ...build2 });
  for (const id of IMPLEMENTED) {
    const b = build(id, id);
    builds.push({ label: id, bugs: id, ...b });
    const differs = !same(none.files, b.files);
    report('a', id, b.dir, differs, differs ? 'bundle differs from the none bundle' : 'bundle is byte-identical to the none bundle');
  }
  const listed = resolveActive('build2', loadRegistry());
  report('e', 'build2', 'bugs/active-build2.yaml', [...listed].sort().join() === [...BUILD2_BUGS].sort().join(), `lists ${listed.join(' ')}`);
  const explicit = build('build2-explicit', BUILD2_BUGS.join(','));
  report('e', 'build2', explicit.dir, same(build2.files, explicit.files), 'the build2 bundle must equal a build of exactly the ten build 2 bugs');
  report('e', 'build2', build2.dir, !same(none.files, build2.files) && !same(builds.find((x) => x.label === 'start')!.files, build2.files), 'must differ from the none and start bundles');
  for (const id of FIXED_IN_BUILD2) {
    const plus = build(`build2-plus-${id}`, [...BUILD2_BUGS, id].join(','));
    const differs = !same(plus.files, build2.files);
    report('e', id, build2.dir, differs, differs ? 'build2 lacks the code of this fixed bug' : 'build2 is byte-identical to a build that adds this bug');
  }
  for (const b of builds.filter((x) => ['none', 'start', 'build2'].includes(x.label))) {
    for (const [name, text] of b.files) {
      if (!isAppChunk(name)) continue;
      const hits = findRemnants(text);
      report('b', b.label, `${b.dir}/${name}`, hits.length === 0, hits.length ? `remnant: ${hits[0].replace(/\s+/g, ' ')}` : '');
    }
  }
  for (const [label, other] of [['M1', 'trui-heide'], ['R1', 'jas-fjord']] as const) {
    const b = builds.find((x) => x.label === label)!;
    const leak = [...b.files].filter(([name, text]) => isAppChunk(name) && text.includes(`"${other}":[`)).map(([name]) => name);
    report('f', label, b.dir, leak.length === 0, leak.length ? `size run of ${other} in ${leak[0]}` : `no size run of ${other}`);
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
  for (const b of builds.filter((x) => ['none', 'start', 'build2'].includes(x.label))) {
    const found = [...b.files].flatMap(([name, text]) => hookTraces(text).map((t) => `${name}: ${t}`));
    report('d', b.label, b.dir, found.length === 0, found[0] ?? '');
  }
  for (const b of builds) {
    const found = [...b.files].filter(([, text]) => hasEggWord(text)).map(([name]) => name);
    report('g', b.label, b.dir, found.length === 0, found[0] ? `codeword in ${found[0]}` : '');
  }
  const hooked = build('hooks', 'none', '1');
  const present = [...hooked.files.values()].some((text) => hookTraces(text).length === HOOK_TRACES.length);
  report('d', 'hooks', hooked.dir, present, 'a build with E2E_HOOKS=1 must show the hook traces');
  if (failures.length) {
    console.error(`\nverify-dist failed: ${failures.length} problem(s)`);
    process.exitCode = 1;
    return;
  }
  console.log('\nverify-dist green');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } finally {
    cleanup();
  }
}

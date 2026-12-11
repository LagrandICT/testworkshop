import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { formatEuro } from '../src/money.ts';
import type { Totals } from '../src/server/types.ts';
import { EXAMPLE_BASKETS } from './baskets.ts';
import { loadRegistry, resolveActive } from './flags.ts';
import type { BugEntry, BugId } from './flags.ts';
import { pricingFor } from './pricing-for.ts';

export interface BuildInfo { buildId: string; active: BugId[]; builtAt: string }

const MISSING = '(nog in te vullen)';
const PO_ANSWER = 'Goede vraag, die staat op de wensenlijst, maar niet voor deze release.';
const EGG = [
  'Op `#/?pagina=99` staat een easter egg: een pagina met het codewoord `Luchtballon`. Elk filter of elke sortering met `pagina=99` toont dezelfde pagina.',
  'Het is geen fout; een team dat dit meldt als bevinding krijgt er geen punten voor.',
  'Het team dat het codewoord als eerste persoonlijk bij de jury meldt, krijgt ter plekke een groot paasei.',
].join('\n\n');
const COLUMNS = ['Mandje', 'Subtotaal', 'Korting', 'Verzending', 'Totaal', 'Btw'];

function amounts(t: Totals): string[] {
  return [t.subtotal, t.discount, t.shipping, t.total, t.vat].map(formatEuro);
}

function field(label: string, value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value.length ? `- ${label}:\n${value.map((s, i) => `  ${i + 1}. ${s}`).join('\n')}` : `- ${label}: ${MISSING}`;
  }
  return `- ${label}: ${value || MISSING}`;
}

export async function basketRows(active: BugId[]) {
  const [correct, build] = await Promise.all([pricingFor([]), pricingFor(active)]);
  return EXAMPLE_BASKETS.map((b) => {
    const used = b.codeUsed ?? false;
    const dropped = b.droppedIf && active.includes(b.droppedIf as BugId);
    const refused = b.refusedUnless && !active.includes(b.refusedUnless as BugId);
    return {
      name: b.name,
      juist: correct(b.refusedUnless ? (b.kept ?? b.lines) : b.lines, b.code, used),
      build: build(dropped || refused ? (b.kept ?? b.lines) : b.lines, b.code, used),
    };
  });
}

function label(inOne: boolean, inTwo: boolean): string {
  if (inOne && !inTwo) return ' (opgelost in build 2)';
  if (!inOne && inTwo) return ' (nieuw in build 2)';
  return '';
}

function bugSection(b: BugEntry, inOne: boolean, inTwo: boolean): string {
  return [
    `### ${b.id} ${b.title || MISSING}${label(inOne, inTwo)}`,
    `- Build 1: ${inOne ? 'ja' : 'nee'}\n- Build 2: ${inTwo ? 'ja' : 'nee'}`,
    field('Set', b.set),
    field('Categorie', b.category),
    field('Ernst', b.severity),
    field('Focusgebied', b.focus),
    field('Wens van de PO', b.poWish ?? 'geen'),
    field('Stappen om te reproduceren', b.repro),
    field('Verwacht', b.expected),
    field('Werkelijk', b.actual),
    ...(b.note ? [field('Opmerking voor de jury', b.note)] : []),
  ].join('\n');
}

export async function generateKey(builds: { one: BuildInfo; two: BuildInfo }, artefacts: string, registry: BugEntry[] = loadRegistry()): Promise<string> {
  const { one, two } = builds;
  const active = registry.filter((b) => one.active.includes(b.id) || two.active.includes(b.id));
  const [rowsOne, rowsTwo] = await Promise.all([basketRows(one.active), basketRows(two.active)]);
  const tables = rowsOne.map((r, i) => {
    const line = (name: string, t: Totals) => `| ${name} | ${amounts(t).join(' | ')} |`;
    return [
      `### ${r.name}`,
      `| ${COLUMNS.join(' | ')} |`,
      `|${COLUMNS.map(() => '---').join('|')}|`,
      line('juist', r.juist),
      line('build 1', r.build),
      line('build 2', rowsTwo[i].build),
    ].join('\n');
  });
  const built = (n: number, info: BuildInfo) => `- Build ${n}: ${info.buildId} (gebouwd op ${info.builtAt})`;
  return [
    '# Antwoordsleutel',
    'Alleen voor de jury.',
    '## Build',
    `${built(1, one)}\n${built(2, two)}`,
    '## Actieve fouten',
    active.length
      ? active.map((b) => bugSection(b, one.active.includes(b.id), two.active.includes(b.id))).join('\n\n')
      : 'Geen: beide builds gedragen zich juist.',
    '## Voorbeeldmandjes',
    tables.join('\n\n'),
    '## Vragen aan de PO',
    `Vraagt een team om iets dat niet op de wensenlijst staat, dan is het antwoord van de PO:\n\n> ${PO_ANSWER}`,
    '## Easter egg',
    EGG,
    artefacts.trim(),
    '',
  ].join('\n\n');
}

export function distBuildId(dir: string): string | undefined {
  if (!existsSync(join(dir, 'assets'))) return undefined;
  const chunks = readdirSync(join(dir, 'assets')).filter((n) => n.endsWith('.js') && !n.startsWith('vendor-'));
  for (const name of chunks) {
    const m = /\.version\((["'`])([^"'`]+)\1\)/.exec(readFileSync(join(dir, 'assets', name), 'utf8'));
    if (m) return m[2];
  }
  return undefined;
}

export function checkBuild(info: BuildInfo, dir: string, jsonFile = 'out/build.json', command = 'npm run build'): void {
  if (!existsSync(join(dir, 'assets'))) throw new Error(`${dir}/ is missing; build it with ${command}`);
  const shown = distBuildId(dir);
  if (shown !== info.buildId) throw new Error(`${jsonFile} has build ${info.buildId} but ${dir}/ shows ${shown ?? 'no build id'}; build again with ${command}`);
}

function readBuild(root: string, dir: string, jsonFile: string, command: string): BuildInfo {
  const path = join(root, jsonFile);
  if (!existsSync(path)) throw new Error(`${jsonFile} is missing for ${dir}/; build it with ${command}`);
  const info = JSON.parse(readFileSync(path, 'utf8')) as BuildInfo;
  checkBuild(info, join(root, dir), jsonFile, command);
  return info;
}

function checkProfile(info: BuildInfo, profile: string, jsonFile: string, command: string, registry: BugEntry[]): void {
  const want = [...resolveActive(profile, registry)].sort().join(',');
  const got = [...info.active].sort().join(',');
  if (got !== want) throw new Error(`${jsonFile} was built with bugs [${got}] but profile ${profile} has [${want}]; build again with ${command}`);
}

export function readBuilds(root = '.', registry: BugEntry[] = loadRegistry()): { one: BuildInfo; two: BuildInfo } {
  const one = readBuild(root, 'dist', 'out/build.json', 'npm run build');
  const two = readBuild(root, 'dist-build2', 'out/build-dist-build2.json', 'npm run build:build2');
  checkProfile(one, 'start', 'out/build.json', 'npm run build', registry);
  checkProfile(two, 'build2', 'out/build-dist-build2.json', 'npm run build:build2', registry);
  return { one, two };
}

async function main(): Promise<void> {
  const builds = readBuilds();
  const key = await generateKey(builds, readFileSync('docs/bekende-artefacten.md', 'utf8'));
  mkdirSync('out', { recursive: true });
  writeFileSync('out/antwoordsleutel.md', key);
  console.log(`out/antwoordsleutel.md geschreven voor build ${builds.one.buildId} en build ${builds.two.buildId}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main().catch((e: Error) => {
    console.error(e.message);
    process.exit(1);
  });
}

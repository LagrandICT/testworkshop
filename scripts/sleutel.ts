import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { formatEuro } from '../src/money.ts';
import type { Totals } from '../src/server/types.ts';
import { EXAMPLE_BASKETS } from './baskets.ts';
import { loadRegistry } from './flags.ts';
import type { BugEntry, BugId } from './flags.ts';
import { pricingFor } from './pricing-for.ts';

export interface BuildInfo { buildId: string; active: BugId[]; builtAt: string }

const MISSING = '(nog in te vullen)';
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

function bugSection(b: BugEntry): string {
  return [
    `### ${b.id} ${b.title || MISSING}`,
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

export async function basketRows(active: BugId[]) {
  const [correct, build] = await Promise.all([pricingFor([]), pricingFor(active)]);
  return EXAMPLE_BASKETS.map((b) => ({
    name: b.name,
    juist: correct(b.kept ?? b.lines, b.code, false),
    build: build(b.refusedUnless && !active.includes(b.refusedUnless as BugId) ? (b.kept ?? b.lines) : b.lines, b.code, false),
  }));
}

export async function generateKey(info: BuildInfo, artefacts: string, registry: BugEntry[] = loadRegistry()): Promise<string> {
  const active = registry.filter((b) => info.active.includes(b.id));
  const rows = await basketRows(info.active);
  const tables = rows.map((r) => {
    const line = (label: string, t: Totals) => `| ${label} | ${amounts(t).join(' | ')} |`;
    return [
      `### ${r.name}`,
      `| ${COLUMNS.join(' | ')} |`,
      `|${COLUMNS.map(() => '---').join('|')}|`,
      line('juist', r.juist),
      line('deze build', r.build),
    ].join('\n');
  });
  return [
    '# Antwoordsleutel',
    'Alleen voor de jury.',
    '## Build',
    `- Build-id: ${info.buildId}\n- Gebouwd op: ${info.builtAt}`,
    '## Actieve fouten',
    active.length ? active.map(bugSection).join('\n\n') : 'Geen: deze build gedraagt zich juist.',
    '## Voorbeeldmandjes',
    tables.join('\n\n'),
    artefacts.trim(),
    '',
  ].join('\n\n');
}

export function distBuildId(dir: string): string | undefined {
  const chunks = readdirSync(join(dir, 'assets')).filter((n) => n.endsWith('.js') && !n.startsWith('vendor-'));
  for (const name of chunks) {
    const m = /\.version\((["'`])([^"'`]+)\1\)/.exec(readFileSync(join(dir, 'assets', name), 'utf8'));
    if (m) return m[2];
  }
  return undefined;
}

export function checkBuild(info: BuildInfo, dir: string): void {
  const shown = distBuildId(dir);
  if (shown !== info.buildId) throw new Error(`out/build.json has build ${info.buildId} but ${dir}/ shows ${shown ?? 'no build id'}; build again with npm run build`);
}

async function main(): Promise<void> {
  const info = JSON.parse(readFileSync('out/build.json', 'utf8')) as BuildInfo;
  checkBuild(info, 'dist');
  const key = await generateKey(info, readFileSync('docs/bekende-artefacten.md', 'utf8'));
  mkdirSync('out', { recursive: true });
  writeFileSync('out/antwoordsleutel.md', key);
  console.log(`out/antwoordsleutel.md geschreven voor build ${info.buildId}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main().catch((e: Error) => {
    console.error(e.message);
    process.exit(1);
  });
}

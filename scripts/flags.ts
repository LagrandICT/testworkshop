import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

export type BugId =
  | 'S1' | 'S2' | 'M1' | 'M2' | 'M3' | 'M4' | 'D1' | 'D2' | 'D3' | 'R1'
  | 'B1' | 'B2' | 'B3' | 'B4' | 'B5' | 'B6' | 'B7' | 'B8'
  | 'P1' | 'P2' | 'P3' | 'P4';

export interface BugEntry {
  id: BugId;
  set: 'start' | 'reserve';
  title: string;
  category: 'functioneel' | 'niet-functioneel';
  severity: 'laag' | 'middel' | 'hoog';
  focus: string;
  poWish?: string;
  repro: string[];
  expected: string;
  actual: string;
  note?: string;
}

export function loadRegistry(path = 'bugs/registry.yaml'): BugEntry[] {
  return parse(readFileSync(path, 'utf8')) as BugEntry[];
}

export const BUILD_PROFILES = { start: 'bugs/active.yaml', build2: 'bugs/active-build2.yaml' } as const;

export function resolveActive(
  spec: string,
  registry: BugEntry[],
  activeFile: string = BUILD_PROFILES.start,
  build2File: string = BUILD_PROFILES.build2,
): BugId[] {
  const known = registry.map((b) => b.id);
  const ids = (list: string[]): BugId[] => {
    const unknown = list.filter((id) => !known.includes(id as BugId));
    if (unknown.length) throw new Error(`Unknown bug id: ${unknown.join(', ')}`);
    return list as BugId[];
  };
  if (spec === 'none') return [];
  if (spec === 'all') return known;
  if (spec === 'start') return ids(parse(readFileSync(activeFile, 'utf8')) as string[]);
  if (spec === 'build2') return ids(parse(readFileSync(build2File, 'utf8')) as string[]);
  return ids(spec.split(',').map((s) => s.trim()).filter(Boolean));
}

export function defineFor(active: BugId[], registry: BugEntry[]): Record<string, string> {
  return Object.fromEntries(registry.map((b) => [`__BUG_${b.id}__`, String(active.includes(b.id))]));
}

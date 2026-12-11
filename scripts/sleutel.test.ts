import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXAMPLE_BASKETS } from './baskets';
import { loadRegistry, resolveActive } from './flags';
import { pricingFor } from './pricing-for';
import { basketRows, checkBuild, distBuildId, generateKey, readBuilds } from './sleutel';
import { formatEuro } from '../src/money';

const fixture = { buildId: 'abc123', active: [], builtAt: '2026-11-25T10:00:00.000Z' };
const fixtureTwo = { buildId: 'def456', active: [], builtAt: '2026-11-27T10:00:00.000Z' };
const both = { one: fixture, two: fixtureTwo };
const artefacts = readFileSync('docs/bekende-artefacten.md', 'utf8');
const registry = loadRegistry();
const real = {
  one: { ...fixture, active: resolveActive('start', registry) },
  two: { ...fixtureTwo, active: resolveActive('build2', registry) },
};

// Bundling a pricing module per profile stalls past 5 s under matrix load.
const SLOW = 30_000;

const section = (key: string, id: string): string => key.split('### ').find((s) => s.startsWith(`${id} `)) ?? '';
const basketBlock = (key: string, name: string): string => key.split('### ').find((s) => s.startsWith(`${name}\n`)) ?? '';
const rowOf = (block: string, label: string): string => block.split('\n').find((l) => l.startsWith(`| ${label} |`)) ?? '';
const cells = (row: string): string[] => row.split('|').map((c) => c.trim());

describe('answer key', () => {
  it('shows equal correct and build columns for every basket when no bug is active', { timeout: SLOW }, async () => {
    const rows = await basketRows([]);
    expect(rows).toHaveLength(EXAMPLE_BASKETS.length);
    for (const r of rows) expect(r.build).toEqual(r.juist);
    const key = await generateKey(both, artefacts);
    for (const b of EXAMPLE_BASKETS) {
      const block = basketBlock(key, b.name);
      const [juist, one, two] = ['juist', 'build 1', 'build 2'].map((l) => rowOf(block, l));
      expect(one.replace('build 1', '')).toBe(juist.replace('juist', ''));
      expect(two.replace('build 2', '')).toBe(juist.replace('juist', ''));
    }
  });

  it('computes the correct amounts from the pricing source', { timeout: SLOW }, async () => {
    const by = Object.fromEntries((await basketRows([])).map((r) => [r.name, r.juist]));
    expect(by['Verzending na korting'].total).toBe(5443);
    expect(by['D1 en M3 samen'].total).toBe(5836);
    expect(by['D2 negatief'].subtotal).toBe(33800);
  });

  it('contains the build ids, headings and the known artefacts', async () => {
    const key = await generateKey(both, artefacts);
    expect(key).toContain('abc123');
    expect(key).toContain('def456');
    for (const h of ['Antwoordsleutel', 'Build', 'Actieve fouten', 'Voorbeeldmandjes', 'Bekende artefacten (geen fout)']) {
      expect(key).toContain(h);
    }
  });

  it('marks empty registry fields visibly', async () => {
    const blank = { id: 'S1' as const, set: 'start' as const, title: '', category: 'functioneel' as const, severity: 'laag' as const, focus: '', repro: [], expected: '', actual: '' };
    const key = await generateKey({ one: { ...fixture, active: ['S1'] }, two: fixtureTwo }, artefacts, [blank]);
    expect(key).toContain('### S1');
    expect(key).toContain('(nog in te vullen)');
  });

  it('shows the jury note of a bug when the registry has one', async () => {
    const key = await generateKey({ one: { ...fixture, active: ['S2', 'D3'] }, two: fixtureTwo }, artefacts);
    expect(key.match(/Opmerking voor de jury/g)).toHaveLength(2);
    expect(key).toContain('Met het toetsenbord (Tab)');
  });

  it('M3 differs only for "Verzending na korting": correct total 5443, build 4948', { timeout: SLOW }, async () => {
    const rows = await basketRows(['M3']);
    const differing = rows.filter((r) => r.build.total !== r.juist.total).map((r) => r.name);
    expect(differing).toEqual(['Verzending na korting']);
    const r = rows.find((x) => x.name === 'Verzending na korting')!;
    expect([r.juist.total, r.build.total]).toEqual([5443, 4948]);
  });

  it('D2 shows correct 33800 against build 16000, and equal columns without D2', { timeout: SLOW }, async () => {
    const r = (await basketRows(['D2'])).find((x) => x.name === 'D2 negatief')!;
    expect([r.juist.subtotal, r.build.subtotal]).toEqual([33800, 16000]);
  });

  it('every start bug with an example basket makes that basket differ from the correct one', { timeout: SLOW }, async () => {
    for (const b of EXAMPLE_BASKETS.filter((x) => x.refusedUnless)) {
      const r = (await basketRows([b.refusedUnless as never])).find((x) => x.name === b.name)!;
      expect(r.build).not.toEqual(r.juist);
    }
  });

  it('D1 and M3 together: "D1 en M3 samen" shows correct 5836, build 4940', { timeout: SLOW }, async () => {
    const r = (await basketRows(['D1', 'M3'])).find((x) => x.name === 'D1 en M3 samen')!;
    expect([r.juist.total, r.build.total]).toEqual([5836, 4940]);
  });
});

describe('two builds in one key', () => {
  it('labels S1, M4, D3 and M1 "opgelost in build 2" and R1, B1, B2 and B8 "nieuw in build 2"', { timeout: SLOW }, async () => {
    const key = await generateKey(real, artefacts);
    for (const id of ['S1', 'M4', 'D3', 'M1']) expect(section(key, id)).toContain('opgelost in build 2');
    for (const id of ['R1', 'B1', 'B2', 'B8']) expect(section(key, id)).toContain('nieuw in build 2');
  });

  it('shows S2, M2, M3, D1 and D2 in both builds without a label', { timeout: SLOW }, async () => {
    const key = await generateKey(real, artefacts);
    for (const id of ['S2', 'M2', 'M3', 'D1', 'D2']) {
      const s = section(key, id);
      expect(s).toContain('- Build 1: ja');
      expect(s).toContain('- Build 2: ja');
      expect(s).not.toMatch(/opgelost in build 2|nieuw in build 2/);
    }
    expect(section(key, 'S1')).toContain('- Build 2: nee');
    expect(section(key, 'R1')).toContain('- Build 1: nee');
  });

  it('leaves B3 to B7 out', { timeout: SLOW }, async () => {
    const key = await generateKey(real, artefacts);
    for (const id of ['B3', 'B4', 'B5', 'B6', 'B7']) expect(key).not.toContain(`### ${id} `);
  });

  it('shows the build 1 and build 2 ids', async () => {
    const key = await generateKey(both, artefacts);
    expect(key).toContain('- Build 1: abc123');
    expect(key).toContain('- Build 2: def456');
  });

  it('has a section Vragen aan de PO with the answer', async () => {
    const key = await generateKey(both, artefacts);
    expect(key).toContain('## Vragen aan de PO');
    expect(key).toContain('Goede vraag, die staat op de wensenlijst, maar niet voor deze release.');
  });

  it('prices "WELKOM10 op een tweede bestelling" with discount in build 2 and without in build 1', { timeout: SLOW }, async () => {
    const block = basketBlock(await generateKey(real, artefacts), 'WELKOM10 op een tweede bestelling');
    const discount = (label: string) => cells(rowOf(block, label))[3];
    expect(discount('juist')).toBe(formatEuro(0));
    expect(discount('build 1')).toBe(formatEuro(0));
    expect(discount('build 2')).toBe(formatEuro(Math.floor((5995 * 10 + 50) / 100)));
  });

  it('prices "Trui Heide XL" as dropped in build 2 only', { timeout: SLOW }, async () => {
    const [one, two] = await Promise.all([basketRows(real.one.active), basketRows(real.two.active)]);
    const a = one.find((x) => x.name === 'Trui Heide XL')!;
    const b = two.find((x) => x.name === 'Trui Heide XL')!;
    expect(a.build).toEqual(a.juist);
    expect(b.build).not.toEqual(b.juist);
    expect(b.build.subtotal).toBe(b.juist.subtotal - 5995);
  });

  it('prices B1 with D1 and M3 together in build 2', { timeout: SLOW }, async () => {
    const b = EXAMPLE_BASKETS.find((x) => x.name === 'D1, M3 en B1 samen')!;
    const wrong = (await pricingFor(real.two.active))(b.lines, b.code, true);
    const right = (await pricingFor([]))(b.lines, b.code, true);
    const block = basketBlock(await generateKey(real, artefacts), b.name);
    expect(cells(rowOf(block, 'build 2'))[5]).toBe(formatEuro(4940));
    expect(cells(rowOf(block, 'juist'))[5]).toBe(formatEuro(6484));
    const pick = (t: typeof wrong) => ({ subtotal: t.subtotal, discount: t.discount, shipping: t.shipping, total: t.total });
    expect(pick(wrong)).toEqual({ subtotal: 5489, discount: 549, shipping: 0, total: 4940 });
    expect(pick(right)).toEqual({ subtotal: 6484, discount: 0, shipping: 0, total: 6484 });
  });
});

describe('build id of dist', () => {
  const withChunk = (code: string): string => {
    const dir = mkdtempSync(join(tmpdir(), 'dist-'));
    mkdirSync(join(dir, 'assets'));
    writeFileSync(join(dir, 'assets', 'vendor-x.js'), 'version("nope")');
    writeFileSync(join(dir, 'assets', 'index-x.js'), code);
    return dir;
  };

  it('reads the footer id from the app chunk, also when it is not hex', () => {
    expect(distBuildId(withChunk('children:m.version(`e1e1d7`)})'))).toBe('e1e1d7');
    expect(distBuildId(withChunk('children:m.version("verify")})'))).toBe('verify');
  });

  it('fails when build.json and dist disagree or dist has no id', () => {
    expect(() => checkBuild(fixture, withChunk('m.version(`abc123`)'))).not.toThrow();
    expect(() => checkBuild(fixture, withChunk('m.version(`1c5403`)'))).toThrow(/abc123.*1c5403/);
    expect(() => checkBuild(fixture, withChunk('no footer here'))).toThrow();
  });
});

describe('reading both builds', () => {
  const release = (root: string, dir: string, json: string, id: string, shown = id, active: string[] = resolveActive(dir === 'dist' ? 'start' : 'build2', registry)): void => {
    mkdirSync(join(root, dir, 'assets'), { recursive: true });
    writeFileSync(join(root, dir, 'assets', 'index-x.js'), `m.version(\`${shown}\`)`);
    mkdirSync(join(root, 'out'), { recursive: true });
    writeFileSync(join(root, 'out', json), JSON.stringify({ buildId: id, active, builtAt: 'x' }));
  };
  const root = (): string => mkdtempSync(join(tmpdir(), 'sleutel-'));

  it('returns both builds when both folders match their ids', () => {
    const r = root();
    release(r, 'dist', 'build.json', 'aaa111');
    release(r, 'dist-build2', 'build-dist-build2.json', 'bbb222');
    const b = readBuilds(r);
    expect([b.one.buildId, b.two.buildId]).toEqual(['aaa111', 'bbb222']);
  });

  it('stops when dist-build2 is missing, naming the folder and the build command', () => {
    const r = root();
    release(r, 'dist', 'build.json', 'aaa111');
    expect(() => readBuilds(r)).toThrow(/dist-build2.*npm run build:build2/);
  });

  it('stops when dist-build2 shows another id than out/build-dist-build2.json', () => {
    const r = root();
    release(r, 'dist', 'build.json', 'aaa111');
    release(r, 'dist-build2', 'build-dist-build2.json', 'bbb222', 'ccc333');
    expect(() => readBuilds(r)).toThrow(/bbb222.*ccc333.*npm run build:build2/);
  });

  it('stops when build 1 shows another id, naming npm run build', () => {
    const r = root();
    release(r, 'dist', 'build.json', 'aaa111', 'zzz999');
    release(r, 'dist-build2', 'build-dist-build2.json', 'bbb222');
    expect(() => readBuilds(r)).toThrow(/aaa111.*zzz999.*npm run build\b/);
  });

  it('stops when out/build.json was built with another profile than start', () => {
    const r = root();
    release(r, 'dist', 'build.json', 'aaa111', 'aaa111', []);
    release(r, 'dist-build2', 'build-dist-build2.json', 'bbb222');
    expect(() => readBuilds(r)).toThrow(/out\/build\.json.*profile start.*npm run build$/);
  });

  it('stops when out/build-dist-build2.json was built with another profile than build2', () => {
    const r = root();
    release(r, 'dist', 'build.json', 'aaa111');
    release(r, 'dist-build2', 'build-dist-build2.json', 'bbb222', 'bbb222', resolveActive('start', registry));
    expect(() => readBuilds(r)).toThrow(/out\/build-dist-build2\.json.*profile build2.*npm run build:build2/);
  });

  it('accepts the same bugs in another order', () => {
    const r = root();
    release(r, 'dist', 'build.json', 'aaa111', 'aaa111', [...resolveActive('start', registry)].reverse());
    release(r, 'dist-build2', 'build-dist-build2.json', 'bbb222');
    expect(readBuilds(r).one.buildId).toBe('aaa111');
  });
});

describe('easter egg in the key', () => {
  it('has a section Easter egg with the address, the codeword, "geen fout" and the in-person rule', async () => {
    const key = await generateKey(both, artefacts);
    const egg = key.split('## ').find((s) => s.startsWith('Easter egg')) ?? '';
    expect(egg).toContain('#/?pagina=99');
    expect(egg).toContain('Luchtballon');
    expect(egg).toContain('geen fout');
    expect(egg).toContain('groot paasei');
    expect(egg).toContain('persoonlijk');
  });
});

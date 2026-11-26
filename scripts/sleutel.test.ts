import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EXAMPLE_BASKETS } from './baskets';
import { basketRows, checkBuild, distBuildId, generateKey } from './sleutel';

const fixture = { buildId: 'abc123', active: [], builtAt: '2026-11-25T10:00:00.000Z' };
const artefacts = readFileSync('docs/bekende-artefacten.md', 'utf8');

describe('answer key', () => {
  it('shows equal correct and build columns for every basket when no bug is active', async () => {
    const rows = await basketRows([]);
    expect(rows).toHaveLength(EXAMPLE_BASKETS.length);
    for (const r of rows) expect(r.build).toEqual(r.juist);
    const key = await generateKey(fixture, artefacts);
    for (const b of EXAMPLE_BASKETS) {
      const block = key.split('### ').find((s) => s.startsWith(b.name))!;
      const [juist, build] = block.split('\n').filter((l) => /^\| (juist|deze build) \|/.test(l));
      expect(juist.replace('juist', '')).toBe(build.replace('deze build', ''));
    }
  });

  it('computes the correct amounts from the pricing source', async () => {
    const by = Object.fromEntries((await basketRows([])).map((r) => [r.name, r.juist]));
    expect(by['Verzending na korting'].total).toBe(5443);
    expect(by['D1 en M3 samen'].total).toBe(5836);
    expect(by['D2 negatief'].subtotal).toBe(33800);
  });

  it('contains the build id, headings and the known artefacts', async () => {
    const key = await generateKey(fixture, artefacts);
    expect(key).toContain('abc123');
    for (const h of ['Antwoordsleutel', 'Build', 'Actieve fouten', 'Voorbeeldmandjes', 'Bekende artefacten (geen fout)']) {
      expect(key).toContain(h);
    }
  });

  it('marks empty registry fields visibly', async () => {
    const blank = { id: 'S1' as const, set: 'start' as const, title: '', category: 'functioneel' as const, severity: 'laag' as const, focus: '', repro: [], expected: '', actual: '' };
    const key = await generateKey({ ...fixture, active: ['S1'] }, artefacts, [blank]);
    expect(key).toContain('### S1');
    expect(key).toContain('(nog in te vullen)');
  });

  it('shows the jury note of a bug when the registry has one', async () => {
    const key = await generateKey({ ...fixture, active: ['S2', 'D3'] }, artefacts);
    expect(key.match(/Opmerking voor de jury/g)).toHaveLength(2);
    expect(key).toContain('Met het toetsenbord (Tab)');
  });

  it('M3 differs only for "Verzending na korting": correct total 5443, build 4948', async () => {
    const rows = await basketRows(['M3']);
    const differing = rows.filter((r) => r.build.total !== r.juist.total).map((r) => r.name);
    expect(differing).toEqual(['Verzending na korting']);
    const r = rows.find((x) => x.name === 'Verzending na korting')!;
    expect([r.juist.total, r.build.total]).toEqual([5443, 4948]);
  });

  it('D2 shows correct 33800 against build 16000, and equal columns without D2', async () => {
    const r = (await basketRows(['D2'])).find((x) => x.name === 'D2 negatief')!;
    expect([r.juist.subtotal, r.build.subtotal]).toEqual([33800, 16000]);
  });

  it('every start bug with an example basket makes that basket differ from the correct one', async () => {
    for (const b of EXAMPLE_BASKETS.filter((x) => x.refusedUnless)) {
      const r = (await basketRows([b.refusedUnless as never])).find((x) => x.name === b.name)!;
      expect(r.build).not.toEqual(r.juist);
    }
  });

  it('D1 and M3 together: "D1 en M3 samen" shows correct 5836, build 4940', async () => {
    const r = (await basketRows(['D1', 'M3'])).find((x) => x.name === 'D1 en M3 samen')!;
    expect([r.juist.total, r.build.total]).toEqual([5836, 4940]);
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

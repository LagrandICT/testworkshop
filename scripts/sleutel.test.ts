import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { EXAMPLE_BASKETS } from './baskets';
import { basketRows, generateKey } from './sleutel';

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
    expect(by['D2 negatief'].subtotal).toBe(16000);
  });

  it('contains the build id, headings and the known artefacts', async () => {
    const key = await generateKey(fixture, artefacts);
    expect(key).toContain('abc123');
    for (const h of ['Antwoordsleutel', 'Build', 'Actieve fouten', 'Voorbeeldmandjes', 'Bekende artefacten (geen fout)']) {
      expect(key).toContain(h);
    }
  });

  it('marks empty registry fields visibly', async () => {
    const key = await generateKey({ ...fixture, active: ['M3'] }, artefacts);
    expect(key).toContain('### M3');
    expect(key).toContain('(nog in te vullen)');
  });

  it.todo('M3 differs only for "Verzending na korting": correct total 5443, build 4948');
  it.todo('D1 and M3 together: "D1 en M3 samen" shows correct 5836, build 4940');
});

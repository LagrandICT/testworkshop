import { describe, expect, it } from 'vitest';
import { browse } from '../../src/server/browse.ts';
import type { Sort } from '../../src/server/browse.ts';

function allPrices(sort: Sort): { id: string; price: number }[] {
  const out: { id: string; price: number }[] = [];
  for (let page = 1; page <= 4; page++) {
    const r = browse({ sort, page });
    if (r.kind !== 'page') throw new Error(`page ${page} missing`);
    out.push(...r.page.products.map((p) => ({ id: p.id, price: p.price })));
  }
  return out;
}

describe.runIf(__BUG_P2__)('P2 sorting on price compares the formatted text', () => {
  it('puts € 9,95 Mok Kampvuur after a product of € 89,00 with prijs-op', () => {
    const list = allPrices('prijs-op');
    const mok = list.findIndex((p) => p.id === 'mok-kampvuur');
    const after = list.slice(0, mok).some((p) => p.price === 8900);
    expect(after).toBe(true);
  });

  it('puts Jas Zeil of € 94,95 first with prijs-af', () => {
    expect(allPrices('prijs-af')[0].id).toBe('jas-zeil');
  });
});

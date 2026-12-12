import { describe, expect, it } from 'vitest';
import { browse } from '../../src/server/browse.ts';
import { products } from '../../src/server/catalogue.ts';

describe.runIf(__BUG_P4__)('P4 the product count ignores the label filter', () => {
  it('reports total 38 for label nieuw on Alle while the pages stay correct', () => {
    const nieuw = products.filter((p) => p.labels.includes('nieuw')).length;
    const r = browse({ label: 'nieuw', sort: 'standaard', page: 1 });
    if (r.kind !== 'page') throw new Error('no page');
    expect(r.page.total).toBe(38);
    expect(r.page.pages).toBe(Math.ceil(nieuw / 10));
    expect(nieuw).toBeLessThan(38);
  });

  it('still counts a category correctly', () => {
    const r = browse({ category: 'Jassen', label: 'nieuw', sort: 'standaard', page: 1 });
    if (r.kind !== 'page') throw new Error('no page');
    expect(r.page.total).toBe(products.filter((p) => p.category === 'Jassen').length);
  });
});

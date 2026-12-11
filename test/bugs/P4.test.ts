import { describe, expect, it } from 'vitest';
import { browse } from '../../src/server/browse.ts';
import { products } from '../../src/server/catalogue.ts';

describe.runIf(__BUG_P4__)('P4 the product count ignores the label filter', () => {
  it('reports total 40 for label nieuw on Alle while the pages stay correct', () => {
    const nieuw = products.filter((p) => p.labels.includes('nieuw')).length;
    const r = browse({ label: 'nieuw', sort: 'standaard', page: 1 });
    if (r.kind !== 'page') throw new Error('no page');
    expect(r.page.total).toBe(40);
    expect(r.page.pages).toBe(Math.ceil(nieuw / 12));
    expect(nieuw).toBeLessThan(40);
  });

  it('still counts a category correctly', () => {
    const r = browse({ category: 'Jassen', label: 'nieuw', sort: 'standaard', page: 1 });
    if (r.kind !== 'page') throw new Error('no page');
    expect(r.page.total).toBe(products.filter((p) => p.category === 'Jassen').length);
  });
});

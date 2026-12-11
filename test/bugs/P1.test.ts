import { describe, expect, it } from 'vitest';
import { browse } from '../../src/server/browse.ts';
import type { Sort } from '../../src/server/browse.ts';
import { products } from '../../src/server/catalogue.ts';
import type { Category, Label } from '../../src/server/types.ts';

const categories: (Category | undefined)[] = [undefined, 'Jassen', 'Truien en shirts', 'Kamperen', 'Accessoires'];
const labels: (Label | undefined)[] = [undefined, 'nieuw', 'populair'];
const sorts: Sort[] = ['standaard', 'prijs-op', 'prijs-af', 'naam'];
const combos = categories.flatMap((category) => labels.flatMap((label) => sorts.map((sort) => ({ category, label, sort }))));

function idsPerPage(q: { category?: Category; label?: Label; sort: Sort }): string[][] {
  const first = browse({ ...q, page: 1 });
  if (first.kind !== 'page') throw new Error('page 1 missing');
  const out = [first.page.products.map((p) => p.id)];
  for (let n = 2; n <= first.page.pages; n++) {
    const next = browse({ ...q, page: n });
    if (next.kind !== 'page') throw new Error(`page ${n} missing`);
    out.push(next.page.products.map((p) => p.id));
  }
  return out;
}

const fullList = (q: { category?: Category; label?: Label; sort: Sort }): string[] => {
  const one = browse({ ...q, page: 1 });
  if (one.kind !== 'page') throw new Error('page 1 missing');
  return one.page.pages === 1 ? one.page.products.map((p) => p.id) : [];
};

describe('P1 pagination repeats a product at each page boundary and loses the last one', () => {
  it.skipIf(!__BUG_P1__)('repeats exactly one product per boundary and drops the last of the list on every multi-page list', () => {
    let multi = 0;
    for (const q of combos) {
      const pages = idsPerPage(q);
      if (pages.length === 1) continue;
      multi++;
      const label = JSON.stringify(q);
      for (let i = 1; i < pages.length; i++) expect(pages[i][0], label).toBe(pages[i - 1][pages[i - 1].length - 1]);
      const union = new Set(pages.flat());
      const wanted = products.filter((p) => (!q.category || p.category === q.category) && (!q.label || p.labels.includes(q.label)));
      expect(pages.flat().length, label).toBe(union.size + pages.length - 1);
      expect(union.size, label).toBe(wanted.length - 1);
    }
    expect(multi).toBeGreaterThan(0);
  });

  it.skipIf(!__BUG_P1__)('never shows Tent Horizon on Alle with prijs-op', () => {
    expect(idsPerPage({ sort: 'prijs-op' }).flat()).not.toContain('tent-horizon');
  });

  it.skipIf(!__BUG_P1__)('lists a one-page filter exactly', () => {
    const q = { category: 'Jassen' as Category, label: 'nieuw' as Label, sort: 'standaard' as Sort };
    const ids = fullList(q);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toEqual(products.filter((p) => p.category === 'Jassen' && p.labels.includes('nieuw')).map((p) => p.id));
  });

  it.skipIf(__BUG_P1__)('lists every product exactly once across the pages of Alle', () => {
    expect(idsPerPage({ sort: 'prijs-op' }).flat()).toHaveLength(products.length);
  });
});

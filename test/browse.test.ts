import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, browse, eggWord, parseBrowse } from '../src/server/browse.ts';
import type { Sort } from '../src/server/browse.ts';
import { products } from '../src/server/catalogue.ts';
import type { Category, Label } from '../src/server/types.ts';

const categories: (Category | undefined)[] = [undefined, 'Jassen', 'Truien en shirts', 'Kamperen', 'Accessoires'];
const labels: (Label | undefined)[] = [undefined, 'nieuw', 'populair'];
const sorts: Sort[] = ['standaard', 'prijs-op', 'prijs-af', 'naam'];

const combos = categories.flatMap((category) => labels.flatMap((label) => sorts.map((sort) => ({ category, label, sort }))));

function pagesOf(q: { category?: Category; label?: Label; sort: Sort }) {
  const first = browse({ ...q, page: 1 });
  if (first.kind !== 'page') throw new Error('page 1 missing');
  const all = [first.page];
  for (let n = 2; n <= first.page.pages; n++) {
    const next = browse({ ...q, page: n });
    if (next.kind !== 'page') throw new Error(`page ${n} missing`);
    all.push(next.page);
  }
  return all;
}

describe('browse', () => {
  it('@P1 pages Alle into 10, 10, 10 and 8', () => {
    expect(pagesOf({ sort: 'standaard' }).map((p) => p.products.length)).toEqual([10, 10, 10, 8]);
  });

  it('@P1 every product appears exactly once across the pages', () => {
    for (const q of combos) {
      const expected = products.filter((p) => (!q.category || p.category === q.category) && (!q.label || p.labels.includes(q.label)));
      const ids = pagesOf(q).flatMap((p) => p.products.map((x) => x.id));
      expect(ids.length, JSON.stringify(q)).toBe(expected.length);
      expect(new Set(ids), JSON.stringify(q)).toEqual(new Set(expected.map((p) => p.id)));
    }
  });

  it('@P2 prijs-op puts the cheapest first and sorts on the amount', () => {
    const prices = pagesOf({ sort: 'prijs-op' }).flatMap((p) => p.products.map((x) => x.price));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(prices[0]).toBe(Math.min(...products.map((p) => p.price)));
  });

  it('@P1 prijs-op lists the most expensive product', () => {
    const prices = pagesOf({ sort: 'prijs-op' }).flatMap((p) => p.products.map((x) => x.price));
    expect(Math.max(...prices)).toBe(Math.max(...products.map((p) => p.price)));
  });

  it('@P2 prijs-af puts the most expensive first', () => {
    const prices = pagesOf({ sort: 'prijs-af' }).flatMap((p) => p.products.map((x) => x.price));
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
    expect(prices[0]).toBe(Math.max(...products.map((p) => p.price)));
  });

  it('@P1 naam sorts A to Z with Dutch collation', () => {
    const names = pagesOf({ sort: 'naam' }).flatMap((p) => p.products.map((x) => x.name));
    expect(names).toEqual(products.map((p) => p.name).sort((a, b) => a.localeCompare(b, 'nl')));
    expect(names[0]).toBe('Buff Wind');
  });

  it('products with the same price keep catalogue order', () => {
    const order = products.map((p) => p.id);
    for (const sort of ['prijs-op', 'prijs-af'] as const) {
      const list = pagesOf({ sort }).flatMap((p) => p.products);
      for (let i = 1; i < list.length; i++) {
        if (list[i].price === list[i - 1].price) expect(order.indexOf(list[i].id), sort).toBeGreaterThanOrEqual(order.indexOf(list[i - 1].id));
      }
    }
  });

  it('combines a category and a label', () => {
    const result = browse({ category: 'Jassen', label: 'nieuw', sort: 'standaard', page: 1 });
    if (result.kind !== 'page') throw new Error('no page');
    expect(result.page.products.length).toBeGreaterThan(0);
    expect(result.page.products.every((p) => p.category === 'Jassen' && p.labels.includes('nieuw'))).toBe(true);
  });

  it('returns the egg on page 99 for any filter', () => {
    for (const q of combos) expect(browse({ ...q, page: 99 })).toEqual({ kind: 'egg', word: 'Luchtballon' });
  });

  it('returns missing for page 0, -1, abc and one past the last', () => {
    const q = new URLSearchParams();
    expect(parseBrowse(new URLSearchParams('pagina=0'))).toBeNull();
    expect(parseBrowse(new URLSearchParams('pagina=-1'))).toBeNull();
    expect(parseBrowse(new URLSearchParams('pagina=abc'))).toBeNull();
    expect(parseBrowse(q)?.page).toBe(1);
    expect(browse({ sort: 'standaard', page: 5 })).toEqual({ kind: 'missing' });
  });

  it('ignores unknown category, label and sort values', () => {
    expect(parseBrowse(new URLSearchParams('categorie=Boten&label=nep&sortering=wild'))).toEqual({ sort: 'standaard', page: 1 });
  });

  it('eggWord() is Luchtballon', () => {
    expect(eggWord()).toBe('Luchtballon');
  });

  it('no list size breaks the P1 rule', () => {
    for (const q of combos) {
      const pages = pagesOf(q);
      const n = pages[0].total;
      expect(n, JSON.stringify(q)).toBeLessThanOrEqual((PAGE_SIZE - 1) * Math.ceil(n / PAGE_SIZE) + 2);
    }
  });
});

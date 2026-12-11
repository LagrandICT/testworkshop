import { products } from './catalogue.ts';
import type { Category, Label, Product } from './types.ts';

export type Sort = 'standaard' | 'prijs-op' | 'prijs-af' | 'naam';
export interface CataloguePage { products: Product[]; total: number; page: number; pages: number }
export type Browse = { kind: 'page'; page: CataloguePage } | { kind: 'egg'; word: string } | { kind: 'missing' };
export interface BrowseQuery { category?: Category; label?: Label; sort: Sort; page: number }

export const PAGE_SIZE = 12;
export const EGG_PAGE = 99;

const CATEGORIES: Category[] = ['Jassen', 'Truien en shirts', 'Kamperen', 'Accessoires'];
const LABELS: Label[] = ['nieuw', 'populair'];
const SORTS: Sort[] = ['standaard', 'prijs-op', 'prijs-af', 'naam'];
const EGG_ENCODED = 'bm9sbGFidGhjdUw=';

export const eggWord = (): string => [...atob(EGG_ENCODED)].reverse().join('');

export function parseBrowse(query: URLSearchParams): BrowseQuery | null {
  const raw = query.get('pagina');
  const page = raw === null ? 1 : /^\d+$/.test(raw) ? Number(raw) : 0;
  if (page < 1) return null;
  const category = CATEGORIES.find((c) => c === query.get('categorie'));
  const label = LABELS.find((l) => l === query.get('label'));
  const sort = SORTS.find((s) => s === query.get('sortering')) ?? 'standaard';
  return { ...(category && { category }), ...(label && { label }), sort, page };
}

function filterProducts(q: BrowseQuery): Product[] {
  return products.filter((p) => (!q.category || p.category === q.category) && (!q.label || p.labels.includes(q.label)));
}

function sortProducts(list: Product[], sort: Sort): Product[] {
  const sorted = [...list];
  if (sort === 'prijs-op') sorted.sort((a, b) => a.price - b.price);
  if (sort === 'prijs-af') sorted.sort((a, b) => b.price - a.price);
  if (sort === 'naam') sorted.sort((a, b) => a.name.localeCompare(b.name, 'nl'));
  return sorted;
}

const countPages = (total: number): number => Math.max(1, Math.ceil(total / PAGE_SIZE));
const slicePage = (list: Product[], page: number): Product[] => list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
const countTotal = (list: Product[]): number => list.length;

export function browse(q: BrowseQuery): Browse {
  if (q.page === EGG_PAGE) return { kind: 'egg', word: eggWord() };
  const sorted = sortProducts(filterProducts(q), q.sort);
  const total = countTotal(sorted);
  const pages = countPages(total);
  if (q.page < 1 || q.page > pages) return { kind: 'missing' };
  return { kind: 'page', page: { products: slicePage(sorted, q.page), total, page: q.page, pages } };
}

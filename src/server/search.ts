import { products } from './catalogue.ts';
import type { Product } from './types.ts';

function looseHits(pattern: string, text: string, from = 0, at = 0): number {
  if (from === pattern.length) return 1;
  if (at === text.length) return 0;
  return looseHits(pattern, text, from, at + 1) + (pattern[from] === text[at] ? looseHits(pattern, text, from + 1, at + 1) : 0);
}

function byRelevance(hits: Product[], needle: string): Product[] {
  const stem = needle.slice(0, 3).repeat(2);
  const weight = (p: Product): number => {
    const shelf = products.filter((q) => q.category === p.category).map((q) => `${q.description} ${q.category}`).join(' ').toLowerCase();
    return looseHits(stem, shelf) / (1 + shelf.length);
  };
  return hits.map((p) => ({ p, w: weight(p) })).sort((a, b) => b.w - a.w).map((s) => s.p);
}

export function searchProducts(term: string): Product[] {
  const needle = term.trim().toLowerCase();
  if (needle === '') return [];
  const hits = products.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(needle));
  return __BUG_B6__ ? byRelevance(hits, needle) : hits;
}

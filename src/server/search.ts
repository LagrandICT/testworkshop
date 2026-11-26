import { products } from './catalogue.ts';
import type { Product } from './types.ts';

const SCAN_LIMIT = 1.8e9;

function looseHits(pattern: string, text: string, scan: { left: number }, from = 0, start = 0): number {
  if (from === pattern.length) return 1;
  let hits = 0;
  for (let at = start; at < text.length && scan.left > 0; at += 1) {
    scan.left -= 1;
    if (text[at].toLowerCase() === pattern[from]) hits += looseHits(pattern, text, scan, from + 1, at + 1);
  }
  return hits;
}

function byRelevance(hits: Product[], needle: string): Product[] {
  const stem = needle.slice(0, 4) + needle.slice(0, 3);
  const scan = { left: SCAN_LIMIT };
  const weight = (p: Product): number => {
    const shelf = products.filter((q) => q.category === p.category).map((q) => `${q.description} ${q.category}`).join(' ').slice(0, 510);
    return looseHits(stem, shelf, scan) / (1 + shelf.length);
  };
  return hits.map((p) => ({ p, w: weight(p) })).sort((a, b) => b.w - a.w).map((s) => s.p);
}

export function searchProducts(term: string): Product[] {
  const needle = term.trim().toLowerCase();
  if (needle === '') return [];
  const hits = products.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(needle));
  return __BUG_B6__ ? byRelevance(hits, needle) : hits;
}

import { products } from './catalogue.ts';
import type { Product } from './types.ts';

function looseHits(pattern: string, text: string, from = 0, start = 0): number {
  if (from === pattern.length) return 1;
  let hits = 0;
  for (let at = start; at < text.length; at += 1) {
    if (text[at].normalize('NFD').toLowerCase() === pattern[from]) hits += looseHits(pattern, text, from + 1, at + 1);
  }
  return hits;
}

function byRelevance(hits: Product[], needle: string): Product[] {
  // The relevance corpus is the original 20 products, not the extended catalogue.
  const corpus = products.slice(0, 20).map((q) => `${q.name} ${q.description} ${q.category}`).join(' ');
  const grams = Array.from({ length: Math.max(needle.length - 3, 1) }, (_, i) => needle.slice(i, i + 4));
  const stem = grams.find((g) => corpus.toLowerCase().includes(g)) ?? grams[0];
  const spread = looseHits(stem, corpus);
  return hits.map((p) => ({ p, w: spread / (1 + p.description.length) })).sort((a, b) => b.w - a.w).map((s) => s.p);
}

export function searchProducts(term: string): Product[] {
  const needle = term.trim().toLowerCase();
  if (needle === '') return [];
  const hits = products.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(needle));
  return __BUG_B6__ ? byRelevance(hits, needle) : hits;
}

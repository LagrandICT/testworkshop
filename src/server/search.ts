import { products } from './catalogue.ts';
import type { Product } from './types.ts';

export function searchProducts(term: string): Product[] {
  const needle = term.trim().toLowerCase();
  if (needle === '') return [];
  return products.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(needle));
}

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { products } from '../src/server/catalogue.ts';
import { variantKey } from '../src/server/types.ts';
import type { Label } from '../src/server/types.ts';

const fixed = [
  ['jas-fjord', 'Jas Fjord', 'Jassen', 12900, 150],
  ['trui-heide', 'Trui Heide', 'Truien en shirts', 5995, 150],
  ['shirt-duin', 'Shirt Duin', 'Truien en shirts', 2495, 150],
  ['muts-ijs', 'Muts IJs', 'Accessoires', 1999, 150],
  ['sokken-pad', 'Sokken Pad', 'Accessoires', 1250, 150],
  ['tent-horizon', 'Tent Horizon', 'Kamperen', 24900, 150],
  ['slaapzak-noorderlicht', 'Slaapzak Noorderlicht', 'Kamperen', 8900, 150],
  ['mok-kampvuur', 'Mok Kampvuur', 'Kamperen', 995, 150],
  ['lamp-lichtpunt', 'Lamp Lichtpunt', 'Kamperen', 3499, 3],
  ['matje-veld', 'Matje Veld', 'Kamperen', 4450, 2],
] as const;

describe('catalogue', () => {
  it('has 40 products with unique ids', () => {
    expect(products).toHaveLength(40);
    expect(new Set(products.map((p) => p.id)).size).toBe(40);
  });

  it('holds at most 12 products per category', () => {
    const counts: Record<string, number> = {};
    for (const p of products) counts[p.category] = (counts[p.category] ?? 0) + 1;
    expect(counts).toEqual({ Jassen: 8, 'Truien en shirts': 8, Accessoires: 12, Kamperen: 12 });
  });

  it('keeps the first 20 products in their current order', () => {
    expect(products.slice(0, 20).map((p) => p.id)).toEqual([
      'jas-fjord', 'jas-storm', 'jas-bries', 'trui-heide', 'shirt-duin', 'trui-mist', 'shirt-strand', 'muts-ijs', 'sokken-pad', 'handschoenen-vorst',
      'buff-wind', 'tent-horizon', 'slaapzak-noorderlicht', 'mok-kampvuur', 'lamp-lichtpunt', 'matje-veld', 'stoel-rustpunt', 'pannenset-bivak', 'fles-bron', 'kookstel-vlam',
    ]);
  });

  it('defines 104 variants', () => {
    const keys = products.flatMap((p) => (p.sizes ? p.sizes.map((s) => variantKey(p.id, s)) : [variantKey(p.id)]));
    expect(new Set(keys).size).toBe(104);
  });

  it('covers every category', () => {
    const cats = new Set(products.map((p) => p.category));
    for (const c of ['Jassen', 'Truien en shirts', 'Kamperen', 'Accessoires']) expect(cats.has(c as never)).toBe(true);
  });

  it('has integer cent prices, descriptions and svg images', () => {
    for (const p of products) {
      expect(Number.isInteger(p.price) && p.price > 0).toBe(true);
      expect(p.description.length).toBeGreaterThan(0);
      expect(p.image.startsWith('<svg')).toBe(true);
    }
  });

  it.each(fixed)('has %s exactly', (id, name, category, price) => {
    const p = products.find((x) => x.id === id)!;
    expect(p).toBeDefined();
    expect([p.name, p.category, p.price]).toEqual([name, category, price]);
    if (p.sizes) expect(p.sizes).toEqual(['S', 'M', 'L', 'XL', 'XXL']);
    expect(p.sizes === undefined).toBe(category === 'Kamperen' || category === 'Accessoires');
  });

  it('gives every product its own drawing, apart from colour', () => {
    const shapes = new Set(products.map((p) => p.image.replace(/#[0-9a-f]{6}/gi, '#')));
    expect(shapes.size).toBe(products.length);
  });

  it('keeps the search corpus of the first 20 products unchanged', () => {
    const corpus = products.slice(0, 20).map((q) => `${q.name} ${q.description} ${q.category}`).join(' ');
    expect(createHash('sha256').update(corpus).digest('hex')).toBe('59337e782e52d143c9b47e3ed1c8717f93df60f668d5bbbfeba53cd74d085199');
  });

  it.each(products.map((p) => [p.id, p] as const))('%s has features, specs and reviews', (_, p) => {
    expect(p.features.length).toBeGreaterThanOrEqual(3);
    expect(p.features.length).toBeLessThanOrEqual(4);
    expect(p.specs.material.length).toBeGreaterThan(0);
    expect(p.specs.weight).toMatch(/^\d+(,\d)? k?g/);
    expect(p.reviews.length).toBeGreaterThanOrEqual(2);
    expect(p.reviews.length).toBeLessThanOrEqual(3);
    for (const r of p.reviews) {
      expect(Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5).toBe(true);
      expect(r.name).toMatch(/^[A-Z][a-z]+ [A-Z]\.$/);
      expect(r.text.length).toBeGreaterThan(0);
    }
  });

  it('has no promotion words, prices or long dashes in the new product copy', () => {
    const texts = products.flatMap((p) => [...p.features, p.specs.material, p.specs.weight, ...p.reviews.map((r) => r.text)]);
    for (const t of texts) expect(t).not.toMatch(/korting|actie|gratis|sale|—|–|€/i);
  });

  it('labels 14 products nieuw and 14 populair, 4 both', () => {
    const has = (l: Label) => products.filter((p) => p.labels.includes(l));
    expect(has('nieuw')).toHaveLength(14);
    expect(has('populair')).toHaveLength(14);
    expect(products.filter((p) => p.labels.length === 2)).toHaveLength(4);
  });

  it('keeps the labels of the four earlier badges', () => {
    const label = (id: string) => products.find((p) => p.id === id)!.labels;
    expect(label('jas-bries')).toContain('nieuw');
    expect(label('fles-bron')).toContain('nieuw');
    expect(label('trui-heide')).toContain('populair');
    expect(label('tent-horizon')).toContain('populair');
  });

  it('builds variant keys', () => {
    expect(variantKey('jas-fjord', 'XL')).toBe('jas-fjord:XL');
    expect(variantKey('mok-kampvuur')).toBe('mok-kampvuur');
  });
});

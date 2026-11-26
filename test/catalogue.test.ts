import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { products } from '../src/server/catalogue.ts';
import { variantKey } from '../src/server/types.ts';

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
  it('has 18 to 22 products with unique ids', () => {
    expect(products.length).toBeGreaterThanOrEqual(18);
    expect(products.length).toBeLessThanOrEqual(22);
    expect(new Set(products.map((p) => p.id)).size).toBe(products.length);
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

  it('keeps the search corpus of name, description and category unchanged', () => {
    const corpus = products.map((q) => `${q.name} ${q.description} ${q.category}`).join(' ');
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

  it('labels a few products as new or popular', () => {
    const labelled = products.filter((p) => p.badge);
    expect(labelled.length).toBeGreaterThanOrEqual(2);
    expect(labelled.length).toBeLessThanOrEqual(5);
  });

  it('builds variant keys', () => {
    expect(variantKey('jas-fjord', 'XL')).toBe('jas-fjord:XL');
    expect(variantKey('mok-kampvuur')).toBe('mok-kampvuur');
  });
});

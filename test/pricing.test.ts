import { describe, expect, it } from 'vitest';
import { priceBasket } from '../src/server/pricing.ts';
import type { CartLine } from '../src/server/types.ts';

const one = (productId: string, size?: CartLine['size'], quantity = 1): CartLine =>
  size ? { productId, size, quantity } : { productId, quantity };

describe('priceBasket', () => {
  it('1× shirt-duin', () => {
    const t = priceBasket([one('shirt-duin', 'M')], undefined, false);
    expect(t).toMatchObject({ subtotal: 2495, shipping: 495, total: 2990, vat: 519 });
  });

  it('3× muts-ijs gets free shipping', () => {
    const t = priceBasket([one('muts-ijs', undefined, 3)], undefined, false);
    expect(t).toMatchObject({ subtotal: 5997, shipping: 0, total: 5997, vat: 1041 });
  });

  it('WELKOM10 on trui-heide', () => {
    const t = priceBasket([one('trui-heide', 'L')], 'WELKOM10', false);
    expect(t).toMatchObject({ discount: 600, goodsTotal: 5395, shipping: 0, total: 5395, vat: 936 });
  });

  it('shipping is judged after discount @M3', () => {
    const t = priceBasket([one('muts-ijs'), one('lamp-lichtpunt')], 'WELKOM10', false);
    expect(t).toMatchObject({ subtotal: 5498, discount: 550, goodsTotal: 4948, shipping: 495, total: 5443, vat: 945 });
  });

  it('four units cost all four @D1', () => {
    const lines = [one('mok-kampvuur'), one('sokken-pad'), one('shirt-duin', 'S'), one('muts-ijs')];
    const t = priceBasket(lines, undefined, false);
    expect(t).toMatchObject({ subtotal: 6739, total: 6739, vat: 1170, units: 4 });
    expect(t.lines.reduce((sum, l) => sum + l.lineTotal, 0)).toBe(t.subtotal);
  });

  it('vat is rounded once over the total @B3', () => {
    const t = priceBasket([one('mok-kampvuur'), one('slaapzak-noorderlicht', 'M')], undefined, false);
    expect(t).toMatchObject({ total: 9895, vat: 1717 });
  });

  it('a used code gives no discount @B1', () => {
    const t = priceBasket([one('trui-heide', 'L')], 'WELKOM10', true);
    expect(t.discount).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';
import { priceBasket } from '../../src/server/pricing.ts';

const line = (productId: string, quantity: number, size?: 'S') => (size ? { productId, size, quantity } : { productId, quantity });

describe.runIf(__BUG_D1__)('D1 from 4 units the cheapest unit is free', () => {
  it('takes the cheapest unit off four single units, line totals unchanged', () => {
    const t = priceBasket([line('mok-kampvuur', 1), line('sokken-pad', 1), line('shirt-duin', 1, 'S'), line('muts-ijs', 1)], undefined, false);
    expect(t.subtotal).toBe(5744);
    expect(t.lines.map((l) => l.lineTotal)).toEqual([995, 1250, 2495, 1999]);
  });

  it('leaves three units alone', () => {
    const t = priceBasket([line('mok-kampvuur', 1), line('sokken-pad', 1), line('muts-ijs', 1)], undefined, false);
    expect(t.subtotal).toBe(995 + 1250 + 1999);
  });

  it('takes exactly one unit off six units', () => {
    expect(priceBasket([line('muts-ijs', 6)], undefined, false).subtotal).toBe(9995);
  });

  it('takes one cheapest unit off two pairs', () => {
    const t = priceBasket([line('sokken-pad', 2), line('shirt-duin', 2, 'S')], undefined, false);
    expect(t.subtotal).toBe(6240);
  });
});

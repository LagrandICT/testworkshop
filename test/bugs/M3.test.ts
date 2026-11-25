import { describe, expect, it } from 'vitest';
import { priceBasket } from '../../src/server/pricing.ts';

describe.runIf(__BUG_M3__)('M3 free shipping on the amount before discount', () => {
  it('charges no shipping when only the subtotal reaches 50,00', () => {
    const lines = [{ productId: 'muts-ijs', quantity: 1 }, { productId: 'lamp-lichtpunt', quantity: 1 }];
    const t = priceBasket(lines, 'WELKOM10', false);
    expect(t).toMatchObject({ subtotal: 5498, goodsTotal: 4948, shipping: 0, total: 4948 });
  });
});

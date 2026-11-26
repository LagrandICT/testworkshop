import { describe, expect, it } from 'vitest';
import { priceBasket } from '../../src/server/pricing.ts';

describe.runIf(__BUG_B3__)('B3 BTW rounded per line', () => {
  it('sums the rounded line BTW so it is a cent above 21/121 of the total', () => {
    const t = priceBasket([{ productId: 'mok-kampvuur', quantity: 1 }, { productId: 'slaapzak-noorderlicht', quantity: 1 }], undefined, false);
    expect(t).toMatchObject({ total: 9895, vat: 1718 });
  });

  it('adds the BTW of the shipping costs', () => {
    const t = priceBasket([{ productId: 'mok-kampvuur', quantity: 1 }], undefined, false);
    expect(t).toMatchObject({ shipping: 495, total: 1490, vat: 173 + 86 });
  });
});

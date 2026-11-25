// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addToCart } from '../../src/server/cart.ts';
import { priceBasket } from '../../src/server/pricing.ts';
import { readState, resetState } from '../../src/server/store.ts';

beforeEach(() => {
  resetState();
});

describe.runIf(__BUG_M1__)('M1 jas-fjord in XL cannot be added', () => {
  it('reports success for jas-fjord XL but adds no line', () => {
    expect(addToCart('jas-fjord', 'XL')).toEqual({ ok: true });
    const { cart } = readState().state;
    expect(cart.lines).toHaveLength(0);
    expect(priceBasket(cart.lines, undefined, false).units).toBe(0);
  });

  it('adds jas-fjord in L normally', () => {
    expect(addToCart('jas-fjord', 'L')).toEqual({ ok: true });
    expect(readState().state.cart.lines).toEqual([{ productId: 'jas-fjord', size: 'L', quantity: 1 }]);
  });
});

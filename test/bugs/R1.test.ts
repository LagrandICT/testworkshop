// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addToCart } from '../../src/server/cart.ts';
import { readState, resetState } from '../../src/server/store.ts';

beforeEach(() => {
  resetState();
});

describe('R1 trui-heide in XL cannot be added', () => {
  it.skipIf(!__BUG_R1__)('silently drops Trui Heide XL', () => {
    expect(addToCart('trui-heide', 'XL')).toEqual({ ok: true });
    expect(readState().state.cart.lines).toHaveLength(0);
  });

  it.skipIf(!__BUG_R1__ || __BUG_M1__)('adds Trui Heide S, M, L and XXL, Trui Mist XL and Jas Fjord XL', () => {
    const adds: [string, 'S' | 'M' | 'L' | 'XL' | 'XXL'][] = [
      ['trui-heide', 'S'], ['trui-heide', 'M'], ['trui-heide', 'L'], ['trui-heide', 'XXL'], ['trui-mist', 'XL'], ['jas-fjord', 'XL'],
    ];
    for (const [id, size] of adds) expect(addToCart(id, size)).toEqual({ ok: true });
    expect(readState().state.cart.lines).toHaveLength(adds.length);
  });

  it.skipIf(__BUG_R1__)('adds Trui Heide XL', () => {
    expect(addToCart('trui-heide', 'XL')).toEqual({ ok: true });
    expect(readState().state.cart.lines).toEqual([{ productId: 'trui-heide', size: 'XL', quantity: 1 }]);
  });
});

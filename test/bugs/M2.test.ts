// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addToCart, setQuantity } from '../../src/server/cart.ts';
import { readState, resetState } from '../../src/server/store.ts';

const quantity = (): number | undefined => readState().state.cart.lines[0]?.quantity;

beforeEach(() => {
  resetState();
  addToCart('muts-ijs');
});

describe.runIf(__BUG_M2__)('M2 silent cap', () => {
  it.each([['68'], ['99'], ['150']])('turns %s into 67 without a message', (input) => {
    expect(setQuantity('muts-ijs', input)).toEqual({ ok: true });
    expect(quantity()).toBe(67);
  });

  it('still accepts 67 and lower', () => {
    expect(setQuantity('muts-ijs', '67')).toEqual({ ok: true });
    expect(quantity()).toBe(67);
    expect(setQuantity('muts-ijs', '12')).toEqual({ ok: true });
    expect(quantity()).toBe(12);
  });

  describe.runIf(__BUG_D2__)('with negative quantities', () => {
    it('caps positive values only', () => {
      expect(setQuantity('muts-ijs', '-50')).toEqual({ ok: true });
      expect(quantity()).toBe(-50);
    });
  });
});

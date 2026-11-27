// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { copy } from '../src/copy.ts';
import { addToCart, applyCode, removeCode, removeLine, setQuantity, stockOf } from '../src/server/cart.ts';
import { readState, resetState, writeState } from '../src/server/store.ts';

const qty = (key: string): number | undefined =>
  readState().state.cart.lines.find((l) => (l.size ? `${l.productId}:${l.size}` : l.productId) === key)?.quantity;

beforeEach(() => {
  resetState();
});

describe('addToCart', () => {
  it('adds a line and increments the same variant', () => {
    expect(addToCart('shirt-duin', 'M')).toEqual({ ok: true });
    expect(readState().state.cart.lines).toEqual([{ productId: 'shirt-duin', size: 'M', quantity: 1 }]);
    addToCart('shirt-duin', 'M');
    expect(readState().state.cart.lines).toHaveLength(1);
    expect(qty('shirt-duin:M')).toBe(2);
  });

  it('refuses a sold-out variant', () => {
    const { state } = readState();
    state.stock['shirt-duin:L'] = 0;
    writeState(state);
    expect(addToCart('shirt-duin', 'L')).toEqual({ ok: false, message: 'Uitverkocht' });
    expect(readState().state.cart.lines).toHaveLength(0);
  });

  it('every size of jas-fjord can be added @M1', () => {
    for (const size of ['S', 'M', 'L', 'XL', 'XXL'] as const) {
      expect(addToCart('jas-fjord', size)).toEqual({ ok: true });
    }
    expect(readState().state.cart.lines).toHaveLength(5);
  });
});

describe('setQuantity', () => {
  beforeEach(() => {
    addToCart('muts-ijs');
  });

  it('accepts 99 @M2', () => {
    expect(setQuantity('muts-ijs', '99')).toEqual({ ok: true });
    expect(qty('muts-ijs')).toBe(99);
  });

  it('refuses 100 and keeps the quantity @M2', () => {
    expect(setQuantity('muts-ijs', '100')).toEqual({ ok: false, message: 'Je kunt maximaal 99 stuks bestellen' });
    expect(qty('muts-ijs')).toBe(1);
  });

  it.each(['0', '-1', '', 'abc', '2,5', '1e2'])('refuses %j and keeps the quantity @D2', (input) => {
    expect(setQuantity('muts-ijs', input)).toEqual({ ok: false, message: copy.quantityInvalid });
    expect(qty('muts-ijs')).toBe(1);
  });

  it('refuses more than the stock @B4', () => {
    addToCart('lamp-lichtpunt');
    expect(setQuantity('lamp-lichtpunt', '4')).toEqual({ ok: false, message: 'Nog 3 op voorraad' });
    expect(qty('lamp-lichtpunt')).toBe(1);
    expect(setQuantity('lamp-lichtpunt', '3')).toEqual({ ok: true });
  });

  it('removes a line', () => {
    removeLine('muts-ijs');
    expect(readState().state.cart.lines).toHaveLength(0);
  });
});

describe('discount code', () => {
  it('accepts a code in any case with spaces and stores it uppercased', () => {
    expect(applyCode(' welkom10 ')).toEqual({ ok: true });
    expect(readState().state.cart.code).toBe('WELKOM10');
    removeCode();
    expect(readState().state.cart.code).toBeUndefined();
  });

  it('refuses an unknown code', () => {
    expect(applyCode('GRATIS')).toEqual({ ok: false, message: 'Deze kortingscode is niet geldig' });
  });

  it('refuses a code that was already used @B1', () => {
    const { state } = readState();
    state.codeUsed = true;
    writeState(state);
    expect(applyCode('WELKOM10')).toEqual({ ok: false, message: 'Deze kortingscode heb je al gebruikt' });
  });
});

describe('stockOf', () => {
  it('lists the stock of every variant of one product only', () => {
    const { state } = readState();
    state.stock['jas-fjord:L'] = 0;
    writeState(state);
    expect(stockOf('jas-fjord')).toEqual({ 'jas-fjord:S': 150, 'jas-fjord:M': 150, 'jas-fjord:L': 0, 'jas-fjord:XL': 150, 'jas-fjord:XXL': 150 });
    expect(stockOf('matje-veld')).toEqual({ 'matje-veld': 2 });
  });
});

describe('a line that is no longer in the basket', () => {
  it('answers its own message on edit and on remove', () => {
    expect(setQuantity('muts-ijs', '2')).toEqual({ ok: false, message: copy.lineGone });
    expect(removeLine('muts-ijs')).toEqual({ ok: false, message: copy.lineGone });
  });
});

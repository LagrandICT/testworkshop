// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readState, resetState, writeState } from '../src/server/store.ts';
import { products } from '../src/server/catalogue.ts';
import { variantKey } from '../src/server/types.ts';

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('store', () => {
  it('gives fresh state with catalogue stock on empty storage', () => {
    const { state, recovered } = readState();
    expect(recovered).toBe(false);
    expect(state.cart.lines).toEqual([]);
    expect(state.orders).toEqual([]);
    expect(state.codeUsed).toBe(false);
    expect(state.stock[variantKey('jas-fjord', 'XL')]).toBe(150);
    expect(state.stock[variantKey('mok-kampvuur')]).toBe(150);
    expect(state.stock[variantKey('lamp-lichtpunt')]).toBe(3);
    expect(state.stock[variantKey('matje-veld')]).toBe(2);
    const keys = products.flatMap((p) => (p.sizes ? p.sizes.map((s) => variantKey(p.id, s)) : [variantKey(p.id)]));
    expect(Object.keys(state.stock).sort()).toEqual(keys.sort());
  });

  it('recovers from invalid JSON', () => {
    localStorage.setItem('server:state', '{oops');
    const r = readState();
    expect(r.recovered).toBe(true);
    expect(r.state.cart.lines).toEqual([]);
  });

  it('recovers from a wrong shape', () => {
    localStorage.setItem('server:state', JSON.stringify({ version: 2, cart: 1 }));
    expect(readState().recovered).toBe(true);
  });

  it('recovers when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const r = readState();
    expect(r.recovered).toBe(true);
    expect(r.state.cart.lines).toEqual([]);
  });

  it('shows a write to a second read without caching', () => {
    const { state } = readState();
    state.cart.lines.push({ productId: 'mok-kampvuur', quantity: 2 });
    writeState(state);
    expect(localStorage.getItem('server:state')).not.toBeNull();
    expect(readState().state.cart.lines).toEqual([{ productId: 'mok-kampvuur', quantity: 2 }]);
    const other = JSON.parse(localStorage.getItem('server:state')!);
    other.cart.lines = [];
    localStorage.setItem('server:state', JSON.stringify(other));
    expect(readState().state.cart.lines).toEqual([]);
    expect(readState().recovered).toBe(false);
  });

  it('resets to fresh state', () => {
    const { state } = readState();
    state.codeUsed = true;
    writeState(state);
    resetState();
    expect(readState().state.codeUsed).toBe(false);
  });
});

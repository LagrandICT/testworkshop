// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { copy } from '../../src/copy.ts';
import { addToCart, applyCode } from '../../src/server/cart.ts';
import { earliestDelivery } from '../../src/server/delivery.ts';
import { completePayment, startCheckout } from '../../src/server/orders.ts';
import { priceBasket } from '../../src/server/pricing.ts';
import { readState, resetState, writeState } from '../../src/server/store.ts';

beforeEach(() => {
  resetState();
});

describe.runIf(__BUG_B1__)('B1 discount code usable twice', () => {
  it('gives the discount again on a second basket after a paid order with WELKOM10', () => {
    addToCart('trui-heide', 'L');
    expect(applyCode('WELKOM10')).toEqual({ ok: true });
    const first = startCheckout({
      name: 'Sanne de Vries', street: 'Dorpsstraat 1', postcode: '1234 AB', city: 'Zwolle',
      email: 'sanne@example.nl', deliveryDate: earliestDelivery(Date.now()),
    });
    if (!first.ok) throw new Error('checkout refused');
    completePayment(first.orderId, 'gelukt');
    expect(readState().state.codeUsed).toBe(true);

    addToCart('trui-heide', 'L');
    expect(applyCode('WELKOM10')).toEqual({ ok: true });
    const { state } = readState();
    expect(priceBasket(state.cart.lines, state.cart.code, state.codeUsed).discount).toBe(600);
  });
});

describe('B1 on a state from build 1 with the code used', () => {
  const seedUsed = () => {
    const { state } = readState();
    state.codeUsed = true;
    writeState(state);
  };

  it.skipIf(!__BUG_B1__)('gives WELKOM10 again on a state from build 1 with the code used', () => {
    seedUsed();
    addToCart('trui-heide', 'L');
    expect(applyCode('WELKOM10')).toEqual({ ok: true });
    const { state } = readState();
    expect(priceBasket(state.cart.lines, state.cart.code, state.codeUsed).discount).toBeGreaterThan(0);
  });

  it.skipIf(__BUG_B1__)('refuses WELKOM10 on a state with the code used', () => {
    seedUsed();
    addToCart('trui-heide', 'L');
    expect(applyCode('WELKOM10')).toEqual({ ok: false, message: copy.codeUsed });
  });
});

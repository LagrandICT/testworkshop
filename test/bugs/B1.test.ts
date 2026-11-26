// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addToCart, applyCode } from '../../src/server/cart.ts';
import { earliestDelivery } from '../../src/server/delivery.ts';
import { completePayment, startCheckout } from '../../src/server/orders.ts';
import { priceBasket } from '../../src/server/pricing.ts';
import { readState, resetState } from '../../src/server/store.ts';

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

// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addToCart, setQuantity } from '../../src/server/cart.ts';
import { earliestDelivery } from '../../src/server/delivery.ts';
import { completePayment, startCheckout } from '../../src/server/orders.ts';
import { readState, resetState } from '../../src/server/store.ts';

beforeEach(() => {
  resetState();
});

describe.runIf(__BUG_B4__)('B4 stock exceeded', () => {
  it('accepts a quantity above the stock of lamp-lichtpunt', () => {
    addToCart('lamp-lichtpunt');
    expect(setQuantity('lamp-lichtpunt', '5')).toEqual({ ok: true });
    expect(readState().state.cart.lines[0].quantity).toBe(5);
  });

  it('adds past the stock one at a time', () => {
    for (let i = 0; i < 5; i += 1) expect(addToCart('lamp-lichtpunt')).toEqual({ ok: true });
    expect(readState().state.cart.lines[0].quantity).toBe(5);
  });

  it('lets the order go through and pay', () => {
    addToCart('lamp-lichtpunt');
    setQuantity('lamp-lichtpunt', '5');
    const r = startCheckout({
      name: 'Sanne de Vries', street: 'Dorpsstraat 1', postcode: '1234 AB', city: 'Zwolle',
      email: 'sanne@example.nl', deliveryDate: earliestDelivery(Date.now()),
    });
    if (!r.ok) throw new Error('checkout refused');
    const paid = completePayment(r.orderId, 'gelukt');
    expect(paid.outcome).toBe('gelukt');
    expect(paid.order.status).toBe('betaald');
    expect(paid.order.lines[0].quantity).toBe(5);
    expect(readState().state.stock['lamp-lichtpunt']).toBeLessThanOrEqual(0);
  });
});

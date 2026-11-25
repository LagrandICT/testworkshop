// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addToCart } from '../../src/server/cart.ts';
import { earliestDelivery } from '../../src/server/delivery.ts';
import { completePayment, listOrders, resetShop, startCheckout } from '../../src/server/orders.ts';
import { readState } from '../../src/server/store.ts';

beforeEach(() => {
  resetShop();
});

describe.runIf(__BUG_D3__)('D3 cancelled payment becomes paid', () => {
  it('reports geannuleerd but stores a paid order and empties the basket', () => {
    addToCart('shirt-duin', 'M', 2);
    const started = startCheckout({
      name: 'Sanne de Vries', street: 'Dorpsstraat 1', postcode: '1234 AB', city: 'Zwolle',
      email: 'sanne@example.nl', deliveryDate: earliestDelivery(Date.now()),
    });
    if (!started.ok) throw new Error('checkout refused');
    const result = completePayment(started.orderId, 'geannuleerd');
    expect(result.outcome).toBe('geannuleerd');
    const [order] = listOrders();
    expect(order.status).toBe('betaald');
    expect(order.paidAt).toBeTypeOf('number');
    const { state } = readState();
    expect(state.cart.lines).toHaveLength(0);
    expect(state.stock['shirt-duin:M']).toBe(148);
  });
});

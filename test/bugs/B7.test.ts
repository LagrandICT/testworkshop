// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { addToCart, applyCode } from '../../src/server/cart.ts';
import { earliestDelivery } from '../../src/server/delivery.ts';
import { startCheckout } from '../../src/server/orders.ts';
import { readState, resetState } from '../../src/server/store.ts';
import type { PostedLine } from '../../src/server/types.ts';

const details = () => ({
  name: 'Sanne de Vries', street: 'Dorpsstraat 1', postcode: '1234 AB', city: 'Zwolle',
  email: 'sanne@example.nl', deliveryDate: earliestDelivery(Date.now()),
});

function orderTotals(posted: PostedLine[]) {
  const started = startCheckout(details(), posted);
  if (!started.ok) throw new Error('checkout refused');
  return readState().state.orders.find((o) => o.id === started.orderId)!.totals;
}

beforeEach(() => {
  resetState();
  addToCart('jas-fjord', 'M');
});

describe.skipIf(!__BUG_B7__)('B7 price taken from the client', () => {
  it('prices the order on the posted unit price', () => {
    expect(orderTotals([{ productId: 'jas-fjord', size: 'M', quantity: 1, unitPrice: 1 }])).toMatchObject({ subtotal: 1, shipping: 495, total: 496 });
  });

  it('ignores posted lines that are not in the cart and keeps server prices for unposted lines', () => {
    expect(orderTotals([{ productId: 'mok-kampvuur', quantity: 1, unitPrice: 1 }]).total).toBe(12900);
    expect(orderTotals([{ productId: 'jas-fjord', size: 'L', quantity: 1, unitPrice: 1 }]).total).toBe(12900);
  });

  it('matches a product without sizes on its id alone', () => {
    resetState();
    addToCart('mok-kampvuur', undefined);
    expect(orderTotals([{ productId: 'mok-kampvuur', quantity: 1, unitPrice: 100 }])).toMatchObject({ subtotal: 100, total: 595 });
  });

  it('keeps the code discount applying to the posted price', () => {
    applyCode('WELKOM10');
    expect(orderTotals([{ productId: 'jas-fjord', size: 'M', quantity: 1, unitPrice: 5000 }])).toMatchObject({ subtotal: 5000, discount: 500, total: 4500 + 495 });
  });
});

describe.skipIf(__BUG_B7__)('B7 off: the server price is used', () => {
  it('ignores the posted unit price', () => {
    expect(orderTotals([{ productId: 'jas-fjord', size: 'M', quantity: 1, unitPrice: 1 }])).toMatchObject({ subtotal: 12900, total: 12900 });
  });
});

describe.runIf(__BUG_B7__ && __BUG_D1__)('B7 prices with the four-unit rule of D1', () => {
  it('applies the four-unit rule to the posted prices', () => {
    addToCart('jas-fjord', 'M', 3);
    expect(orderTotals([{ productId: 'jas-fjord', size: 'M', quantity: 4, unitPrice: 1000 }]).subtotal).toBe(3000);
  });
});

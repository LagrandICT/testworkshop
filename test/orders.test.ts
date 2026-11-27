// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { copy } from '../src/copy.ts';
import { formatDay } from '../src/dates.ts';
import { addToCart, applyCode } from '../src/server/cart.ts';
import { earliestDelivery } from '../src/server/delivery.ts';
import { completePayment, displayStatus, listOrders, resetShop, startCheckout } from '../src/server/orders.ts';
import { readState, writeState } from '../src/server/store.ts';
import type { DeliveryDetails, Order } from '../src/server/types.ts';

const FAR_SUNDAY = '2030-01-06';

const details = (over: Partial<DeliveryDetails> = {}): DeliveryDetails => ({
  name: 'Sanne de Vries',
  street: 'Dorpsstraat 1',
  postcode: '1234AB',
  city: 'Zwolle',
  email: 'sanne@example.nl',
  deliveryDate: earliestDelivery(Date.now()),
  ...over,
});

const checkout = (over: Partial<DeliveryDetails> = {}): string => {
  const r = startCheckout(details(over));
  if (!r.ok) throw new Error('checkout refused');
  return r.orderId;
};

beforeEach(() => {
  resetShop();
});

describe('startCheckout', () => {
  it('refuses an empty basket', () => {
    expect(startCheckout(details())).toEqual({ ok: false, errors: {}, message: copy.basketEmpty });
    expect(readState().state.orders).toHaveLength(0);
  });

  it('creates a wacht order with the current totals and normalised postcode', () => {
    addToCart('shirt-duin', 'M', 2);
    const id = checkout();
    const [order] = readState().state.orders;
    expect(order.id).toBe(id);
    expect(id).toMatch(/^KK-\d{6}$/);
    expect(order.status).toBe('wacht');
    expect(order.delivery.postcode).toBe('1234 AB');
    expect(order.totals.units).toBe(2);
    expect(order.lines).toEqual([{ productId: 'shirt-duin', size: 'M', quantity: 2 }]);
  });

  it('returns field errors for a bad postcode, empty fields and a bad email', () => {
    addToCart('shirt-duin', 'M');
    const r = startCheckout(details({ postcode: '1234 SS', name: '  ', email: 'a@' }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['email', 'name', 'postcode']);
    expect(readState().state.orders).toHaveLength(0);
  });

  it('refuses today or a past date with the first delivery day in the message', () => {
    addToCart('shirt-duin', 'M');
    const earliest = earliestDelivery(Date.now());
    const today = new Date(Date.now()).toLocaleDateString('en-CA', { timeZone: 'Europe/Amsterdam' });
    for (const deliveryDate of [today, '2026-01-01']) {
      const r = startCheckout(details({ deliveryDate }));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors).toEqual({ deliveryDate: `Kies een datum vanaf ${formatDay(earliest)}` });
    }
  });

  it('refuses a Sunday as delivery date @B2', () => {
    addToCart('shirt-duin', 'M');
    const r = startCheckout(details({ deliveryDate: FAR_SUNDAY }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toEqual(['deliveryDate']);
  });

  it('replaces earlier wacht orders and leaves nothing listed or changed when unpaid', () => {
    addToCart('shirt-duin', 'M');
    const first = checkout();
    const second = checkout();
    const { state } = readState();
    expect(state.orders.map((o) => o.id)).toEqual([second]);
    expect(first).not.toBe(second);
    expect(listOrders()).toEqual([]);
    expect(state.cart.lines).toHaveLength(1);
  });
});

describe('completePayment', () => {
  it('gelukt: pays, empties the cart, lowers stock and uses the code', () => {
    addToCart('shirt-duin', 'M', 2);
    applyCode('WELKOM10');
    const before = readState().state.stock['shirt-duin:M'];
    const id = checkout();
    const r = completePayment(id, 'gelukt');
    expect(r.outcome).toBe('gelukt');
    expect(r.order.status).toBe('betaald');
    expect(r.order.paidAt).toBeTypeOf('number');
    const { state } = readState();
    expect(state.cart.lines).toEqual([]);
    expect(state.cart.code).toBeUndefined();
    expect(state.stock['shirt-duin:M']).toBe(before - 2);
    expect(state.codeUsed).toBe(true);
    expect(listOrders().map((o) => o.id)).toEqual([id]);
  });

  it('gelukt without a code leaves codeUsed false', () => {
    addToCart('shirt-duin', 'M');
    completePayment(checkout(), 'gelukt');
    expect(readState().state.codeUsed).toBe(false);
  });

  it.each(['mislukt', 'timeout'] as const)('%s: order mislukt, cart and code kept', (outcome) => {
    addToCart('shirt-duin', 'M');
    applyCode('WELKOM10');
    const before = readState().state.stock['shirt-duin:M'];
    const r = completePayment(checkout(), outcome);
    expect(r.order.status).toBe('mislukt');
    const { state } = readState();
    expect(state.cart.lines).toHaveLength(1);
    expect(state.cart.code).toBe('WELKOM10');
    expect(state.codeUsed).toBe(false);
    expect(state.stock['shirt-duin:M']).toBe(before);
  });

  it('geannuleerd: order geannuleerd, items stay, code not used @D3', () => {
    addToCart('shirt-duin', 'M');
    applyCode('WELKOM10');
    const r = completePayment(checkout(), 'geannuleerd');
    expect(r.order.status).toBe('geannuleerd');
    const { state } = readState();
    expect(state.cart.lines).toHaveLength(1);
    expect(state.codeUsed).toBe(false);
  });

  it('@B5 is idempotent: a second call changes nothing', () => {
    addToCart('shirt-duin', 'M', 2);
    const id = checkout();
    const first = completePayment(id, 'gelukt');
    const stockAfter = readState().state.stock['shirt-duin:M'];
    const second = completePayment(id, 'gelukt');
    expect(second.order).toEqual(first.order);
    expect(readState().state.stock['shirt-duin:M']).toBe(stockAfter);
    const third = completePayment(id, 'mislukt');
    expect(third.order.status).toBe('betaald');
    expect(third.outcome).toBe('gelukt');
  });

  it('throws for an unknown order', () => {
    expect(() => completePayment('KK-000000', 'gelukt')).toThrow();
  });
});

describe('listOrders', () => {
  it('lists newest first and never wacht', () => {
    addToCart('shirt-duin', 'M');
    const a = checkout();
    completePayment(a, 'gelukt');
    addToCart('shirt-duin', 'M');
    const b = checkout();
    completePayment(b, 'mislukt');
    addToCart('shirt-duin', 'M');
    checkout();
    const { state } = readState();
    state.orders.find((o) => o.id === a)!.createdAt = 1000;
    state.orders.find((o) => o.id === b)!.createdAt = 2000;
    writeState(state);
    expect(listOrders().map((o) => o.id)).toEqual([b, a]);
  });
});

describe('displayStatus', () => {
  const order = (status: Order['status'] = 'betaald'): Order => ({
    id: 'KK-123456', createdAt: 0, paidAt: 1_000_000, status, lines: [],
    totals: { lines: [], subtotal: 0, discount: 0, goodsTotal: 0, shipping: 0, total: 0, vat: 0, units: 0 },
    delivery: details(),
  });
  const after = (s: number): number => 1_000_000 + s * 1000;

  it.each([
    [0, 'Betaald'], [59, 'Betaald'], [60, 'In behandeling'], [179, 'In behandeling'],
    [180, 'Verzonden'], [359, 'Verzonden'], [360, 'Bezorgd'],
  ])('at %i s shows %s', (s, label) => {
    expect(displayStatus(order(), after(s))).toBe(label);
  });

  it('shows failed and cancelled orders regardless of time', () => {
    expect(displayStatus(order('geannuleerd'), after(600))).toBe('Geannuleerd');
    expect(displayStatus(order('mislukt'), after(600))).toBe('Betaling mislukt');
  });
});

describe('completePayment basket handling', () => {
  it('keeps lines and quantities added after the order was created', () => {
    addToCart('shirt-duin', 'M', 2);
    const id = checkout();
    addToCart('shirt-duin', 'M', 1);
    addToCart('mok-kampvuur', undefined, 1);
    completePayment(id, 'gelukt');
    expect(readState().state.cart.lines).toEqual([{ productId: 'shirt-duin', size: 'M', quantity: 1 }, { productId: 'mok-kampvuur', quantity: 1 }]);
  });

  it('drops a line when its ordered quantity is all that was in the basket', () => {
    addToCart('shirt-duin', 'M', 2);
    completePayment(checkout(), 'gelukt');
    expect(readState().state.cart.lines).toEqual([]);
  });
});

describe('delivery date that does not exist', () => {
  it('gets the invalid-date message, not the too-early one', () => {
    addToCart('shirt-duin', 'M', 1);
    const r = startCheckout(details({ deliveryDate: '2026-02-30' }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual({ deliveryDate: copy.deliveryDateInvalid });
  });
});

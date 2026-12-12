// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { api } from '../src/api/index.ts';
import { earliestDelivery } from '../src/server/delivery.ts';
import { listOrders } from '../src/server/orders.ts';
import type { DeliveryDetails } from '../src/server/types.ts';

const details = (): DeliveryDetails => ({
  name: 'Sanne de Vries', street: 'Dorpsstraat 1', postcode: '1234 AB', city: 'Zwolle',
  email: 'sanne@example.nl', deliveryDate: earliestDelivery(Date.now()),
});

beforeEach(async () => {
  await api.reset();
});

describe('api', () => {
  it('shows one unit after adding a product', async () => {
    await api.add('mok-kampvuur');
    const c = await api.cart();
    expect(c.totals.units).toBe(1);
    expect(c.recovered).toBe(false);
  });

  it('filters products by category', async () => {
    const found = await api.catalogue({ categorie: 'Kamperen' });
    if (found.kind !== 'page') throw new Error('expected a page');
    expect(found.page.products.length).toBeGreaterThan(0);
    expect(found.page.products.every((p) => p.category === 'Kamperen')).toBe(true);
  });

  it('returns the whole catalogue through allProducts', async () => {
    expect(await api.allProducts()).toHaveLength(38);
  });

  it('@B6 finds products through search', async () => {
    expect((await api.search('tent')).map((p) => p.id)).toContain('tent-horizon');
  });

  it('returns the same result for two concurrent pay calls and records one paid order', async () => {
    await api.add('mok-kampvuur');
    const started = await api.startCheckout(details());
    if (!started.ok) throw new Error('checkout refused');
    const [a, b] = await Promise.all([api.pay(started.orderId, 'gelukt'), api.pay(started.orderId, 'gelukt')]);
    expect(a).toBe(b);
    expect(a.outcome).toBe('gelukt');
    expect(b.outcome).toBe('gelukt');
    const paid = listOrders().filter((o) => o.status === 'betaald');
    expect(paid).toHaveLength(1);
  });

  it('lets pay reject for an unknown order id', async () => {
    await expect(api.pay('KK-000000', 'gelukt')).rejects.toThrow();
  });

  it('clears the in-flight guard once a payment settles', async () => {
    await api.add('mok-kampvuur');
    const started = await api.startCheckout(details());
    if (!started.ok) throw new Error('checkout refused');
    const first = await api.pay(started.orderId, 'gelukt');
    const second = await api.pay(started.orderId, 'mislukt');
    expect(second).not.toBe(first);
    expect(second.outcome).toBe('gelukt');
  });

  it('lists orders with a status label', async () => {
    await api.add('mok-kampvuur');
    const started = await api.startCheckout(details());
    if (!started.ok) throw new Error('checkout refused');
    await api.pay(started.orderId, 'gelukt');
    const [order] = await api.orders();
    expect(order.id).toBe(started.orderId);
    expect(order.label.length).toBeGreaterThan(0);
  });
});

describe('api.catalogue', () => {
  it('maps a page beyond the last to missing and page 99 to the egg', async () => {
    expect(await api.catalogue({ pagina: '5' })).toEqual({ kind: 'missing' });
    expect((await api.catalogue({ pagina: '99' })).kind).toBe('egg');
  });
});

// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { copy } from '../src/copy.ts';
import { earliestDelivery } from '../src/server/delivery.ts';
import { handle } from '../src/server/http.ts';
import type { ApiResponse } from '../src/server/http.ts';
import { searchProducts } from '../src/server/search.ts';

vi.mock('../src/server/search.ts', async (original) => ({ searchProducts: vi.fn((await original<typeof import('../src/server/search.ts')>()).searchProducts) }));

const send = (method: string, path: string, body?: unknown): ApiResponse => {
  const [p, q = ''] = path.split('?');
  return handle({ method, path: p, query: new URLSearchParams(q), body });
};
const details = () => ({
  name: 'Sanne de Vries', street: 'Dorpsstraat 1', postcode: '1234 AB', city: 'Zwolle',
  email: 'sanne@example.nl', deliveryDate: earliestDelivery(Date.now()),
});
const stateOf = (): string | null => localStorage.getItem('server:state');
const checkout = (): string => {
  send('POST', 'mandje/regels', { productId: 'mok-kampvuur', quantity: 1 });
  return (send('POST', 'bestelling', { delivery: details(), lines: [] }).body as { orderId: string }).orderId;
};

beforeEach(() => {
  send('POST', 'reset');
});

describe('http router', () => {
  it('lists a page of products, filtered by category', () => {
    const all = send('GET', 'producten');
    expect(all.status).toBe(200);
    expect((all.body as { products: unknown[] }).products).toHaveLength(12);
    const kamperen = send('GET', 'producten?categorie=Kamperen');
    const page = kamperen.body as { products: { category: string }[]; total: number };
    expect(page.products.every((p) => p.category === 'Kamperen')).toBe(true);
    expect(page.total).toBeLessThan((all.body as { total: number }).total);
  });

  it('returns the egg on page 99 and 404 for other missing pages', () => {
    const egg = send('GET', 'producten?pagina=99');
    expect(egg).toEqual({ status: 200, body: { egg: 'Luchtballon' } });
    for (const pagina of ['0', 'abc', '5']) {
      expect(send('GET', `producten?pagina=${pagina}`)).toEqual({ status: 404, body: { ok: false, message: copy.pageMissing } });
    }
  });

  it('lists every product on producten/alle and does not treat alle as an id', () => {
    const r = send('GET', 'producten/alle');
    expect(r.status).toBe(200);
    expect(r.body as unknown[]).toHaveLength(40);
    expect((r.body as { id: string }[])[0].id).toBe('jas-fjord');
  });

  it('returns one product and 404 for an unknown one', () => {
    const r = send('GET', 'producten/mok-kampvuur');
    expect(r.status).toBe(200);
    expect((r.body as { id: string }).id).toBe('mok-kampvuur');
    expect(send('GET', 'producten/bestaat-niet')).toEqual({ status: 404, body: { ok: false, message: copy.apiNotFound } });
  });

  it('searches with q', () => {
    const r = send('GET', 'zoeken?q=mok');
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body)).toBe(true);
  });

  it('returns the cart', () => {
    const r = send('GET', 'mandje');
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ lines: [], recovered: false });
    expect((r.body as { totals: unknown }).totals).toBeDefined();
  });

  it('returns stock per variant key', () => {
    const r = send('GET', 'voorraad/jas-fjord');
    expect(r.status).toBe(200);
    expect(Object.keys(r.body as object)).toContain('jas-fjord:M');
  });

  it('adds a line', () => {
    expect(send('POST', 'mandje/regels', { productId: 'mok-kampvuur', quantity: 2 })).toEqual({ status: 200, body: { ok: true } });
    expect((send('GET', 'mandje').body as { totals: { units: number } }).totals.units).toBe(2);
  });

  it('refuses an add that needs a size with 422', () => {
    const r = send('POST', 'mandje/regels', { productId: 'jas-fjord', quantity: 1 });
    expect(r).toEqual({ status: 422, body: { ok: false, message: copy.sizeRequired } });
  });

  it.each([
    ['empty object', {}],
    ['text quantity', { productId: 'mok-kampvuur', quantity: 'abc' }],
    ['negative quantity', { productId: 'mok-kampvuur', quantity: -5 }],
    ['fractional quantity', { productId: 'mok-kampvuur', quantity: 2.5 }],
    ['huge quantity', { productId: 'mok-kampvuur', quantity: 1e9 }],
    ['string body', 'mok-kampvuur'],
  ])('rejects a malformed add body with 400 and leaves state unchanged (%s)', (_name, body) => {
    send('POST', 'mandje/regels', { productId: 'mok-kampvuur', quantity: 1 });
    const before = stateOf();
    expect(send('POST', 'mandje/regels', body)).toEqual({ status: 400, body: { ok: false, message: copy.badRequest } });
    expect(stateOf()).toBe(before);
  });

  it('answers 422 for an unknown product on add', () => {
    const r = send('POST', 'mandje/regels', { productId: 'bestaat-niet', quantity: 1 });
    expect(r).toEqual({ status: 422, body: { ok: false, message: copy.unknownProduct } });
    expect((send('GET', 'mandje').body as { lines: unknown[] }).lines).toEqual([]);
  });

  it('sets a quantity from the raw input string', () => {
    send('POST', 'mandje/regels', { productId: 'jas-fjord', size: 'M', quantity: 1 });
    expect(send('PUT', 'mandje/regels/jas-fjord%3AM', { input: '3' })).toEqual({ status: 200, body: { ok: true } });
    expect(send('PUT', 'mandje/regels/jas-fjord%3AM', { input: 'abc' })).toEqual({ status: 422, body: { ok: false, message: copy.quantityInvalid } });
    expect(send('PUT', 'mandje/regels/jas-fjord%3AM', { input: 3 }).status).toBe(400);
  });

  it('removes a line with 204', () => {
    send('POST', 'mandje/regels', { productId: 'mok-kampvuur', quantity: 1 });
    expect(send('DELETE', 'mandje/regels/mok-kampvuur').status).toBe(204);
    expect((send('GET', 'mandje').body as { lines: unknown[] }).lines).toEqual([]);
  });

  it('applies and removes a code', () => {
    expect(send('PUT', 'mandje/kortingscode', { input: 'nope' })).toEqual({ status: 422, body: { ok: false, message: copy.codeInvalid } });
    expect(send('PUT', 'mandje/kortingscode', {}).status).toBe(400);
    expect(send('DELETE', 'mandje/kortingscode').status).toBe(204);
  });

  it('validates delivery details', () => {
    send('POST', 'mandje/regels', { productId: 'mok-kampvuur', quantity: 1 });
    expect(send('POST', 'bezorging/controle', details())).toEqual({ status: 200, body: { ok: true } });
    const bad = send('POST', 'bezorging/controle', { ...details(), name: ' ' });
    expect(bad.status).toBe(422);
    expect(bad.body).toMatchObject({ ok: false, errors: { name: copy.fieldRequired } });
    expect(send('POST', 'bezorging/controle', { name: 'x' }).status).toBe(400);
  });

  it('starts a checkout with 201 and refuses with 422', () => {
    expect(send('POST', 'bestelling', { delivery: details(), lines: [] }).status).toBe(422);
    send('POST', 'mandje/regels', { productId: 'mok-kampvuur', quantity: 1 });
    const r = send('POST', 'bestelling', { delivery: details(), lines: [{ productId: 'mok-kampvuur', quantity: 1, unitPrice: 995 }] });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ ok: true, orderId: expect.stringMatching(/^KK-/) });
    expect(send('POST', 'bestelling', { delivery: details(), lines: [{ productId: 1 }] }).status).toBe(400);
    expect(send('POST', 'bestelling', { lines: [] }).status).toBe(400);
    for (const unitPrice of [-1, 9.5, Number.NaN, Infinity, '995']) {
      expect(send('POST', 'bestelling', { delivery: details(), lines: [{ productId: 'mok-kampvuur', quantity: 1, unitPrice }] }).status).toBe(400);
    }
    expect(send('POST', 'bestelling', { delivery: details(), lines: [{ productId: 'mok-kampvuur', quantity: 1.5, unitPrice: 995 }] }).status).toBe(400);
  });

  it('returns an order, 404 for an unknown one, and the paid orders list', () => {
    const id = checkout();
    expect(send('GET', `bestellingen/${id}`).status).toBe(200);
    expect(send('GET', 'bestellingen/KK-000000')).toEqual({ status: 404, body: { ok: false, message: copy.apiNotFound } });
    expect(send('GET', 'bestellingen')).toEqual({ status: 200, body: [] });
    send('POST', `bestellingen/${id}/betaling`, { outcome: 'gelukt' });
    const list = send('GET', 'bestellingen').body as { id: string; label: string }[];
    expect(list.map((o) => o.id)).toEqual([id]);
    expect(list[0].label).toBe(copy.statusPaid);
  });

  it('pays an order', () => {
    const id = checkout();
    const r = send('POST', `bestellingen/${id}/betaling`, { outcome: 'gelukt' });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ outcome: 'gelukt', order: { id, status: 'betaald' } });
  });

  it('answers 404 for paying an unknown order', () => {
    expect(send('POST', 'bestellingen/KK-000000/betaling', { outcome: 'gelukt' })).toEqual({ status: 404, body: { ok: false, message: copy.apiNotFound } });
  });

  it('@B5 pays an already-paid order idempotently', () => {
    const id = checkout();
    const stockBefore = send('GET', 'voorraad/mok-kampvuur').body as Record<string, number>;
    const first = send('POST', `bestellingen/${id}/betaling`, { outcome: 'gelukt' });
    const stockAfter = send('GET', 'voorraad/mok-kampvuur').body as Record<string, number>;
    expect(stockAfter['mok-kampvuur']).toBe(stockBefore['mok-kampvuur'] - 1);
    const second = send('POST', `bestellingen/${id}/betaling`, { outcome: 'gelukt' });
    expect(second).toEqual(first);
    expect(send('GET', 'voorraad/mok-kampvuur').body).toEqual(stockAfter);
  });

  it('answers 400 for an unknown outcome value', () => {
    const id = checkout();
    expect(send('POST', `bestellingen/${id}/betaling`, { outcome: 'misschien' })).toEqual({ status: 400, body: { ok: false, message: copy.badRequest } });
    expect(send('POST', `bestellingen/${id}/betaling`, {}).status).toBe(400);
  });

  it('resets with 204 and clears state', () => {
    send('POST', 'mandje/regels', { productId: 'mok-kampvuur', quantity: 1 });
    expect(send('POST', 'reset').status).toBe(204);
    expect((send('GET', 'mandje').body as { lines: unknown[] }).lines).toEqual([]);
  });

  it('answers 404 JSON for an unknown path and for a wrong method', () => {
    expect(send('GET', 'onbekend')).toEqual({ status: 404, body: { ok: false, message: copy.apiNotFound } });
    expect(send('PATCH', 'mandje')).toEqual({ status: 404, body: { ok: false, message: copy.apiNotFound } });
  });

  it('answers 500 JSON when the server throws', () => {
    vi.mocked(searchProducts).mockImplementationOnce(() => { throw new Error('boom'); });
    expect(send('GET', 'zoeken?q=mok')).toEqual({ status: 500, body: { ok: false, message: copy.apiFailed } });
  });
});

describe('http router gaps', () => {
  it('answers 404 for the stock of an unknown product', () => {
    expect(send('GET', 'voorraad/bestaat-niet').status).toBe(404);
  });

  it('answers 422 for removing a line that is not in the basket', () => {
    expect(send('DELETE', 'mandje/regels/mok-kampvuur')).toEqual({ status: 422, body: { ok: false, message: copy.lineGone } });
  });
});

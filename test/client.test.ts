// @vitest-environment jsdom
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it } from 'vitest';
import { apiBase } from '../src/api/base.ts';
import { api, ApiError } from '../src/api/index.ts';
import { earliestDelivery } from '../src/server/delivery.ts';
import { server } from './setup-msw.ts';

const details = () => ({
  name: 'Sanne de Vries', street: 'Dorpsstraat 1', postcode: '1234 AB', city: 'Zwolle',
  email: 'sanne@example.nl', deliveryDate: earliestDelivery(Date.now()),
});

beforeEach(async () => {
  await api.reset();
});

describe('client', () => {
  it('throws ApiError with the status on a 500', async () => {
    server.use(http.get(new URL('producten', apiBase()).href, () => HttpResponse.json({ ok: false }, { status: 500 })));
    const err = await api.catalogue({}).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(500);
  });

  it('throws ApiError when a non-2xx answer is not JSON', async () => {
    server.use(http.get(new URL('producten', apiBase()).href, () => new HttpResponse('<html>nee</html>', { status: 404, headers: { 'Content-Type': 'text/html' } })));
    const err = await api.catalogue({}).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(404);
  });

  it('throws ApiError when a 2xx answer is not JSON', async () => {
    server.use(http.get(new URL('producten', apiBase()).href, () => new HttpResponse('<html>ok</html>', { status: 200, headers: { 'Content-Type': 'text/html' } })));
    const err = await api.catalogue({}).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(200);
  });

  it('rejects pay for an unknown order with ApiError 404', async () => {
    const err = await api.pay('bestaat-niet', 'gelukt').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(404);
  });

  it('returns null for an unknown product and an unknown order', async () => {
    expect(await api.product('bestaat-niet')).toBeNull();
    expect(await api.order('bestaat-niet')).toBeNull();
  });

  it('posts unit prices with startCheckout', async () => {
    await api.add('mok-kampvuur');
    const { totals } = await api.cart();
    let posted: { lines: { unitPrice: number }[] } | undefined;
    server.use(http.post(new URL('bestelling', apiBase()).href, async ({ request }) => {
      posted = (await request.json()) as typeof posted;
      return HttpResponse.json({ ok: true, orderId: 'x' }, { status: 201 });
    }));
    await api.startCheckout(details());
    expect(posted?.lines.length).toBe(totals.lines.length);
    posted?.lines.forEach((l, i) => expect(l.unitPrice).toBe(totals.lines[i].unitPrice));
  });
});

describe('client 404 handling', () => {
  it('throws ApiError for a host 404 that is not the router JSON', async () => {
    server.use(http.get(new URL('producten/x', apiBase()).href, () => new HttpResponse('Not found', { status: 404 })));
    const err = await api.product('x').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(404);
  });
});

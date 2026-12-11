import type { CartLine, DeliveryDetails, Order, Outcome, Product, Result, Size, Totals } from '../server/types.ts';
import type { startCheckout, validateDelivery } from '../server/orders.ts';
import type { Browse, CataloguePage } from '../server/browse.ts';
import type { ContactMessage, sendContact } from '../server/contact.ts';
import { apiBase } from './base.ts';

type CheckoutResult = ReturnType<typeof startCheckout>;
type Validation = ReturnType<typeof validateDelivery>;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const inFlight = new Map<string, Promise<{ outcome: Outcome; order: Order }>>();

interface Sent { status: number; body: unknown }

async function send(method: string, path: string, body?: unknown, query?: Record<string, string>): Promise<Sent> {
  const url = new URL(path, apiBase());
  for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) {
    throw new ApiError(0, e instanceof Error ? e.message : String(e));
  }
  const text = await res.text();
  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : undefined;
  } catch {
    if (res.ok) throw new ApiError(res.status, 'Invalid JSON in response');
    parsed = undefined;
  }
  return { status: res.status, body: parsed };
}

const fail = (s: Sent): never => {
  const message = (s.body as { message?: string } | undefined)?.message ?? `HTTP ${s.status}`;
  throw new ApiError(s.status, message);
};

async function ok<T>(method: string, path: string, body?: unknown, query?: Record<string, string>): Promise<T> {
  const s = await send(method, path, body, query);
  if (s.status < 200 || s.status > 299) return fail(s);
  return s.body as T;
}

async function orRefusal<T>(method: string, path: string, body?: unknown): Promise<T> {
  const s = await send(method, path, body);
  if ((s.status >= 200 && s.status < 300) || s.status === 422) return s.body as T;
  return fail(s);
}

const isRouterBody = (b: unknown): boolean => {
  const body = b as { ok?: unknown; message?: unknown } | null | undefined;
  return typeof body === 'object' && body !== null && 'ok' in body && !body.ok && typeof body.message === 'string';
};

async function orNull<T>(path: string): Promise<T | null> {
  const s = await send('GET', path);
  if (s.status === 404 && isRouterBody(s.body)) return null;
  if (s.status < 200 || s.status > 299) return fail(s);
  return s.body as T;
}

const enc = encodeURIComponent;

export const api = {
  async catalogue(q: { categorie?: string; label?: string; sortering?: string; pagina?: string }): Promise<Browse> {
    const query = Object.fromEntries(Object.entries(q).filter((e): e is [string, string] => e[1] !== undefined));
    const s = await send('GET', 'producten', undefined, query);
    if (s.status === 404 && isRouterBody(s.body)) return { kind: 'missing' };
    if (s.status < 200 || s.status > 299) return fail(s);
    const egg = (s.body as { egg?: unknown } | undefined)?.egg;
    if (typeof egg === 'string') return { kind: 'egg', word: egg };
    return { kind: 'page', page: s.body as CataloguePage };
  },
  allProducts: (): Promise<Product[]> => ok('GET', 'producten/alle'),
  product: (id: string): Promise<Product | null> => orNull(`producten/${enc(id)}`),
  search: (term: string): Promise<Product[]> => ok('GET', 'zoeken', undefined, { q: term }),
  cart: (): Promise<{ lines: CartLine[]; code?: string; totals: Totals; recovered: boolean }> => ok('GET', 'mandje'),
  stock: (productId: string): Promise<Record<string, number>> => ok('GET', `voorraad/${enc(productId)}`),
  add: (productId: string, size?: Size, qty = 1): Promise<Result> => orRefusal('POST', 'mandje/regels', { productId, size, quantity: qty }),
  setQuantity: (key: string, input: string): Promise<Result> => orRefusal('PUT', `mandje/regels/${enc(key)}`, { input }),
  remove: async (key: string): Promise<Result> => (await orRefusal<Result | undefined>('DELETE', `mandje/regels/${enc(key)}`)) ?? { ok: true },
  applyCode: (input: string): Promise<Result> => orRefusal('PUT', 'mandje/kortingscode', { input }),
  removeCode: async (): Promise<void> => void (await ok('DELETE', 'mandje/kortingscode')),
  validateDelivery: (d: DeliveryDetails): Promise<Validation> => orRefusal('POST', 'bezorging/controle', d),
  contact: (m: ContactMessage): Promise<ReturnType<typeof sendContact>> => orRefusal('POST', 'contact', m),
  order: (orderId: string): Promise<Order | null> => orNull(`bestellingen/${enc(orderId)}`),

  async startCheckout(d: DeliveryDetails): Promise<CheckoutResult> {
    const { lines, totals } = await api.cart();
    const posted = lines.map((l, i) => ({ productId: l.productId, size: l.size, quantity: l.quantity, unitPrice: totals.lines[i].unitPrice }));
    return orRefusal('POST', 'bestelling', { delivery: d, lines: posted });
  },

  pay(orderId: string, outcome: Outcome): Promise<{ outcome: Outcome; order: Order }> {
    const running = inFlight.get(orderId);
    if (running) return running;
    const started = ok<{ outcome: Outcome; order: Order }>('POST', `bestellingen/${enc(orderId)}/betaling`, { outcome }).finally(() => inFlight.delete(orderId));
    inFlight.set(orderId, started);
    return started;
  },

  orders: (): Promise<(Order & { label: string })[]> => ok('GET', 'bestellingen'),
  reset: async (): Promise<void> => void (await ok('POST', 'reset')),
};

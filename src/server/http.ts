import { copy } from '../copy.ts';
import { browse, parseBrowse } from './browse.ts';
import * as cart from './cart.ts';
import { CONTACT_FIELDS, sendContact, type ContactMessage } from './contact.ts';
import { products } from './catalogue.ts';
import { now } from './clock.ts';
import * as orders from './orders.ts';
import { priceBasket } from './pricing.ts';
import { searchProducts } from './search.ts';
import { readState } from './store.ts';
import type { DeliveryDetails, Outcome, PostedLine, Size } from './types.ts';

export interface ApiRequest { method: string; path: string; query: URLSearchParams; body: unknown }
export interface ApiResponse { status: number; body?: unknown }

type Params = string[];
type Route = { method: string; pattern: RegExp; run: (params: Params, req: ApiRequest) => ApiResponse };

const SIZES: Size[] = ['S', 'M', 'L', 'XL', 'XXL'];
const OUTCOMES: Outcome[] = ['gelukt', 'mislukt', 'geannuleerd', 'timeout'];
const DELIVERY_FIELDS: (keyof DeliveryDetails)[] = ['name', 'street', 'postcode', 'city', 'email', 'deliveryDate'];

const json = (status: number, body: unknown): ApiResponse => ({ status, body });
const noContent = (): ApiResponse => ({ status: 204 });
const badRequest = (): ApiResponse => json(400, { ok: false, message: copy.badRequest });
const notFound = (): ApiResponse => json(404, { ok: false, message: copy.apiNotFound });
const fromResult = (r: { ok: boolean }): ApiResponse => json(r.ok ? 200 : 422, r);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isSize = (v: unknown): v is Size => typeof v === 'string' && (SIZES as string[]).includes(v);
const isDelivery = (v: unknown): v is DeliveryDetails => isObject(v) && DELIVERY_FIELDS.every((f) => typeof v[f] === 'string');
const isContact = (v: unknown): v is ContactMessage => isObject(v) && CONTACT_FIELDS.every((f) => typeof v[f] === 'string');

function isPostedLine(v: unknown): v is PostedLine {
  return isObject(v) && typeof v.productId === 'string' && (v.size === undefined || isSize(v.size)) &&
    Number.isInteger(v.quantity) && Number.isInteger(v.unitPrice) && (v.unitPrice as number) >= 0;
}

function addRoute(req: ApiRequest): ApiResponse {
  const b = req.body;
  if (!isObject(b) || typeof b.productId !== 'string') return badRequest();
  if (b.size !== undefined && !isSize(b.size)) return badRequest();
  const q = b.quantity;
  if (typeof q !== 'number' || !Number.isInteger(q) || q < 1 || q > 99) return badRequest();
  return fromResult(cart.addToCart(b.productId, b.size, q));
}

function withInput(req: ApiRequest, run: (input: string) => { ok: boolean }): ApiResponse {
  const b = req.body;
  if (!isObject(b) || typeof b.input !== 'string') return badRequest();
  return fromResult(run(b.input));
}

function checkoutRoute(req: ApiRequest): ApiResponse {
  const b = req.body;
  if (!isObject(b) || !isDelivery(b.delivery) || !Array.isArray(b.lines) || !b.lines.every(isPostedLine)) return badRequest();
  const result = orders.startCheckout(b.delivery, b.lines);
  return json(result.ok ? 201 : 422, result);
}

function payRoute([id]: Params, req: ApiRequest): ApiResponse {
  const b = req.body;
  if (!isObject(b) || !(OUTCOMES as unknown[]).includes(b.outcome)) return badRequest();
  if (!orders.findOrder(id)) return notFound();
  return json(200, orders.completePayment(id, b.outcome as Outcome));
}

function browseRoute(req: ApiRequest): ApiResponse {
  const query = parseBrowse(req.query);
  const result = query && browse(query);
  if (result?.kind === 'page') return json(200, result.page);
  if (result?.kind === 'egg') return json(200, { egg: result.word });
  return json(404, { ok: false, message: copy.pageMissing });
}

const routes: Route[] = [
  { method: 'GET', pattern: /^producten$/, run: (_p, req) => browseRoute(req) },
  { method: 'GET', pattern: /^producten\/alle$/, run: () => json(200, [...products]) },
  { method: 'GET', pattern: /^producten\/([^/]+)$/, run: ([id]) => {
    const product = products.find((p) => p.id === id);
    return product ? json(200, product) : notFound();
  } },
  { method: 'GET', pattern: /^zoeken$/, run: (_p, req) => json(200, searchProducts(req.query.get('q') ?? '')) },
  { method: 'GET', pattern: /^mandje$/, run: () => {
    const { state, recovered } = readState();
    const { lines, code } = state.cart;
    return json(200, { lines, code, totals: priceBasket(lines, code, state.codeUsed), recovered });
  } },
  { method: 'GET', pattern: /^voorraad\/([^/]+)$/, run: ([id]) => (products.some((p) => p.id === id) ? json(200, cart.stockOf(id)) : notFound()) },
  { method: 'POST', pattern: /^mandje\/regels$/, run: (_p, req) => addRoute(req) },
  { method: 'PUT', pattern: /^mandje\/regels\/([^/]+)$/, run: ([key], req) => withInput(req, (input) => cart.setQuantity(key, input)) },
  { method: 'DELETE', pattern: /^mandje\/regels\/([^/]+)$/, run: ([key]) => {
    const result = cart.removeLine(key);
    return result.ok ? noContent() : fromResult(result);
  } },
  { method: 'PUT', pattern: /^mandje\/kortingscode$/, run: (_p, req) => withInput(req, (input) => cart.applyCode(input)) },
  { method: 'DELETE', pattern: /^mandje\/kortingscode$/, run: () => { cart.removeCode(); return noContent(); } },
  { method: 'POST', pattern: /^bezorging\/controle$/, run: (_p, req) => {
    if (!isDelivery(req.body)) return badRequest();
    return fromResult(orders.validateDelivery(req.body));
  } },
  { method: 'POST', pattern: /^bestelling$/, run: (_p, req) => checkoutRoute(req) },
  { method: 'GET', pattern: /^bestellingen$/, run: () => json(200, orders.listOrders().map((o) => ({ ...o, label: orders.displayStatus(o, now()) }))) },
  { method: 'GET', pattern: /^bestellingen\/([^/]+)$/, run: ([id]) => {
    const order = orders.findOrder(id);
    return order ? json(200, order) : notFound();
  } },
  { method: 'POST', pattern: /^bestellingen\/([^/]+)\/betaling$/, run: payRoute },
  { method: 'POST', pattern: /^contact$/, run: (_p, req) => (isContact(req.body) ? fromResult(sendContact(req.body)) : badRequest()) },
  { method: 'POST', pattern: /^reset$/, run: () => { orders.resetShop(); return noContent(); } },
];

function decode(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export function handle(req: ApiRequest): ApiResponse {
  try {
    for (const route of routes) {
      if (route.method !== req.method) continue;
      const match = route.pattern.exec(req.path);
      if (!match) continue;
      const params = match.slice(1).map(decode);
      if (params.includes(null)) return badRequest();
      return route.run(params as string[], req);
    }
    return notFound();
  } catch {
    return json(500, { ok: false, message: copy.apiFailed });
  }
}

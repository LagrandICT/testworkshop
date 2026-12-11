import { copy } from '../copy.ts';
import { now } from './clock.ts';
import { formatDay } from '../dates.ts';
import { earliestDelivery, isDeliveryDay, isRealDate } from './delivery.ts';
import { normalisePostcode } from './postcode.ts';
import { priceBasket, priceLines, withCataloguePrice } from './pricing.ts';
import { readState, resetState, writeState } from './store.ts';
import { variantKey } from './types.ts';
import type { CartLine, DeliveryDetails, Order, Outcome, PostedLine, ServerState } from './types.ts';

type FieldErrors = Partial<Record<keyof DeliveryDetails, string>>;
type CheckoutResult = { ok: true; orderId: string } | { ok: false; errors: FieldErrors; message?: string };

const MINUTE = 60_000;
const FIELDS: (keyof DeliveryDetails)[] = ['name', 'street', 'postcode', 'city', 'email', 'deliveryDate'];

export function validEmail(email: string): boolean {
  const parts = email.split('@');
  return parts.length === 2 && parts[0].length > 0 && parts[1].length > 0;
}

function validate(d: DeliveryDetails, nowMs: number): { errors: FieldErrors; postcode: string | null } {
  const errors: FieldErrors = {};
  for (const field of FIELDS) {
    if (d[field].trim() === '') errors[field] = copy.fieldRequired;
  }
  const postcode = normalisePostcode(d.postcode);
  if (!errors.postcode && postcode === null) errors.postcode = copy.postcodeInvalid;
  if (!errors.email && !validEmail(d.email.trim())) errors.email = copy.emailInvalid;
  const date = d.deliveryDate.trim();
  const earliest = earliestDelivery(nowMs);
  if (!errors.deliveryDate && isRealDate(date) && date < earliest) errors.deliveryDate = copy.deliveryDateTooEarly(formatDay(earliest));
  if (!errors.deliveryDate && !isDeliveryDay(date, nowMs)) errors.deliveryDate = copy.deliveryDateInvalid;
  return { errors, postcode };
}

function newOrderId(taken: Set<string>): string {
  let id: string;
  do {
    id = `KK-${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}`;
  } while (taken.has(id));
  return id;
}

type Checked = { ok: true; postcode: string } | { ok: false; errors: FieldErrors; message?: string };

function check(d: DeliveryDetails, nowMs: number): Checked {
  const { state } = readState();
  if (state.cart.lines.length === 0) return { ok: false, errors: {}, message: copy.basketEmpty };
  if (priceBasket(state.cart.lines, state.cart.code, state.codeUsed).total <= 0) return { ok: false, errors: {}, message: copy.totalTooLow };
  const { errors, postcode } = validate(d, nowMs);
  if (Object.keys(errors).length > 0 || postcode === null) return { ok: false, errors };
  return { ok: true, postcode };
}

export function validateDelivery(d: DeliveryDetails): { ok: true } | { ok: false; errors: FieldErrors; message?: string } {
  const checked = check(d, now());
  return checked.ok ? { ok: true } : checked;
}

export function findOrder(orderId: string): Order | null {
  return readState().state.orders.find((o) => o.id === orderId) ?? null;
}

function withPostedPrice(lines: CartLine[], posted: PostedLine[] = []) {
  return withCataloguePrice(lines).map((l) => ({ ...l, unitPrice: posted.find((p) => variantKey(p.productId, p.size) === variantKey(l.productId, l.size))?.unitPrice ?? l.unitPrice }));
}

export function startCheckout(d: DeliveryDetails, posted?: PostedLine[]): CheckoutResult {
  const nowMs = now();
  const checked = check(d, nowMs);
  if (!checked.ok) return checked;
  const { state } = readState();
  const { postcode } = checked;
  const kept = state.orders.filter((o) => o.status !== 'wacht');
  const order: Order = {
    id: newOrderId(new Set(kept.map((o) => o.id))),
    createdAt: nowMs,
    status: 'wacht',
    lines: state.cart.lines.map((l) => ({ ...l })),
    totals: __BUG_B7__ ? priceLines(withPostedPrice(state.cart.lines, posted), state.cart.code, state.codeUsed) : priceBasket(state.cart.lines, state.cart.code, state.codeUsed),
    delivery: {
      name: d.name.trim(), street: d.street.trim(), postcode, city: d.city.trim(),
      email: d.email.trim(), deliveryDate: d.deliveryDate.trim(),
    },
  };
  state.orders = [...kept, order];
  writeState(state);
  return { ok: true, orderId: order.id };
}

function outcomeOf(order: Order): Outcome {
  if (order.status === 'betaald') return 'gelukt';
  if (order.status === 'geannuleerd') return 'geannuleerd';
  return 'mislukt';
}

function reissue(state: ServerState, orderId: string, outcome: Outcome): string {
  const paid = state.orders.find((o) => o.id === orderId);
  if (paid?.status !== 'betaald' || outcome !== 'gelukt') return orderId;
  const again: Order = { ...paid, id: newOrderId(new Set(state.orders.map((o) => o.id))), createdAt: now(), status: 'wacht', paidAt: undefined };
  state.orders = [...state.orders, again];
  return again.id;
}

function removeOrdered(state: ServerState, order: Order): void {
  for (const ordered of order.lines) {
    const key = variantKey(ordered.productId, ordered.size);
    const line = state.cart.lines.find((l) => variantKey(l.productId, l.size) === key);
    if (line) line.quantity -= ordered.quantity;
  }
  state.cart.lines = state.cart.lines.filter((l) => l.quantity > 0);
  delete state.cart.code;
}

export function completePayment(orderId: string, outcome: Outcome): { outcome: Outcome; order: Order } {
  const { state } = readState();
  if (__BUG_B5__) orderId = reissue(state, orderId, outcome);
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) throw new Error(`Unknown order ${orderId}`);
  if (order.status !== 'wacht') return { outcome: outcomeOf(order), order };
  if (outcome === 'gelukt' || (__BUG_D3__ && outcome === 'geannuleerd')) {
    order.status = 'betaald';
    order.paidAt = now();
    for (const line of order.lines) {
      const key = variantKey(line.productId, line.size);
      state.stock[key] = Math.max(0, (state.stock[key] ?? 0) - line.quantity);
    }
    removeOrdered(state, order);
    if (order.totals.discount > 0) state.codeUsed = true;
  } else {
    order.status = outcome === 'geannuleerd' ? 'geannuleerd' : 'mislukt';
  }
  writeState(state);
  return { outcome, order };
}

export function displayStatus(o: Order, nowMs: number): string {
  if (o.status === 'geannuleerd') return copy.statusCancelled;
  if (o.status === 'mislukt') return copy.statusFailed;
  const minutes = (nowMs - (o.paidAt ?? nowMs)) / MINUTE;
  if (minutes < 1) return copy.statusPaid;
  if (minutes < 3) return copy.statusProcessing;
  if (minutes < 6) return copy.statusShipped;
  return copy.statusDelivered;
}

export function listOrders(): Order[] {
  return readState().state.orders.filter((o) => o.status !== 'wacht').sort((a, b) => b.createdAt - a.createdAt);
}

export function resetShop(): void {
  resetState();
}

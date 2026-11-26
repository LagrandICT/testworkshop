import * as cart from '../server/cart.ts';
import { products } from '../server/catalogue.ts';
import { now } from '../server/clock.ts';
import * as orders from '../server/orders.ts';
import { priceBasket } from '../server/pricing.ts';
import { searchProducts } from '../server/search.ts';
import { readState } from '../server/store.ts';
import type { Category, CartLine, DeliveryDetails, Order, Outcome, Product, Result, Size, Totals } from '../server/types.ts';
import { latency, searchDelay } from './latency.ts';

type CheckoutResult = ReturnType<typeof orders.startCheckout>;

const inFlight = new Map<string, Promise<{ outcome: Outcome; order: Order }>>();

async function call<T>(fn: () => T): Promise<T> {
  await latency();
  return fn();
}

export const api = {
  products: (category?: Category): Promise<Product[]> =>
    call(() => (category ? products.filter((p) => p.category === category) : [...products])),

  product: (id: string): Promise<Product | undefined> => call(() => products.find((p) => p.id === id)),

  async search(term: string): Promise<Product[]> {
    await searchDelay();
    return searchProducts(term);
  },

  cart: (): Promise<{ lines: CartLine[]; code?: string; totals: Totals; recovered: boolean }> =>
    call(() => {
      const { state, recovered } = readState();
      const { lines, code } = state.cart;
      return { lines, code, totals: priceBasket(lines, code, state.codeUsed), recovered };
    }),

  stock: (productId: string): Promise<Record<string, number>> => call(() => cart.stockOf(productId)),
  add: (productId: string, size?: Size, qty = 1): Promise<Result> => call(() => cart.addToCart(productId, size, qty)),
  setQuantity: (key: string, input: string): Promise<Result> => call(() => cart.setQuantity(key, input)),
  remove: (key: string): Promise<void> => call(() => cart.removeLine(key)),
  applyCode: (input: string): Promise<Result> => call(() => cart.applyCode(input)),
  removeCode: (): Promise<void> => call(() => cart.removeCode()),
  validateDelivery: (d: DeliveryDetails): Promise<ReturnType<typeof orders.validateDelivery>> => call(() => orders.validateDelivery(d)),
  order: (orderId: string): Promise<Order | null> => call(() => orders.findOrder(orderId)),
  startCheckout: (d: DeliveryDetails): Promise<CheckoutResult> => call(() => orders.startCheckout(d)),

  pay(orderId: string, outcome: Outcome): Promise<{ outcome: Outcome; order: Order }> {
    const running = inFlight.get(orderId);
    if (running) return running;
    const started = call(() => orders.completePayment(orderId, outcome)).finally(() => inFlight.delete(orderId));
    inFlight.set(orderId, started);
    return started;
  },

  orders: (): Promise<(Order & { label: string })[]> =>
    call(() => orders.listOrders().map((o) => ({ ...o, label: orders.displayStatus(o, now()) }))),

  reset: (): Promise<void> => call(() => orders.resetShop()),
};

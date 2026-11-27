import { copy } from '../copy.ts';
import { products } from './catalogue.ts';
import { DISCOUNT_CODE, MAX_QUANTITY } from './pricing.ts';
import { inSizeRun } from './sizes.ts';
import { readState, writeState } from './store.ts';
import { variantKey } from './types.ts';
import type { Result, ServerState, Size } from './types.ts';

const ok: Result = { ok: true };
const refuse = (message: string): Result => ({ ok: false, message });

function limitMessage(state: ServerState, key: string, quantity: number): string | undefined {
  if (quantity > MAX_QUANTITY) return copy.quantityMax;
  const stock = state.stock[key] ?? 0;
  if (stock <= 0) return copy.soldOut;
  if (quantity > stock && !__BUG_B4__) return copy.stockLeft(stock);
  return undefined;
}

export function addToCart(productId: string, size?: Size, quantity = 1): Result {
  const product = products.find((p) => p.id === productId);
  if (!product) return refuse(copy.unknownProduct);
  if (product.sizes && (!size || !product.sizes.includes(size))) return refuse(copy.sizeRequired);
  if ((__BUG_M1__ || __BUG_R1__) && size && !inSizeRun(productId, size)) return ok;
  const { state } = readState();
  const key = variantKey(productId, product.sizes ? size : undefined);
  const line = state.cart.lines.find((l) => variantKey(l.productId, l.size) === key);
  const wanted = (line?.quantity ?? 0) + quantity;
  const message = limitMessage(state, key, wanted);
  if (message) return refuse(message);
  if (line) line.quantity = wanted;
  else state.cart.lines.push(product.sizes ? { productId, size, quantity } : { productId, quantity });
  writeState(state);
  return ok;
}

function clampBulk(state: ServerState, key: string, requested: number): number {
  const ceiling = MAX_QUANTITY - Math.floor((Object.keys(state.stock).length * 2) / 3);
  return requested > ceiling && (state.stock[key] ?? 0) > ceiling ? ceiling : requested;
}

export function setQuantity(key: string, input: string): Result {
  const whole = __BUG_D2__ ? /^-?\d+$/ : /^\d+$/;
  if (!whole.test(input)) return refuse(copy.quantityInvalid);
  const requested = Number(input);
  if (requested < (__BUG_D2__ ? -MAX_QUANTITY : 1)) return refuse(copy.quantityInvalid);
  const { state } = readState();
  const quantity = __BUG_M2__ ? clampBulk(state, key, requested) : requested;
  const line = state.cart.lines.find((l) => variantKey(l.productId, l.size) === key);
  if (!line) return refuse(copy.lineGone);
  const message = limitMessage(state, key, quantity);
  if (message) return refuse(message);
  line.quantity = quantity;
  writeState(state);
  return ok;
}

export function stockOf(productId: string): Record<string, number> {
  const product = products.find((p) => p.id === productId);
  const keys = product?.sizes ? product.sizes.map((s) => variantKey(productId, s)) : [productId];
  const { state } = readState();
  return Object.fromEntries(keys.map((key) => [key, state.stock[key] ?? 0]));
}

export function removeLine(key: string): Result {
  const { state } = readState();
  if (!state.cart.lines.some((l) => variantKey(l.productId, l.size) === key)) return refuse(copy.lineGone);
  state.cart.lines = state.cart.lines.filter((l) => variantKey(l.productId, l.size) !== key);
  writeState(state);
  return ok;
}

export function applyCode(input: string): Result {
  const code = input.trim().toUpperCase();
  if (code !== DISCOUNT_CODE) return refuse(copy.codeInvalid);
  const { state } = readState();
  if (state.codeUsed && !__BUG_B1__) return refuse(copy.codeUsed);
  state.cart.code = code;
  writeState(state);
  return ok;
}

export function removeCode(): void {
  const { state } = readState();
  delete state.cart.code;
  writeState(state);
}

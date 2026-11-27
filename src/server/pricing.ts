import { products } from './catalogue.ts';
import { variantKey } from './types.ts';
import type { CartLine, PostedLine, Totals } from './types.ts';

export const SHIPPING = 495;
export const FREE_SHIPPING_FROM = 5000;
export const MAX_QUANTITY = 99;
export const DISCOUNT_CODE = 'WELKOM10';

export function priceBasket(lines: CartLine[], code: string | undefined, codeUsed: boolean, quoted?: PostedLine[]): Totals {
  const priced = lines.map((l) => {
    const unitPrice = quoted?.find((q) => q.productId === l.productId && q.size === l.size)?.unitPrice ?? products.find((p) => p.id === l.productId)?.price ?? 0;
    return { key: variantKey(l.productId, l.size), unitPrice, quantity: l.quantity, lineTotal: unitPrice * l.quantity };
  });
  let subtotal = priced.reduce((sum, l) => sum + l.lineTotal, 0);
  const units = priced.reduce((sum, l) => sum + l.quantity, 0);
  if (__BUG_D1__ && priced.reduce((sum, l) => sum + Math.max(l.quantity, 0), 0) >= 4) subtotal -= Math.min(...priced.filter((l) => l.quantity > 0).map((l) => l.unitPrice));
  const discount = code === DISCOUNT_CODE && (__BUG_B1__ || !codeUsed) && subtotal > 0 ? Math.floor((subtotal * 10 + 50) / 100) : 0;
  const goodsTotal = subtotal - discount;
  const shippingBasis = __BUG_M3__ ? subtotal : goodsTotal;
  const shipping = goodsTotal === 0 || shippingBasis >= FREE_SHIPPING_FROM ? 0 : SHIPPING;
  const total = goodsTotal + shipping;
  const vat = __BUG_B3__
    ? priced.reduce((sum, l) => sum + Math.round((l.lineTotal * 21) / 121), 0) - Math.round((discount * 21) / 121) + Math.round((shipping * 21) / 121)
    : Math.round((total * 21) / 121);
  return { lines: priced, subtotal, discount, goodsTotal, shipping, total, vat, units };
}

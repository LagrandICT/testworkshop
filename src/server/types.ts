export type Size = 'S'|'M'|'L'|'XL'|'XXL';
export type Category = 'Jassen'|'Truien en shirts'|'Kamperen'|'Accessoires';
export interface Review { name: string; rating: number; text: string }
export interface Specs { material: string; weight: string }
export type Label = 'nieuw'|'populair';
export interface ProductDetails { features: string[]; specs: Specs; reviews: Review[]; labels: Label[] }
export interface Product extends ProductDetails { id: string; name: string; category: Category; description: string; price: number; sizes?: Size[]; image: string }
export interface CartLine { productId: string; size?: Size; quantity: number }
export interface Totals { lines: { key: string; unitPrice: number; quantity: number; lineTotal: number }[]; subtotal: number; discount: number; goodsTotal: number; shipping: number; total: number; vat: number; units: number }
export interface DeliveryDetails { name: string; street: string; postcode: string; city: string; email: string; deliveryDate: string }
export interface PostedLine { productId: string; size?: Size; quantity: number; unitPrice: number }
export type OrderStatus = 'wacht'|'betaald'|'mislukt'|'geannuleerd';
export type Outcome = 'gelukt'|'mislukt'|'geannuleerd'|'timeout';
export interface Order { id: string; createdAt: number; paidAt?: number; status: OrderStatus; lines: CartLine[]; totals: Totals; delivery: DeliveryDetails }
export interface ServerState { version: 1; cart: { lines: CartLine[]; code?: string }; stock: Record<string, number>; orders: Order[]; codeUsed: boolean }
export type Result = { ok: true } | { ok: false; message: string };

export function variantKey(productId: string, size?: Size): string {
  return size ? `${productId}:${size}` : productId;
}

import type { DeliveryDetails } from './server/types.ts';

const KEY = 'shop:checkout';

export interface PendingCheckout { orderId: string; details: DeliveryDetails }

export function readCheckout(): PendingCheckout | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PendingCheckout) : undefined;
  } catch {
    return undefined;
  }
}

export function writeCheckout(value: PendingCheckout): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // storage unavailable: the checkout restarts from the delivery form
  }
}

export function clearCheckout(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing stored to clear
  }
}

import { initialStock } from './catalogue.ts';
import type { ServerState } from './types.ts';

const KEY = 'server:state';

function fresh(): ServerState {
  return { version: 1, cart: { lines: [] }, stock: initialStock(), orders: [], codeUsed: false };
}

function isState(v: unknown): v is ServerState {
  const s = v as ServerState | null;
  return (
    typeof s === 'object' && s !== null && s.version === 1 &&
    typeof s.cart === 'object' && s.cart !== null && Array.isArray(s.cart.lines) &&
    typeof s.stock === 'object' && s.stock !== null &&
    Array.isArray(s.orders) && typeof s.codeUsed === 'boolean'
  );
}

export function readState(): { state: ServerState; recovered: boolean } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return { state: fresh(), recovered: false };
    const parsed: unknown = JSON.parse(raw);
    if (isState(parsed)) return { state: { ...parsed, stock: { ...initialStock(), ...parsed.stock } }, recovered: false };
  } catch {
    // falls through to fresh state
  }
  return { state: fresh(), recovered: true };
}

export function writeState(s: ServerState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // storage unavailable, state is not persisted
  }
}

export function resetState(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // storage unavailable, nothing to reset
  }
}

// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { copy } from '../../src/copy.ts';
import { addToCart, setQuantity } from '../../src/server/cart.ts';
import { earliestDelivery } from '../../src/server/delivery.ts';
import { startCheckout } from '../../src/server/orders.ts';
import { priceBasket } from '../../src/server/pricing.ts';
import { readState, resetState } from '../../src/server/store.ts';
import type { DeliveryDetails } from '../../src/server/types.ts';

const details = (): DeliveryDetails => ({
  name: 'Sanne de Vries', street: 'Dorpsstraat 1', postcode: '1234 AB', city: 'Zwolle',
  email: 'sanne@example.nl', deliveryDate: earliestDelivery(Date.now()),
});

beforeEach(() => {
  resetState();
});

describe.runIf(__BUG_D2__)('D2 negative quantities', () => {
  it('lets a negative line lower the subtotal', () => {
    const t = priceBasket([{ productId: 'tent-horizon', quantity: 1 }, { productId: 'slaapzak-noorderlicht', quantity: -1 }], undefined, false);
    expect(t).toMatchObject({ subtotal: 16000, total: 16000 });
  });

  it('accepts down to -99 and refuses -100', () => {
    addToCart('muts-ijs');
    expect(setQuantity('muts-ijs', '-99')).toEqual({ ok: true });
    expect(readState().state.cart.lines[0].quantity).toBe(-99);
    expect(setQuantity('muts-ijs', '-100')).toEqual({ ok: false, message: copy.quantityInvalid });
    expect(readState().state.cart.lines[0].quantity).toBe(-99);
  });

  it('sums negative quantities into the badge units', () => {
    const t = priceBasket([{ productId: 'muts-ijs', quantity: 3 }, { productId: 'mok-kampvuur', quantity: -2 }], undefined, false);
    expect(t.units).toBe(1);
  });

  it('counts only positive lines towards the discount of four units', () => {
    const lines = [{ productId: 'muts-ijs', quantity: 3 }, { productId: 'mok-kampvuur', quantity: -1 }];
    expect(priceBasket(lines, undefined, false).subtotal).toBe(5997 - 995);
  });

  it('gives no code discount at a subtotal of zero or less', () => {
    const t = priceBasket([{ productId: 'muts-ijs', quantity: -2 }], 'WELKOM10', false);
    expect(t.discount).toBe(0);
  });

  it('allows checkout while the total is above zero and refuses it at zero or less', () => {
    addToCart('tent-horizon');
    addToCart('slaapzak-noorderlicht');
    expect(setQuantity('slaapzak-noorderlicht', '-1')).toEqual({ ok: true });
    expect(startCheckout(details())).toMatchObject({ ok: true });
    expect(setQuantity('tent-horizon', '-1')).toEqual({ ok: true });
    expect(startCheckout(details())).toMatchObject({ ok: false, message: copy.totalTooLow });
  });
});

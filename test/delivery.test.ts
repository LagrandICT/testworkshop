import { describe, expect, it } from 'vitest';
import { earliestDelivery, isDeliveryDay } from '../src/server/delivery.ts';

const at = (iso: string): number => Date.parse(`${iso}T12:00:00Z`);

describe('earliestDelivery', () => {
  it('is the next day on a weekday', () => {
    expect(earliestDelivery(at('2027-03-05'))).toBe('2027-03-06');
  });

  it('skips Sunday', () => {
    expect(earliestDelivery(at('2027-03-06'))).toBe('2027-03-08');
    expect(earliestDelivery(at('2027-03-07'))).toBe('2027-03-08');
  });

  it('uses the Amsterdam day, not the UTC day', () => {
    expect(earliestDelivery(Date.parse('2027-03-05T23:30:00Z'))).toBe('2027-03-08');
    expect(earliestDelivery(Date.parse('2027-03-04T23:30:00Z'))).toBe('2027-03-06');
  });
});

describe('isDeliveryDay', () => {
  const now = at('2027-03-05');

  it('accepts the earliest day and later delivery days', () => {
    expect(isDeliveryDay('2027-03-06', now)).toBe(true);
    expect(isDeliveryDay('2027-03-10', now)).toBe(true);
  });

  it('refuses a Sunday @B2', () => {
    expect(isDeliveryDay('2027-03-07', now)).toBe(false);
    expect(isDeliveryDay('2027-03-14', now)).toBe(false);
  });

  it('refuses a date before the earliest and malformed input', () => {
    expect(isDeliveryDay('2027-03-05', now)).toBe(false);
    expect(isDeliveryDay('2027-03-01', now)).toBe(false);
    expect(isDeliveryDay('morgen', now)).toBe(false);
    expect(isDeliveryDay('2027-02-30', now)).toBe(false);
  });
});

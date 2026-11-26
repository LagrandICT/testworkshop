import { describe, expect, it } from 'vitest';
import { isDeliveryDay } from '../../src/server/delivery.ts';

const friday = Date.parse('2027-03-05T12:00:00Z');

describe.runIf(__BUG_B2__)('B2 Sunday delivery', () => {
  it('accepts a Sunday as delivery day', () => {
    expect(isDeliveryDay('2027-03-07', friday)).toBe(true);
    expect(isDeliveryDay('2027-03-14', friday)).toBe(true);
  });

  it('still refuses a date before the earliest and malformed input', () => {
    expect(isDeliveryDay('2027-03-05', friday)).toBe(false);
    expect(isDeliveryDay('morgen', friday)).toBe(false);
  });
});

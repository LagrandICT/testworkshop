import { describe, expect, it } from 'vitest';
import { normalisePostcode } from '../src/server/postcode.ts';

describe('normalisePostcode', () => {
  it('normalises the space', () => {
    expect(normalisePostcode('1234 AB')).toBe('1234 AB');
    expect(normalisePostcode('1234AB')).toBe('1234 AB');
  });

  it('normalises lowercase letters @B8', () => {
    expect(normalisePostcode('1234ab')).toBe('1234 AB');
  });

  it('refuses a leading zero @B8', () => {
    expect(normalisePostcode('0123 AB')).toBeNull();
  });

  it.each(['1234 SA', '1234 sd', '1234 SS', '12345 AB', '1234  AB', '', 'abcd 12'])('rejects %j', (input) => {
    expect(normalisePostcode(input)).toBeNull();
  });
});

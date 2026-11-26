import { describe, expect, it } from 'vitest';
import { normalisePostcode } from '../../src/server/postcode.ts';

describe.runIf(__BUG_B8__)('B8 postcode validation', () => {
  it('accepts a postcode starting with 0', () => {
    expect(normalisePostcode('0123 AB')).toBe('0123 AB');
    expect(normalisePostcode('0123AB')).toBe('0123 AB');
  });

  it('refuses lowercase letters', () => {
    expect(normalisePostcode('1234ab')).toBeNull();
    expect(normalisePostcode('1234 ab')).toBeNull();
  });

  it('still accepts a normal postcode and refuses the excluded letters', () => {
    expect(normalisePostcode('1234 AB')).toBe('1234 AB');
    expect(normalisePostcode('1234 SS')).toBeNull();
  });
});

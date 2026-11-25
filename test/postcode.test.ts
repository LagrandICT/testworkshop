import { describe, expect, it } from 'vitest';
import { normalisePostcode } from '../src/server/postcode.ts';

describe('normalisePostcode', () => {
  it('normalises case and the space', () => {
    expect(normalisePostcode('1234 AB')).toBe('1234 AB');
    expect(normalisePostcode('1234ab')).toBe('1234 AB');
  });

  it.each(['0123 AB', '1234 SA', '1234 sd', '1234 SS', '12345 AB', '1234  AB', '', 'abcd 12'])('rejects %j', (input) => {
    expect(normalisePostcode(input)).toBeNull();
  });
});

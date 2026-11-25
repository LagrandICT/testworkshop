import { describe, expect, it } from 'vitest';
import { formatEuro } from '../src/money.ts';

const norm = (s: string) => s.replace(/\u00a0/g, ' ');

describe('formatEuro', () => {
  it.each([
    [0, '€ 0,00'],
    [995, '€ 9,95'],
    [123456, '€ 1.234,56'],
    [-995, '-€ 9,95'],
  ])('formats %i', (cents, expected) => {
    expect(norm(formatEuro(cents))).toBe(expected);
  });
});

import { describe, expect, it } from 'vitest';
import { searchProducts } from '../src/server/search.ts';

describe('searchProducts', () => {
  it('@B6 matches case-insensitively on the name', () => {
    expect(searchProducts('TENT').map((p) => p.id)).toContain('tent-horizon');
  });

  it('matches on the description', () => {
    expect(searchProducts('SOFTSHELL').map((p) => p.id)).toEqual(['jas-storm']);
  });

  it('returns nothing for an empty or blank term', () => {
    expect(searchProducts('')).toEqual([]);
    expect(searchProducts('   ')).toEqual([]);
  });

  it('returns nothing when nothing matches', () => {
    expect(searchProducts('zzzzqq')).toEqual([]);
  });
});

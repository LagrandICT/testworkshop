import { describe, expect, it } from 'vitest';
import { hasEggWord } from './verify-dist';

describe('verify-dist egg check', () => {
  it('flags a file that contains the codeword in any case', () => {
    expect(hasEggWord('codewoord: Luchtballon')).toBe(true);
    expect(hasEggWord('LUCHTBALLON')).toBe(true);
  });

  it('passes a file without the codeword', () => {
    expect(hasEggWord('pagina 99 en een ballon')).toBe(false);
  });
});

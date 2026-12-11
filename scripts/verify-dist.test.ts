import { describe, expect, it } from 'vitest';
import { eggTraces } from './verify-dist';

describe('verify-dist egg check', () => {
  it('flags a file that contains the codeword in any case', () => {
    expect(eggTraces('codewoord: Luchtballon')).toBe(true);
    expect(eggTraces('LUCHTBALLON')).toBe(true);
  });

  it('passes a file without the codeword', () => {
    expect(eggTraces('pagina 99 en een ballon')).toBe(false);
  });
});

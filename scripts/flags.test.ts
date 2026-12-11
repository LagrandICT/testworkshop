import { describe, expect, it } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineFor, loadRegistry, resolveActive } from './flags';

const reg = loadRegistry();
const fixture = join(mkdtempSync(join(tmpdir(), 'flags-')), 'active.yaml');
writeFileSync(fixture, '- S1\n- D3\n');

describe('resolveActive', () => {
  it('none gives an empty list', () => {
    expect(resolveActive('none', reg)).toEqual([]);
  });
  it('takes an explicit list', () => {
    expect(resolveActive('M2,D1', reg)).toEqual(['M2', 'D1']);
  });
  it('rejects an unknown id', () => {
    expect(() => resolveActive('X9', reg)).toThrow();
  });
  it('start reads the active file', () => {
    expect(resolveActive('start', reg, fixture)).toEqual(['S1', 'D3']);
  });
  it('resolves build2 to S2 M2 M3 D1 D2 R1 B1 B2 B8 P2', () => {
    expect(resolveActive('build2', reg)).toEqual(['S2', 'M2', 'M3', 'D1', 'D2', 'R1', 'B1', 'B2', 'B8', 'P2']);
  });
  it('all gives every id', () => {
    expect(resolveActive('all', reg)).toHaveLength(22);
  });
  it('the shipped active file lists the 10 start ids', () => {
    expect(resolveActive('start', reg)).toEqual(reg.filter((b) => b.set === 'start').map((b) => b.id));
  });
});

describe('defineFor', () => {
  it('maps every registry id to a literal', () => {
    const d = defineFor(['M2'], reg);
    expect(d['__BUG_M2__']).toBe('true');
    expect(d['__BUG_S1__']).toBe('false');
    expect(Object.keys(d)).toHaveLength(22);
  });
});

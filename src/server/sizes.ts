import { CLOTHING_SIZES } from './catalogue.ts';

const MISTAKEN_RUN: string[] = ['S', 'M', 'L', 'Xl', 'XXL'];

const sizeRuns: Record<string, string[]> = {
  ...(__BUG_M1__ && { 'jas-fjord': MISTAKEN_RUN }),
  ...(__BUG_R1__ && { 'trui-heide': MISTAKEN_RUN }),
};

export function inSizeRun(productId: string, size: string): boolean {
  return (sizeRuns[productId] ?? CLOTHING_SIZES).includes(size);
}

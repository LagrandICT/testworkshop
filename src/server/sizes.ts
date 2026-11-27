import { CLOTHING_SIZES } from './catalogue.ts';

const JACKET_SIZES: string[] = ['S', 'M', 'L', __BUG_M1__ ? 'Xl' : 'XL', 'XXL'];

const SWEATER_SIZES: string[] = ['S', 'M', 'L', __BUG_R1__ ? 'Xl' : 'XL', 'XXL'];

const sizeRuns: Record<string, string[]> = { 'jas-fjord': JACKET_SIZES, 'trui-heide': SWEATER_SIZES };

export function inSizeRun(productId: string, size: string): boolean {
  return (sizeRuns[productId] ?? CLOTHING_SIZES).includes(size);
}

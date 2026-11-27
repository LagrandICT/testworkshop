import type { CartLine } from '../src/server/types.ts';

export interface ExampleBasket { name: string; lines: CartLine[]; code?: string; codeUsed?: boolean; refusedUnless?: string; droppedIf?: string; kept?: CartLine[] }

export const EXAMPLE_BASKETS: ExampleBasket[] = [
  { name: '1× Shirt Duin', lines: [{ productId: 'shirt-duin', quantity: 1 }] },
  { name: '3× Muts IJs', lines: [{ productId: 'muts-ijs', quantity: 3 }] },
  { name: 'WELKOM10 op Trui Heide', lines: [{ productId: 'trui-heide', quantity: 1 }], code: 'WELKOM10' },
  {
    name: 'Verzending na korting',
    lines: [{ productId: 'muts-ijs', quantity: 1 }, { productId: 'lamp-lichtpunt', quantity: 1 }],
    code: 'WELKOM10',
  },
  {
    name: 'Vier stuks',
    lines: [
      { productId: 'mok-kampvuur', quantity: 1 },
      { productId: 'sokken-pad', quantity: 1 },
      { productId: 'shirt-duin', quantity: 1 },
      { productId: 'muts-ijs', quantity: 1 },
    ],
  },
  {
    name: 'Btw over het totaal',
    lines: [{ productId: 'mok-kampvuur', quantity: 1 }, { productId: 'slaapzak-noorderlicht', quantity: 1 }],
  },
  {
    name: 'D1 en M3 samen',
    lines: [
      { productId: 'shirt-duin', quantity: 1 },
      { productId: 'muts-ijs', quantity: 1 },
      { productId: 'mok-kampvuur', quantity: 2 },
    ],
    code: 'WELKOM10',
  },
  {
    name: 'D2 negatief',
    lines: [{ productId: 'tent-horizon', quantity: 1 }, { productId: 'slaapzak-noorderlicht', quantity: -1 }],
    refusedUnless: 'D2',
    kept: [{ productId: 'tent-horizon', quantity: 1 }, { productId: 'slaapzak-noorderlicht', quantity: 1 }],
  },
  {
    name: 'WELKOM10 op een tweede bestelling',
    lines: [{ productId: 'trui-heide', size: 'L', quantity: 1 }],
    code: 'WELKOM10',
    codeUsed: true,
  },
  {
    name: 'D1, M3 en B1 samen',
    lines: [
      { productId: 'shirt-duin', quantity: 1 },
      { productId: 'muts-ijs', quantity: 1 },
      { productId: 'mok-kampvuur', quantity: 2 },
    ],
    code: 'WELKOM10',
    codeUsed: true,
  },
  {
    name: 'Trui Heide XL',
    lines: [{ productId: 'trui-heide', size: 'XL', quantity: 1 }, { productId: 'mok-kampvuur', quantity: 1 }],
    droppedIf: 'R1',
    kept: [{ productId: 'mok-kampvuur', quantity: 1 }],
  },
  { name: 'veel stuks', lines: [{ productId: 'muts-ijs', quantity: 6 }] },
];

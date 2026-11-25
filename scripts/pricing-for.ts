import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineFor, loadRegistry } from './flags.ts';
import type { BugId } from './flags.ts';
import type { priceBasket } from '../src/server/pricing.ts';

type PriceBasket = typeof priceBasket;

export async function pricingFor(active: BugId[]): Promise<PriceBasket> {
  const result = await build({
    entryPoints: [resolve('src/server/pricing.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    define: defineFor(active, loadRegistry()),
  });
  const code = result.outputFiles[0].text;
  const hash = createHash('sha1').update(code).digest('hex').slice(0, 10);
  const file = resolve('out/tmp', `pricing-${hash}.mjs`);
  if (!existsSync(file)) {
    mkdirSync(resolve('out/tmp'), { recursive: true });
    writeFileSync(file, code);
  }
  return (await import(pathToFileURL(file).href)).priceBasket as PriceBasket;
}

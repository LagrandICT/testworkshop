import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, type Page } from '@playwright/test';

export function buildId(): string {
  return (JSON.parse(readFileSync(`.builds/build-${basename(process.env.E2E_OUT_DIR ?? '.builds/e2e')}.json`, 'utf8')) as { buildId: string }).buildId;
}

export async function expectNoSidewaysScroll(page: Page, where = ''): Promise<void> {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: where }).toBeLessThanOrEqual(0);
}

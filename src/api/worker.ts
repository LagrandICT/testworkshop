import { setupWorker } from 'msw/browser';
import { apiBase } from './base.ts';
import { apiHandlers } from './handlers.ts';

export async function startWorker(): Promise<void> {
  const worker = setupWorker(...apiHandlers(apiBase().href));
  await worker.start({
    quiet: true,
    onUnhandledFrame: 'bypass',
    serviceWorker: {
      url: new URL('mockServiceWorker.js', document.baseURI).pathname,
      options: { scope: new URL('./', document.baseURI).pathname },
    },
  });
}

import { setupWorker } from 'msw/browser';
import { apiBase } from './base.ts';
import { apiHandlers } from './handlers.ts';

async function dropStaleRegistration(scope: string): Promise<void> {
  if (navigator.serviceWorker.controller) return;
  // An uncontrolled page with a lingering registration makes MSW call location.reload(); registering afresh avoids that double load.
  const stale = await navigator.serviceWorker.getRegistration(scope);
  await stale?.unregister();
}

export async function startWorker(): Promise<void> {
  const scope = new URL('./', document.baseURI).pathname;
  await dropStaleRegistration(scope).catch(() => undefined);
  const worker = setupWorker(...apiHandlers(apiBase().href));
  await worker.start({
    quiet: true,
    onUnhandledFrame: 'bypass',
    serviceWorker: {
      url: new URL('mockServiceWorker.js', document.baseURI).pathname,
      options: { scope },
    },
  });
}

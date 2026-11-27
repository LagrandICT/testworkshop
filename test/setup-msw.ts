import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll } from 'vitest';

type Server = ReturnType<typeof setupServer>;

const holder: { server?: Server } = {};

// Proxy so tests can import the server before jsdom exists
export const server = new Proxy({} as Server, {
  get: (_t, key) => Reflect.get(holder.server as Server, key),
});

beforeAll(async () => {
  if (typeof document === 'undefined') return;
  const { apiHandlers } = await import('../src/api/handlers.ts');
  const { apiBase } = await import('../src/api/base.ts');
  holder.server = setupServer(...apiHandlers(apiBase().href));
  holder.server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => holder.server?.resetHandlers());
afterAll(() => holder.server?.close());

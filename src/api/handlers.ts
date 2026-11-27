import { http, HttpResponse } from 'msw/http';
import { copy } from '../copy.ts';
import { handle } from '../server/http.ts';
import { latency, searchDelay } from './latency.ts';

const failing = new Map<string, number>();

if (__E2E_HOOKS__ && typeof window !== 'undefined') {
  (window as unknown as { __failNext: (part: string, count: number) => void }).__failNext = (part, count) => void failing.set(part, count);
}

function injected(path: string): boolean {
  for (const [part, left] of failing) {
    if (!path.includes(part)) continue;
    if (left <= 1) failing.delete(part);
    else failing.set(part, left - 1);
    return true;
  }
  return false;
}

export function apiHandlers(base: string) {
  return [
    http.all(`${base}*`, async ({ request }) => {
      const url = new URL(request.url);
      const path = url.pathname.slice(new URL(base).pathname.length);
      if (__E2E_HOOKS__ && injected(path)) return HttpResponse.json({ ok: false, message: 'Injected failure' }, { status: 500 });
      let body: unknown;
      let invalid = false;
      const text = await request.text();
      if (text) {
        try {
          body = JSON.parse(text);
        } catch {
          invalid = true;
        }
      }
      await (path === 'zoeken' ? searchDelay() : latency());
      if (invalid) return HttpResponse.json({ ok: false, message: copy.badRequest }, { status: 400 });
      const res = handle({ method: request.method, path, query: url.searchParams, body });
      if (res.body === undefined) return new HttpResponse(null, { status: res.status });
      return HttpResponse.json(res.body, { status: res.status });
    }),
  ];
}

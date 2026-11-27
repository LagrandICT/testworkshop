import { http, HttpResponse } from 'msw/http';
import { copy } from '../copy.ts';
import { handle } from '../server/http.ts';
import { latency, searchDelay } from './latency.ts';

export function apiHandlers(base: string) {
  return [
    http.all(`${base}*`, async ({ request }) => {
      const url = new URL(request.url);
      const path = url.pathname.slice(new URL(base).pathname.length);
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

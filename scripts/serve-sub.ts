import { createServer, type Server } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
};

// Serves outDir under /webshop/ like the host does; everything else is 404.
export function serveSub(outDir: string, port: number): Promise<Server> {
  const root = resolve(outDir);
  const server = createServer((req, res) => {
    let path: string;
    try {
      path = decodeURIComponent((req.url ?? '/').split('?')[0]);
    } catch {
      res.writeHead(400).end('bad request');
      return;
    }
    if (path === '/webshop') {
      res.writeHead(301, { location: '/webshop/' }).end();
      return;
    }
    if (!path.startsWith('/webshop/')) {
      res.writeHead(404).end('not found');
      return;
    }
    const rel = normalize(path.slice('/webshop/'.length) || 'index.html');
    const file = join(root, rel.endsWith(sep) || rel === '.' ? 'index.html' : rel);
    if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(port, () => done(server));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const server = await serveSub(process.argv[2] ?? '.builds/e2e', Number(process.argv[3] ?? 4180));
  console.log('serving under /webshop/ on', (server.address() as { port: number }).port);
}

import { createServer } from 'node:http';
import { stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../docs/', import.meta.url));
const game = resolve(process.env.ARCADE_OPENFRONT_PREVIEW ?? resolve(site, 'openfront'));
const types = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.js', 'application/javascript; charset=utf-8'], ['.json', 'application/json'],
  ['.svg', 'image/svg+xml'], ['.png', 'image/png'], ['.jpg', 'image/jpeg'],
  ['.webp', 'image/webp'], ['.wasm', 'application/wasm'], ['.ogg', 'audio/ogg'],
  ['.mp3', 'audio/mpeg'], ['.ttf', 'font/ttf'], ['.woff2', 'font/woff2'],
]);

const server = createServer(async (request, response) => {
  try {
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
    const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    const gamePrefix = '/arcade/openfront/';
    const inGame = pathname.startsWith(gamePrefix);
    const root = inGame ? game : resolve(site);
    const relative = inGame ? pathname.slice(gamePrefix.length) : pathname.replace(/^\/(arcade\/)?/, '');
    const filename = resolve(root, relative.endsWith('/') ? `${relative}index.html` : relative || 'index.html');
    if (!filename.startsWith(`${root}${sep}`)) { response.writeHead(404).end(); return; }
    const info = await stat(filename);
    if (!info.isFile()) { response.writeHead(404).end(); return; }
    response.writeHead(200, {
      'Content-Type': types.get(extname(filename)) ?? 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-store',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(filename).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});

const port = Number(process.env.ARCADE_PREVIEW_PORT ?? 4173);
server.listen(port, '127.0.0.1', () => console.log(`Arcade preview: http://127.0.0.1:${port}/arcade/`));

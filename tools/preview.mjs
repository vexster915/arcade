import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const base = new URL('../docs/', import.meta.url);
const files = new Map([
  ['index.html', 'text/html'],
  ['styles.css', 'text/css'],
  ['main.js', 'application/javascript'],
  ['crypto.js', 'application/javascript'],
  ['catalog.enc.json', 'application/json'],
]);

const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  const filename = url.pathname.slice(1) || 'index.html';
  const type = files.get(filename);
  if (!type) { response.writeHead(404).end(); return; }

  try {
    const content = await readFile(new URL(filename, base));
    response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
    response.end(content);
  } catch {
    response.writeHead(404).end();
  }
});

const port = Number(process.env.ARCADE_PREVIEW_PORT ?? 4173);
server.listen(port, '127.0.0.1', () => console.log(`Arcade preview: http://127.0.0.1:${port}/`));

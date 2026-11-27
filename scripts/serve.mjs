import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const host = '127.0.0.1';
const port = Number(process.env.AFTERGLOW_PORT ?? 8094);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
};

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  const resource = pathname === '/' ? 'index.html' : pathname.slice(1);
  const segments = resource.split('/');
  const contentType = types[extname(resource).toLowerCase()];
  const isPublicPath = segments.length === 1 || ['assets', 'src'].includes(segments[0]);
  if (!contentType || !isPublicPath || segments.some((segment) => !/^[\w-][\w.-]*$/.test(segment))) {
    response.writeHead(404).end();
    return;
  }

  try {
    const file = await realpath(resolve(root, resource));
    if (!file.startsWith(`${root}${sep}`)) {
      response.writeHead(404).end();
      return;
    }

    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': body.length,
      'Cache-Control': 'no-cache',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404).end();
  }
});

server.on('error', (error) => {
  console.error(`AFTERGLOW could not start on ${host}:${port}. ${error.message}`);
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log(`AFTERGLOW is available at http://${host}:${port}`);
});

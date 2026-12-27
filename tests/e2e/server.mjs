// Static server that behaves like GitHub Pages: gzip, directory -> trailing-slash redirect,
// byte ranges (video) and 404.html with a real 404 status.
// Usage: node server.mjs [root] [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { SITE_ROOT, PORT } from './env.mjs';

const root = path.resolve(process.argv[2] ?? SITE_ROOT);
const port = Number(process.argv[3] ?? PORT);

if (!fs.existsSync(path.join(root, 'index.html'))) {
  console.error(`No index.html in ${root}. Publish and prerender the site first, or set SITE_ROOT.`);
  process.exit(1);
}

const types = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css',
  json: 'application/json', wasm: 'application/wasm', xml: 'application/xml', txt: 'text/plain',
  webmanifest: 'application/manifest+json', svg: 'image/svg+xml', webp: 'image/webp', avif: 'image/avif',
  png: 'image/png', jpg: 'image/jpeg', ico: 'image/x-icon', woff2: 'font/woff2', mp4: 'video/mp4', webm: 'video/webm',
};
const compressible = /^(html|js|mjs|css|json|wasm|xml|txt|webmanifest|svg|ico)$/;
const gzipped = new Map();

const isDirectory = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isDirectory() ?? false;
const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;

http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  let file;
  try {
    file = path.join(root, decodeURIComponent(url.pathname));
  } catch {
    response.writeHead(400).end();
    return;
  }

  if (file !== root && !file.startsWith(root + path.sep)) {
    response.writeHead(400).end();
    return;
  }
  if (isDirectory(file)) {
    if (!url.pathname.endsWith('/')) {
      response.writeHead(301, { location: `${url.pathname}/${url.search}` }).end();
      return;
    }
    file = path.join(file, 'index.html');
  }

  let status = 200;
  if (!isFile(file)) {
    status = 404;
    file = path.join(root, '404.html');
    if (!isFile(file)) {
      response.writeHead(404, { 'content-type': 'text/plain' }).end('404');
      return;
    }
  }

  const extension = path.extname(file).slice(1);
  const headers = {
    'content-type': types[extension] ?? 'application/octet-stream',
    'cache-control': 'max-age=600',
    'accept-ranges': 'bytes',
  };
  const { size } = fs.statSync(file);
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');

  if (range && status === 200) {
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end) {
      response.writeHead(416, { 'content-range': `bytes */${size}` }).end();
      return;
    }
    response.writeHead(206, {
      ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1,
    });
    fs.createReadStream(file, { start, end }).pipe(response);
    return;
  }

  let body;
  if (compressible.test(extension) && /\bgzip\b/.test(request.headers['accept-encoding'] ?? '')) {
    body = gzipped.get(file) ?? zlib.gzipSync(fs.readFileSync(file));
    gzipped.set(file, body);
    headers['content-encoding'] = 'gzip';
  } else {
    body = fs.readFileSync(file);
  }
  response.writeHead(status, { ...headers, 'content-length': body.length });
  response.end(request.method === 'HEAD' ? undefined : body);
}).listen(port, '127.0.0.1', () => console.log(`Serving ${root} on http://127.0.0.1:${port}`));

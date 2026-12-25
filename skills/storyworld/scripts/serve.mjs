#!/usr/bin/env node
/** A small static server for looking at the page: node serve.mjs <folder> [port]. Only this computer can reach it. */
import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const root = await realpath(resolve(process.argv[2] ?? '.'));
const port = Number(process.argv[3] ?? 4321);
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.wasm': 'application/wasm' };
const server = createServer(async (q, r) => {
  try {
    let f = resolve(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (f !== root && !f.startsWith(root + sep)) throw 0;
    if ((await stat(f)).isDirectory()) {
      const { pathname, search } = new URL(q.url, 'http://x');
      if (!pathname.endsWith('/')) { r.writeHead(302, { location: `/${pathname.replace(/^\/+/, '')}/${search}` }).end(); return; }
      f = join(f, 'index.html');
    }
    f = await realpath(f);
    if (!f.startsWith(root + sep)) throw 0;
    const b = await readFile(f);
    r.writeHead(200, { 'content-type': TYPE[extname(f).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(b);
  } catch { r.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); }
});
server.on('error', (e) => { if (e.code !== 'EADDRINUSE') throw e; console.log(`Port ${port} is taken, using a free one.`); server.listen(0, '127.0.0.1'); });
server.listen(port, '127.0.0.1');
server.on('listening', () => console.log(`http://localhost:${server.address().port}`));

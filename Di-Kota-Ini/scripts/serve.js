#!/usr/bin/env node
// Server statis minimal (tanpa dependensi) untuk preview di browser.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PORT || process.argv[2] || 5173);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.srt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4' };

export function startServer(port = PORT, quiet = false) {
  const srv = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let p = normalize(join(ROOT, url));
      if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
      const st = await stat(p).catch(() => null);
      if (st && st.isDirectory()) p = join(p, 'index.html');
      const data = await readFile(p);
      const range = req.headers.range;
      const type = TYPES[extname(p)] || 'application/octet-stream';
      if (range) {
        const [a, b] = range.replace('bytes=', '').split('-');
        const start = +a, end = b ? +b : data.length - 1;
        res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Cache-Control': 'no-cache' });
        return res.end(data.subarray(start, end + 1));
      }
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
      res.end(data);
    } catch {
      res.writeHead(404); res.end('not found');
    }
  });
  return new Promise((ok) => srv.listen(port, () => { if (!quiet) console.log(`[preview] http://localhost:${port}/  (render mode: /?render=1)`); ok(srv); }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) startServer();

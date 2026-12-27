// Local server for development: serves the site and runs api/chat.js the way Vercel does.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import chat from '../api/chat.js';

const root = path.resolve(import.meta.dirname, '..');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const port = process.env.PORT || 3000;

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/chat') {
    const gone = new AbortController();
    res.on('close', () => gone.abort());
    const hasBody = !['GET', 'HEAD'].includes(req.method);
    const r = await chat.fetch(new Request(url, { method: req.method, headers: req.headers, signal: gone.signal, ...(hasBody && { body: Readable.toWeb(req), duplex: 'half' }) }));
    res.writeHead(r.status, Object.fromEntries(r.headers));
    return Readable.fromWeb(r.body).on('error', () => res.end()).pipe(res);
  }
  const name = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = path.join(root, path.normalize(name));
  // Serve only the files the website itself uses.
  if (!/^\/(index|account|journey|chat|dashboard|dropship|admin)\.html$|^\/(css|js)\/[\w-]+\.(css|js)$|^\/icon\.svg$/.test(name)) return res.writeHead(404).end('Not found');
  try { const body = await readFile(file); res.writeHead(200, { 'Content-Type': `${types[path.extname(file)]}; charset=utf-8` }).end(body); }
  catch { res.writeHead(404).end('Not found'); }
}).listen(port, () => console.log(`Ecomtech is running at http://localhost:${port}`));

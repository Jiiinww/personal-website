// Serves dist/ the way Cloudflare Pages does: a folder answers with its index.html (and /lab/x redirects to
// /lab/x/), and an address with nothing behind it gets 404.html (a copy of the homepage, which then puts the
// address back to /). /api/contact answers 404 here, so the contact form can never send anything during a run.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.txt': 'text/plain', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json',
};

const isFile = async (p) => { try { return (await stat(p)).isFile(); } catch { return false; } };

export const serve = (root) => new Promise((resolve) => {
  const hits = { contact: 0 };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    let path = decodeURIComponent(url.pathname);
    if (path.startsWith('/api/')) { if (path === '/api/contact') hits.contact++; res.writeHead(404).end(); return; }
    const file = normalize(join(root, path));
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    const send = async (p, status = 200) => {
      const body = await readFile(p);
      res.writeHead(status, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    if (!path.endsWith('/') && await isFile(file)) return send(file);
    if (await isFile(join(file, 'index.html'))) {
      if (!path.endsWith('/')) { res.writeHead(308, { location: path + '/' + url.search }).end(); return; }
      return send(join(file, 'index.html'));
    }
    return send(join(root, '404.html'), 404);
  });
  server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, hits, close: () => server.close() }));
});

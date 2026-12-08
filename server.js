// Production server: booking/auth requests use Supabase with row-level security.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8',
};

http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname.includes('\0') || pathname.includes('\\')) throw new Error('Invalid path');
  } catch {
    res.writeHead(400);
    return res.end('Invalid request path.');
  }
  if (pathname.startsWith('/api/')) {
    res.writeHead(404);
    return res.end('API replaced by Supabase');
  }
  const target = path.resolve(root, '.' + pathname);
  if (target !== root && !target.startsWith(root + path.sep)) {
    res.writeHead(403);
    return res.end();
  }
  try {
    let file = pathname === '/' ? path.join(root, 'index.html') : target;
    let content;
    try {
      content = await readFile(file);
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) throw error;
      if (path.extname(pathname) || pathname.startsWith('/assets/')) {
        res.writeHead(404);
        return res.end();
      }
      file = path.join(root, 'index.html');
      content = await readFile(file);
    }
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)] ?? 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': pathname.startsWith('/assets/') ? 'public,max-age=31536000,immutable' : 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch (error) {
    console.error('Static request failed:', error.code ?? error.message);
    res.writeHead(500);
    res.end('Website temporarily unavailable.');
  }
}).listen(process.env.PORT || 3000, () => console.log(`Háng Đồng: http://localhost:${process.env.PORT || 3000}`));

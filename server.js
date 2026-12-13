// Production server: booking/auth requests use Supabase with row-level security.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');

// Release assets in the private repository ducvietn/videotaxua. The token stays on the server.
const videoAssets = { suongmu: 874306481, duongdat: 874307175, may: 874309126 };
const videoRepo = 'ducvietn/videotaxua';

async function streamVideo(req, res, id) {
  const assetId = videoAssets[id];
  if (!assetId) {
    res.writeHead(404);
    return res.end('Unknown video.');
  }
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    res.writeHead(503, { 'Retry-After': '60' });
    return res.end('Video source is not configured.');
  }
  const controller = new AbortController();
  res.on('close', () => controller.abort());
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/octet-stream',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'taxua-site',
  };
  if (req.headers.range) headers.Range = req.headers.range;
  try {
    const upstream = await fetch(`https://api.github.com/repos/${videoRepo}/releases/assets/${assetId}`, {
      headers, redirect: 'follow', signal: controller.signal,
    });
    if (!upstream.ok) {
      res.writeHead(502);
      return res.end('Video temporarily unavailable.');
    }
    const contentType = upstream.headers.get('content-type');
    const out = {
      'Content-Type': !contentType || contentType === 'application/octet-stream' ? 'video/mp4' : contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    };
    const length = upstream.headers.get('content-length');
    const range = upstream.headers.get('content-range');
    if (length) out['Content-Length'] = length;
    if (range) out['Content-Range'] = range;
    res.writeHead(upstream.status, out);
    if (req.method === 'HEAD' || !upstream.body) {
      await upstream.body?.cancel();
      return res.end();
    }
    Readable.fromWeb(upstream.body).on('error', () => res.destroy()).pipe(res);
  } catch (error) {
    if (error.name === 'AbortError') return;
    console.error('Video stream failed:', error.message);
    if (!res.headersSent) res.writeHead(502);
    res.end('Video temporarily unavailable.');
  }
}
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
  const videoMatch = pathname.match(/^\/api\/videos\/([a-z0-9-]+)$/);
  if (videoMatch) return streamVideo(req, res, videoMatch[1]);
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

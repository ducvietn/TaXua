// Streams release assets from the private repository ducvietn/videotaxua.
// Requires GITHUB_TOKEN in the Vercel project environment; it never reaches the browser.
import { Readable } from 'node:stream';

const videoAssets = { suongmu: 874306481, duongdat: 874307175, may: 874309126 };
const videoRepo = 'ducvietn/videotaxua';

export default async function handler(req, res) {
  const id = String(req.query?.id ?? '').toLowerCase();
  const assetId = videoAssets[id];
  if (!assetId) {
    res.statusCode = 404;
    res.end('Unknown video.');
    return;
  }
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    res.statusCode = 503;
    res.setHeader('Retry-After', '60');
    res.end('Video source is not configured.');
    return;
  }
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/octet-stream',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'taxua-site',
  };
  if (req.headers.range) headers.Range = req.headers.range;
  try {
    const upstream = await fetch(`https://api.github.com/repos/${videoRepo}/releases/assets/${assetId}`, {
      headers, redirect: 'follow',
    });
    if (!upstream.ok) {
      res.statusCode = 502;
      res.end('Video temporarily unavailable.');
      return;
    }
    const contentType = upstream.headers.get('content-type');
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', !contentType || contentType === 'application/octet-stream' ? 'video/mp4' : contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const length = upstream.headers.get('content-length');
    const contentRange = upstream.headers.get('content-range');
    if (length) res.setHeader('Content-Length', length);
    if (contentRange) res.setHeader('Content-Range', contentRange);
    if (req.method === 'HEAD' || !upstream.body) {
      await upstream.body?.cancel();
      res.end();
      return;
    }
    Readable.fromWeb(upstream.body).on('error', () => res.destroy()).pipe(res);
  } catch (error) {
    console.error('Video stream failed:', error.message);
    if (!res.headersSent) res.statusCode = 502;
    res.end('Video temporarily unavailable.');
  }
}

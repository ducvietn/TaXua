import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { once } from 'node:events';

const child = spawn(process.execPath, ['server.js'], {
  cwd: new URL('..', import.meta.url),
  env: { ...process.env, PORT: '4319' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
try {
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => { throw new Error(`Server exited: ${code}`); }),
    new Promise((_, reject) => { const timeout = setTimeout(() => reject(new Error('Server startup timed out')), 10000); timeout.unref(); }),
  ]);
  for (const [url, status] of [
    ['/', 200], ['/admin', 200], ['/unknown', 200],
    ['/journey', 200], ['/makers', 200], ['/booking', 200], ['/shop', 200],
    ['/assets/missing.js', 404], ['/assets/missing', 404],
    ['/%ZZ', 400], ['/%00', 400], ['/api/bookings', 404],
  ]) {
    const response = await fetch(`http://127.0.0.1:4319${url}`);
    assert.equal(response.status, status, url);
    console.log(`${status} ${url}`);
  }
  const response = await fetch('http://127.0.0.1:4319/');
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.match(await response.text(), /id="root"/);
  const head = await fetch('http://127.0.0.1:4319/', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const post = await fetch('http://127.0.0.1:4319/', { method: 'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
  console.log('Server checks passed.');
} finally {
  child.kill();
}

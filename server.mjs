// Local preview server: node server.mjs, then open http://localhost:8888
// Serves only the files listed below, on this computer only.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const PORT = 8888;
const FILES = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/search.js', ['search.js', 'text/javascript; charset=utf-8']],
  ['/favicon.svg', ['favicon.svg', 'image/svg+xml']],
]);

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

const server = createServer(async (req, res) => {
  const send = (status, headers = {}, body = '') => {
    res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  const text = { 'Content-Type': 'text/plain; charset=utf-8' };

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(405, { ...text, Allow: 'GET, HEAD' }, 'Method not allowed');
  }
  const entry = FILES.get(req.url.split('?')[0]);
  if (!entry) return send(404, text, 'Not found');

  try {
    const [name, type] = entry;
    let body = await readFile(new URL(`./public/${name}`, import.meta.url));
    const etag = `W/"${createHash('sha256').update(body).digest('base64url')}"`;
    const headers = { 'Content-Type': type, 'Cache-Control': 'no-cache', ETag: etag, Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === etag) return send(304, headers);

    const accepted = req.headers['accept-encoding'] ?? '';
    if (/\bbr\b/.test(accepted)) {
      body = brotliCompressSync(body);
      headers['Content-Encoding'] = 'br';
    } else if (/\bgzip\b/.test(accepted)) {
      body = gzipSync(body);
      headers['Content-Encoding'] = 'gzip';
    }
    send(200, { ...headers, 'Content-Length': body.length }, body);
  } catch (error) {
    console.error(error);
    send(500, text, 'Server error');
  }
});

server.listen(PORT, 'localhost', () => console.log(`Ready at http://localhost:${PORT}`));

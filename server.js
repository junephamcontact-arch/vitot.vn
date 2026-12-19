'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'dist');
const INDEX_FILE = path.join(PUBLIC_DIR, 'index.html');
const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 4173);

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const COMPRESSIBLE = new Set(['.css', '.html', '.js', '.json', '.map', '.svg', '.txt']);

function sendJson(req, res, status, body) {
  const payload = Buffer.from(JSON.stringify(body));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': payload.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(req.method === 'HEAD' ? undefined : payload);
}

function resolvePublicFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const relative = decoded.replace(/^\/+/, '');
  const candidate = path.resolve(PUBLIC_DIR, relative || 'index.html');
  if (candidate !== PUBLIC_DIR && !candidate.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    return null;
  }
  return candidate;
}

function cacheControl(filePath) {
  if (filePath === INDEX_FILE) return 'no-cache';
  if (filePath.includes(`${path.sep}assets${path.sep}`)) {
    return 'public, max-age=86400, stale-while-revalidate=604800';
  }
  return 'public, max-age=3600';
}

function serveFile(req, res, filePath, stat) {
  const ext = path.extname(filePath).toLowerCase();
  const etag = `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"`;
  const headers = {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': cacheControl(filePath),
    ETag: etag,
    'Last-Modified': stat.mtime.toUTCString(),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN'
  };

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  const acceptsGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (acceptsGzip && COMPRESSIBLE.has(ext) && stat.size > 1024) {
    headers['Content-Encoding'] = 'gzip';
    headers.Vary = 'Accept-Encoding';
    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
    return;
  }

  headers['Content-Length'] = stat.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendJson(req, res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  let url;
  try {
    url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  } catch {
    sendJson(req, res, 400, { ok: false, error: 'Bad request' });
    return;
  }

  if (url.pathname === '/healthz' || url.pathname === '/health') {
    const ready = fs.existsSync(INDEX_FILE);
    sendJson(req, res, ready ? 200 : 503, {
      ok: ready,
      service: 'vitot-vn-demo',
      status: ready ? 'ok' : 'build-missing'
    });
    return;
  }

  const requested = resolvePublicFile(url.pathname);
  if (!requested) {
    sendJson(req, res, 400, { ok: false, error: 'Bad path' });
    return;
  }

  fs.stat(requested, (error, stat) => {
    if (!error && stat.isFile()) {
      serveFile(req, res, requested, stat);
      return;
    }

    // SPA fallback: đường dẫn màn hình không có file thật thì trả khung app.
    // Không fallback cho asset có đuôi file để lỗi tài nguyên hiện rõ.
    if (path.extname(url.pathname)) {
      sendJson(req, res, 404, { ok: false, error: 'Not found' });
      return;
    }

    fs.stat(INDEX_FILE, (indexError, indexStat) => {
      if (indexError || !indexStat.isFile()) {
        sendJson(req, res, 503, {
          ok: false,
          error: 'Chưa build giao diện. Chạy npm run build trước khi npm start.'
        });
        return;
      }
      serveFile(req, res, INDEX_FILE, indexStat);
    });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Vitot demo Web Service đang chạy tại http://${HOST}:${PORT}`);
  console.log(`Health check: http://${HOST}:${PORT}/healthz`);
});

function shutdown(signal) {
  console.log(`Nhận ${signal}, đang tắt server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

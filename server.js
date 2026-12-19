'use strict';

/* Vitot Web Service: giao diện demo 100% bên trong, đăng nhập thật.
   PIN/phân quyền/thiết bị/cổng vị trí do app đang dùng
   (VITOT_UPSTREAM, mặc định https://vitot.onrender.com) quyết định.
   Token của app cũ chỉ giữ phía server trong phiên cookie HttpOnly,
   không trả xuống trình duyệt. Dữ liệu nghiệp vụ trong từng màn vẫn
   là snapshot demo cho tới khi June chốt điểm kết nối từng màn. */

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'dist');
const INDEX_FILE = path.join(PUBLIC_DIR, 'index.html');
const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 4173);
const UPSTREAM = String(process.env.VITOT_UPSTREAM || 'https://vitot.onrender.com').replace(/\/+$/, '');
const COOKIE_NAME = 'vitot_session';
const SESSION_TTL_MS = 60 * 24 * 3600 * 1000;

/* Bộ phận app cũ -> bộ phận giao diện demo. Giám đốc/Admin theo cờ
   tài khoản; bộ phận lạ không tự mở màn nào. */
const DEPT_MAP = {
  admin: 'admin', sale: 'sale', kho: 'kho', vandon: 'vandon',
  ship: 'ship', thungan: 'thungan', ketoan: 'ketoan',
  ketoannb: 'ketoan', ketoanth: 'ketoan-th', hcns: 'hcns',
  quantri: 'quantri', mkt: 'mkt', shopee: 'shopee'
};

const sessions = new Map(); // sid -> {token, user, createdAt, expiresAt}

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

function sendJson(req, res, status, body, extraHeaders) {
  const payload = Buffer.from(JSON.stringify(body));
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': payload.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  }, extraHeaders || {}));
  res.end(req.method === 'HEAD' ? undefined : payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 64 * 1024) { reject(new Error('Dữ liệu gửi lên quá lớn.')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text) return resolve({});
      try { resolve(JSON.parse(text)); } catch { reject(new Error('Dữ liệu gửi lên không đúng định dạng.')); }
    });
    req.on('error', reject);
  });
}

function clientIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || req.socket.remoteAddress || '';
}

function isHttps(req) {
  return String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https'
    || !!(req.socket && req.socket.encrypted);
}

function sessionCookie(req, sid, maxAgeSec) {
  const parts = [
    `${COOKIE_NAME}=${sid}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`
  ];
  if (isHttps(req)) parts.push('Secure');
  return parts.join('; ');
}

function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function getSession(req) {
  const sid = parseCookies(req)[COOKIE_NAME];
  if (!sid) return null;
  const rec = sessions.get(sid);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) { sessions.delete(sid); return null; }
  return { sid, rec };
}

function pruneSessions() {
  const now = Date.now();
  for (const [sid, rec] of sessions) if (rec.expiresAt < now) sessions.delete(sid);
}

/* Gọi app cũ phía server. Chuyển tiếp IP/UA thật để luật IP nước
   ngoài, IP nội bộ theo bộ phận và thiết bị của app cũ áp đúng. */
function upstream(req, method, apiPath, body, token) {
  return new Promise((resolve, reject) => {
    let url;
    try { url = new URL(UPSTREAM + apiPath); } catch { reject(new Error('Cấu hình máy chủ đăng nhập chưa đúng.')); return; }
    const payload = body == null ? null : Buffer.from(JSON.stringify(body));
    const headers = {
      Accept: 'application/json',
      'User-Agent': String(req.headers['user-agent'] || 'VitotWeb/1.0'),
      'X-Forwarded-For': clientIp(req),
      'X-Real-IP': clientIp(req)
    };
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = payload.length;
    }
    if (token) headers.Authorization = `Bearer ${token}`;
    const lib = url.protocol === 'http:' ? http : https;
    const up = lib.request(url, { method, headers, timeout: 25000 }, upRes => {
      const chunks = [];
      upRes.on('data', c => chunks.push(c));
      upRes.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = {};
        try { json = text ? JSON.parse(text) : {}; } catch { json = {}; }
        resolve({ status: upRes.statusCode || 502, json });
      });
    });
    up.on('timeout', () => up.destroy(new Error('Máy chủ đăng nhập phản hồi chậm. Kiểm tra mạng rồi thử lại.')));
    up.on('error', err => reject(new Error(
      /phản hồi chậm/.test(err.message) ? err.message
        : 'Chưa kết nối được máy chủ đăng nhập. Kiểm tra mạng rồi thử lại.')));
    if (payload) up.write(payload);
    up.end();
  });
}

function mapUser(user) {
  if (!user || typeof user !== 'object') return null;
  let dept = DEPT_MAP[String(user.dept || '')] || '';
  if (user.director) dept = 'giamdoc';
  else if (user.admin) dept = 'admin';
  if (!dept) return null;
  return {
    id: String(user.id || ''),
    name: String(user.name || ''),
    boPhan: String(user.boPhan || ''),
    dept,
    deptLabel: String(user.deptLabel || user.boPhan || ''),
    role: String(user.role || ''),
    admin: !!user.admin,
    director: !!user.director,
    locExempt: !!user.locExempt,
    locGateEnabled: !!user.locGateEnabled,
    mustChangePin: !!user.mustChangePin
  };
}

async function handleAuth(req, res, url) {
  const p = url.pathname;

  if (p === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    const pin = String(body.pin || '').replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(pin)) return sendJson(req, res, 400, { error: 'Nhập mã PIN để đăng nhập.' });
    const deviceId = String(body.deviceId || '').slice(0, 120);
    let up;
    try {
      up = await upstream(req, 'POST', '/api/login', { pin, deviceId });
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
    if (up.status !== 200 || !up.json.token) {
      const j = up.json || {};
      return sendJson(req, res, up.status || 401, {
        error: j.error || 'Mã PIN không đúng. Vui lòng thử lại.',
        code: j.code || undefined,
        attemptsLeft: typeof j.attemptsLeft === 'number' ? j.attemptsLeft : undefined,
        lockMinutesLeft: j.lockMinutesLeft || undefined
      });
    }
    const user = mapUser(up.json.user);
    if (!user) {
      /* Đăng nhập đúng nhưng bộ phận chưa có giao diện riêng:
         hủy phiên vừa tạo ở app cũ, không để phiên treo. */
      upstream(req, 'POST', '/api/logout', {}, up.json.token).catch(() => {});
      return sendJson(req, res, 403, {
        error: 'Bộ phận của tài khoản này chưa được mở trên giao diện mới. Liên hệ Admin.'
      });
    }
    pruneSessions();
    const sid = crypto.randomBytes(32).toString('hex');
    sessions.set(sid, {
      token: String(up.json.token),
      user,
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS
    });
    return sendJson(req, res, 200, { ok: true, user },
      { 'Set-Cookie': sessionCookie(req, sid, Math.floor(SESSION_TTL_MS / 1000)) });
  }

  if (p === '/api/auth/pin-reset/options' && req.method === 'GET') {
    try {
      const up = await upstream(req, 'GET', '/api/pin-reset/options');
      return sendJson(req, res, up.status, up.json || {});
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  if (p === '/api/auth/pin-reset/request' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    try {
      const up = await upstream(req, 'POST', '/api/pin-reset/request', {
        name: String(body.name || '').trim(),
        boPhan: String(body.boPhan || '').trim()
      });
      return sendJson(req, res, up.status, up.json || {});
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401, { error: 'Chưa đăng nhập.', code: 'NO_SESSION' });

  if (p === '/api/auth/me' && req.method === 'GET') {
    try {
      const up = await upstream(req, 'GET', '/api/me', null, sess.rec.token);
      if (up.status !== 200) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 401,
          { error: (up.json && up.json.error) || 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code: (up.json && up.json.code) || 'SESSION_EXPIRED' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      const user = mapUser(up.json.user);
      if (!user) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 403, { error: 'Bộ phận của tài khoản này chưa được mở trên giao diện mới. Liên hệ Admin.' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      sess.rec.user = user;
      return sendJson(req, res, 200, { ok: true, user });
    } catch (err) {
      /* Mạng/máy chủ chậm không xóa phiên. */
      return sendJson(req, res, 502, { error: err.message, code: 'UPSTREAM_DOWN' });
    }
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    sessions.delete(sess.sid);
    upstream(req, 'POST', '/api/logout', {}, sess.rec.token).catch(() => {});
    return sendJson(req, res, 200, { ok: true },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
  }

  if (p === '/api/auth/activity' && req.method === 'POST') {
    try {
      const up = await upstream(req, 'POST', '/api/session/activity', {}, sess.rec.token);
      if (up.status === 401) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 401,
          { error: (up.json && up.json.error) || 'Đã tự đăng xuất do không sử dụng — vui lòng đăng nhập lại.', code: (up.json && up.json.code) || 'SESSION_EXPIRED' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      return sendJson(req, res, up.status, up.json || { ok: true });
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message, code: 'UPSTREAM_DOWN' });
    }
  }

  if (p === '/api/auth/change-pin' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    try {
      const up = await upstream(req, 'POST', '/api/settings/pin', {
        currentPin: String(body.currentPin || ''),
        newPin: String(body.newPin || '')
      }, sess.rec.token);
      if (up.status === 200 && sess.rec.user) sess.rec.user.mustChangePin = false;
      return sendJson(req, res, up.status, up.json || {});
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  if (p === '/api/auth/loc-verify' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    const payload = body.status
      ? { status: String(body.status) }
      : {
          status: 'ok',
          lat: Number(body.lat), lng: Number(body.lng),
          acc: Number(body.acc), ts: Number(body.ts)
        };
    try {
      const up = await upstream(req, 'POST', '/api/loc-gate/verify', payload, sess.rec.token);
      return sendJson(req, res, up.status, up.json || {});
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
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
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
    return;
  }
  headers['Content-Length'] = stat.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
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
      service: 'vitot-vn',
      status: ready ? 'ok' : 'build-missing'
    });
    return;
  }

  if (url.pathname.startsWith('/api/auth/')) {
    handleAuth(req, res, url).catch(err => {
      console.error('[auth]', err && err.message);
      if (!res.headersSent) sendJson(req, res, 500, { error: 'Chưa thực hiện được, đã báo Admin.' });
    });
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    sendJson(req, res, 404, { ok: false, error: 'Không có chức năng này.' });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendJson(req, res, 405, { ok: false, error: 'Method not allowed' });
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
    /* Màn trong demo tham chiếu assets/... tương đối; ở route sâu
       /<bộ-phận>/<màn> vẫn phục vụ đúng file trong dist/assets. */
    const assetAt = url.pathname.indexOf('/assets/');
    if (assetAt > 0) {
      const assetFile = resolvePublicFile(url.pathname.slice(assetAt));
      if (assetFile) {
        fs.stat(assetFile, (assetError, assetStat) => {
          if (!assetError && assetStat.isFile()) serveFile(req, res, assetFile, assetStat);
          else sendJson(req, res, 404, { ok: false, error: 'Not found' });
        });
        return;
      }
    }
    /* Route từng màn /<bộ-phận>/<màn>: không có file thật thì trả
       khung app để client mở đúng màn theo quyền. Asset có đuôi
       file thiếu thì 404 rõ ràng. */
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
  console.log(`Vitot Web Service đang chạy tại http://${HOST}:${PORT}`);
  console.log(`Health check: http://${HOST}:${PORT}/healthz`);
});

function shutdown(signal) {
  console.log(`Nhận ${signal}, đang tắt server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

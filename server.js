'use strict';

/* Vitot Web Service: giao diện demo 100% bên trong, đăng nhập thật.
   PIN/phân quyền/thiết bị/cổng vị trí do app đang dùng
   (VITOT_UPSTREAM, mặc định https://vitot.onrender.com) quyết định.
   Token của app cũ chỉ giữ phía server trong phiên cookie HttpOnly,
   không trả xuống trình duyệt. Dữ liệu nghiệp vụ từng màn đang trống
   (chưa kết nối) cho tới khi June chốt điểm kết nối từng màn. */

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const dns = require('node:dns').promises;
const net = require('node:net');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'dist');
const INDEX_FILE = path.join(PUBLIC_DIR, 'index.html');
const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 4173);
const UPSTREAM = String(process.env.VITOT_UPSTREAM || 'https://vitot.onrender.com').replace(/\/+$/, '');
const COOKIE_NAME = 'vitot_session';
const APP_VERSION = (() => {
  try { return 'v' + JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version; }
  catch { return ''; }
})();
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

/* ============================================================
   CỔNG KẾT NỐI ADMIN TỰ THÊM (v1.191226.4)
   Tên nền tảng Admin tự điền, mục đích, bộ phận, địa chỉ API,
   cách gửi khóa, API Key ẩn. Khóa chỉ gửi lên một lần, lưu
   mã hóa AES-256-GCM phía server, không bao giờ trả lại trình
   duyệt. Kiểm tra = đọc thử (GET/TCP) từ server.
   Lưu tại VITOT_CONNECTION_STORE (mặc định data/connections.enc.json).
   Khóa mã hóa: VITOT_CONNECTION_SECRET; chưa đặt thì server tự
   tạo file khóa riêng cạnh kho lưu (Render Free không có đĩa bền:
   đặt env secret + kho lưu bền để không mất cổng khi redeploy).
   ============================================================ */
const CONN_TYPES = {
  'pancake-pos': 'Pancake POS', 'pancake-inbox': 'Pancake Inbox',
  neon: 'Neon / PostgreSQL', postgres: 'PostgreSQL',
  'google-sheets': 'Google Sheets', 'google-drive': 'Google Drive',
  api: 'API HTTPS', webhook: 'Webhook', khac: 'Khác'
};
const CONN_DEPTS = ['Toàn hệ thống','Admin','Giám đốc','Sale','Kho','Vận đơn','Ship','Thu ngân','Kế toán','Kế toán tổng hợp','Kế toán nội bộ','HCNS','Quản trị & Tối ưu','MKT Ads','Shopee'];
const CONN_AUTH = {
  none: 'Không gửi khóa', bearer: 'Header Authorization: Bearer',
  'api-key': 'Header API Key (tự đặt tên)', 'x-api-key': 'Header X-Api-Key',
  basic: 'Basic Auth (user:khóa)', query: 'Query ?api_key='
};
const CONN_STORE = process.env.VITOT_CONNECTION_STORE
  || path.join(ROOT, 'data', 'connections.enc.json');
let connCache = null;

function connKey() {
  const envSecret = String(process.env.VITOT_CONNECTION_SECRET || '');
  if (envSecret.length >= 16) return crypto.scryptSync(envSecret, 'vitot-connections-v1', 32);
  const keyFile = path.join(path.dirname(CONN_STORE), '.connection-secret');
  try {
    const saved = fs.readFileSync(keyFile, 'utf8').trim();
    if (saved.length >= 32) return crypto.scryptSync(saved, 'vitot-connections-v1', 32);
  } catch {}
  const generated = crypto.randomBytes(32).toString('hex');
  fs.mkdirSync(path.dirname(keyFile), { recursive: true });
  fs.writeFileSync(keyFile, generated, { mode: 0o600 });
  return crypto.scryptSync(generated, 'vitot-connections-v1', 32);
}
function connLoad() {
  if (connCache) return connCache;
  let raw;
  try { raw = fs.readFileSync(CONN_STORE, 'utf8'); }
  catch { connCache = { connections: [], audit: [] }; return connCache; }
  const box = JSON.parse(raw);
  const decipher = crypto.createDecipheriv('aes-256-gcm', connKey(),
    Buffer.from(box.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(box.tag, 'base64'));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(box.data, 'base64')), decipher.final()
  ]).toString('utf8');
  const data = JSON.parse(plain);
  connCache = {
    connections: Array.isArray(data.connections) ? data.connections : [],
    audit: Array.isArray(data.audit) ? data.audit : []
  };
  return connCache;
}
function connSave() {
  const data = connLoad();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', connKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(data), 'utf8')), cipher.final()
  ]);
  const box = JSON.stringify({
    v: 1, alg: 'aes-256-gcm',
    iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'),
    data: encrypted.toString('base64')
  });
  fs.mkdirSync(path.dirname(CONN_STORE), { recursive: true });
  const tmp = `${CONN_STORE}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, box, { mode: 0o600 });
  fs.renameSync(tmp, CONN_STORE);
}
function connAudit(actor, action, conn, detail) {
  const data = connLoad();
  data.audit.unshift({
    id: crypto.randomUUID(), at: new Date().toISOString(),
    actor: actor ? `${actor.name} (${actor.deptLabel || actor.dept})` : 'Admin',
    action, name: conn ? conn.name : '', detail: String(detail || '').slice(0, 240)
  });
  data.audit = data.audit.slice(0, 200);
}
function maskAddress(address) {
  try {
    const u = new URL(address);
    if (u.password) u.password = '••••';
    if (u.username && /postgres/.test(u.protocol)) u.username = '••••';
    for (const k of [...u.searchParams.keys()]) {
      if (/key|token|secret|password|auth/i.test(k)) u.searchParams.set(k, '••••');
    }
    return u.toString();
  } catch { return address; }
}
function scopeKind(c) {
  if (c.type === 'pancake-pos') return 'shop';
  if (c.type === 'pancake-inbox') return 'page';
  if (c.type === 'api' || c.type === 'khac') return 'account';
  return '';
}
function scopeLabel(c) {
  return scopeKind(c) === 'shop' ? 'shop' : scopeKind(c) === 'page' ? 'trang' : 'tài khoản';
}
function publicScopes(c) {
  const selected = new Set((c.selectedScopeIds || []).map(String));
  return (c.availableScopes || []).map(x => ({
    id: String(x.id), name: x.name || String(x.id), kind: x.kind || scopeKind(c),
    detail: x.detail || '', selected: selected.has(String(x.id)),
    permission: x.permission || 'ok', lastSeenAt: x.lastSeenAt || null
  }));
}
function publicConn(c) {
  const scopes = publicScopes(c);
  const selectedScopes = scopes.filter(x => x.selected && x.permission === 'ok');
  const lostSelected = scopes.filter(x => x.selected && x.permission !== 'ok');
  let status;
  if (c.enabled === false) status = 'Đã tắt';
  else if (lostSelected.length) status = 'Mất quyền ' + scopeLabel(c);
  else if (scopeKind(c) && c.scopeScan && c.scopeScan.ok && scopes.length && !selectedScopes.length) {
    status = 'Chờ chọn ' + scopeLabel(c);
  } else if (c.lastSync && selectedScopes.length) {
    status = c.lastSync.ok ? 'Đang chạy' : 'Lỗi kết nối';
  } else {
    status = c.lastTest ? (c.lastTest.ok ? 'Đang chạy' : 'Lỗi kết nối') : 'Chưa kiểm tra';
  }
  return {
    id: c.id, type: c.type, typeLabel: CONN_TYPES[c.type] || c.type,
    name: c.name, purpose: c.purpose, dept: c.dept,
    address: maskAddress(c.address), authType: c.authType,
    authLabel: CONN_AUTH[c.authType] || c.authType,
    headerName: c.headerName || '', hasSecret: !!c.secret,
    enabled: c.enabled !== false, note: c.note || '',
    status, lastTest: c.lastTest || null, lastSync: c.lastSync || null,
    scopeKind: scopeKind(c), scopeLabel: scopeKind(c) ? scopeLabel(c) : '',
    scopes, selectedScopeIds: selectedScopes.map(x => x.id),
    selectedScopeCount: selectedScopes.length,
    scopeScan: c.scopeScan || null,
    keepDataOnUnselect: c.keepDataOnUnselect !== false,
    removedScopes: Array.isArray(c.removedScopes) ? c.removedScopes.slice(0, 50) : [],
    createdAt: c.createdAt, updatedAt: c.updatedAt,
    createdBy: c.createdBy || '', updatedBy: c.updatedBy || ''
  };
}
function normalizeSecret(v) {
  // Dán khóa hay dính khoảng trắng/xuống dòng/ngoặc kép hoặc nhãn X-Api-Key:
  let x = String(v == null ? '' : v).trim();
  for (let i = 0; i < 3; i++) {
    if ((x.startsWith('"') && x.endsWith('"')) || (x.startsWith("'") && x.endsWith("'"))) x = x.slice(1, -1).trim();
    x = x.replace(/^(?:x-api-key|api[_-]?key|authorization)\s*:\s*/i, '').trim();
    x = x.replace(/^Bearer\s+/i, '').trim();
  }
  return x.replace(/\s+/g, '');
}
function cleanConnInput(body, existing) {
  const type = String(body.type || (existing && existing.type) || 'api');
  if (!CONN_TYPES[type]) throw new Error('Loại kết nối chưa đúng.');
  const name = String(body.name != null ? body.name : (existing && existing.name) || '').trim();
  if (name.length > 80 || (!body.autoDetect && name.length < 2)) throw new Error('Tên nền tảng cần 2–80 ký tự, hoặc để trống để app tự đặt.');
  const purpose = String(body.purpose != null ? body.purpose : (existing && existing.purpose) || '').trim().slice(0, 240);
  if (!purpose && !body.autoDetect) throw new Error('Nhập mục đích của kết nối.');
  const dept = String(body.dept != null ? body.dept : (existing && existing.dept) || 'Toàn hệ thống');
  if (!CONN_DEPTS.includes(dept)) throw new Error('Bộ phận chưa đúng.');
  let address = String(body.address != null ? body.address : (existing && existing.address) || '').trim();
  if (!address || address.length > 600) throw new Error('Nhập địa chỉ API.');
  if (type === 'google-sheets' && /^[A-Za-z0-9_-]{20,}$/.test(address)) {
    address = `https://docs.google.com/spreadsheets/d/${address}`;
  }
  let url;
  try { url = new URL(address); } catch { throw new Error('Địa chỉ API chưa đúng định dạng.'); }
  const isPg = type === 'neon' || type === 'postgres';
  if (isPg && !/^postgres(ql)?:$/.test(url.protocol)) {
    throw new Error('Địa chỉ Neon/PostgreSQL phải bắt đầu postgresql://');
  }
  if (!isPg && !/^https?:$/.test(url.protocol)) throw new Error('Địa chỉ API phải bắt đầu https://');
  const authType = String(body.authType != null ? body.authType : (existing && existing.authType) || 'none');
  if (!CONN_AUTH[authType]) throw new Error('Cách gửi khóa chưa đúng.');
  const headerName = String(body.headerName != null ? body.headerName : (existing && existing.headerName) || '').trim();
  if (authType === 'api-key' && !/^[A-Za-z0-9-]{2,60}$/.test(headerName)) {
    throw new Error('Nhập tên header chứa khóa, ví dụ X-Api-Key.');
  }
  let secret = existing ? existing.secret || '' : '';
  if (body.clearSecret) secret = '';
  else if (body.secret != null && String(body.secret) !== '') secret = normalizeSecret(body.secret);
  if (secret.length > 2000) throw new Error('API Key quá dài.');
  if (authType !== 'none' && !secret) throw new Error('Nhập API Key cho cách gửi khóa đã chọn.');
  if (secret && !isPg && url.protocol !== 'https:'
      && process.env.VITOT_CONNECTION_ALLOW_PRIVATE !== '1') {
    throw new Error('Có API Key thì địa chỉ phải dùng https:// để khóa không lộ trên đường truyền.');
  }
  let finalName = name || CONN_TYPES[type];
  const nameTaken = n => connLoad().connections.some(c =>
    c.name.toLowerCase() === n.toLowerCase() && (!existing || c.id !== existing.id));
  if (nameTaken(finalName)) {
    if (!body.autoDetect && name) throw new Error('Đã có cổng kết nối trùng tên nền tảng này.');
    let i = 2;
    while (nameTaken(`${finalName} ${i}`)) i++;
    finalName = `${finalName} ${i}`;
  }
  return {
    type, name: finalName, purpose: purpose || 'Đồng bộ dữ liệu mục đã chọn', dept, address, authType,
    headerName: authType === 'api-key' ? headerName : '',
    secret, enabled: body.enabled != null ? !!body.enabled : (!existing || existing.enabled !== false),
    note: String(body.note != null ? body.note : (existing && existing.note) || '').trim().slice(0, 300)
  };
}
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const p = ip.split('.').map(Number);
    return p[0] === 10 || p[0] === 127 || p[0] === 0
      || (p[0] === 172 && p[1] >= 16 && p[1] <= 31)
      || (p[0] === 192 && p[1] === 168)
      || (p[0] === 169 && p[1] === 254) || p[0] >= 224;
  }
  const v = String(ip).toLowerCase();
  return v === '::1' || v.startsWith('fe80:') || v.startsWith('fc') || v.startsWith('fd')
    || v.startsWith('::ffff:127.') || v.startsWith('::ffff:10.')
    || v.startsWith('::ffff:192.168.');
}
async function assertPublicHost(hostname) {
  if (process.env.VITOT_CONNECTION_ALLOW_PRIVATE === '1') return;
  const host = String(hostname || '').toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Địa chỉ nội bộ không được dùng làm cổng kết nối.');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('Địa chỉ IP nội bộ không được dùng làm cổng kết nối.');
    return;
  }
  const rows = await dns.lookup(host, { all: true }).catch(() => []);
  if (!rows.length) throw new Error('Không tìm thấy máy chủ của địa chỉ API.');
  if (rows.some(r => isPrivateIp(r.address))) {
    throw new Error('Địa chỉ API trỏ về mạng nội bộ, đã chặn để bảo vệ máy chủ.');
  }
}

function connAuthHeaders(c, url) {
  const headers = { Accept: 'application/json, text/plain, */*', 'User-Agent': 'VitotWeb/1.0' };
  if (c.secret) {
    if (c.authType === 'bearer') headers.Authorization = `Bearer ${c.secret}`;
    else if (c.authType === 'x-api-key') headers['X-Api-Key'] = c.secret;
    else if (c.authType === 'api-key') headers[c.headerName] = c.secret;
    else if (c.authType === 'basic') {
      headers.Authorization = `Basic ${Buffer.from(c.secret).toString('base64')}`;
    } else if (c.authType === 'query' && url) url.searchParams.set('api_key', c.secret);
  }
  return headers;
}
async function fetchLimited(url, opts, timeoutMs) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs || 15000);
  try {
    const res = await fetch(url, Object.assign({ redirect: 'manual', signal: ctl.signal }, opts || {}));
    const text = await res.text();
    if (text.length > 2 * 1024 * 1024) throw new Error('Nền tảng trả dữ liệu quá lớn khi quét quyền.');
    return { res, text };
  } catch (err) {
    if (err && err.name === 'AbortError') throw new Error('Nền tảng phản hồi quá lâu (timeout). Bấm Quét shop lại sau ít giây.');
    throw err;
  } finally { clearTimeout(timer); }
}
function parseMaybeJson(text) {
  try { return JSON.parse(text); } catch { return null; }
}
function extractScopes(payload, kind) {
  const found = new Map();
  const visit = (node, depth) => {
    if (!node || depth > 7 || found.size >= 500) return;
    if (Array.isArray(node)) { node.forEach(x => visit(x, depth + 1)); return; }
    if (typeof node !== 'object') return;
    const id = node.shop_id != null ? node.shop_id
      : node.page_id != null ? node.page_id
      : node.account_id != null ? node.account_id
      : (node.id != null && (node.name || node.shop_name || node.page_name || node.title) ? node.id : null);
    const name = node.shop_name || node.page_name || node.name || node.title || node.display_name;
    if (id != null && name && String(id).length <= 80) {
      const key = String(id);
      if (!found.has(key)) {
        found.set(key, {
          id: key, name: String(name).slice(0, 160), kind,
          detail: String(node.currency || node.timezone || node.username || node.email || '').slice(0, 120),
          permission: 'ok'
        });
      }
    }
    for (const [k, v] of Object.entries(node)) {
      if (/secret|token|password|api[_-]?key/i.test(k)) continue;
      if (v && typeof v === 'object') visit(v, depth + 1);
    }
  };
  visit(payload, 0);
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}
function mcpParse(text, contentType, id) {
  const msgs = [];
  if (String(contentType || '').includes('text/event-stream')) {
    for (const block of String(text).split(/\r?\n\r?\n/)) {
      const data = block.split(/\r?\n/).filter(l => l.startsWith('data:'))
        .map(l => l.slice(5).trim()).join('\n');
      if (data) { try { msgs.push(JSON.parse(data)); } catch {} }
    }
  } else {
    const one = parseMaybeJson(text);
    if (one) msgs.push(one);
  }
  const m = msgs.find(x => x && x.id === id);
  if (!m) throw new Error('Pancake POS trả về không đúng định dạng MCP.');
  if (m.error) throw new Error('Pancake POS báo lỗi: ' + String(m.error.message || 'không rõ').slice(0, 200));
  return m.result;
}
async function pancakeMcpSession(c) {
  const url = new URL(c.address);
  if (!/\/mcp\/?$/.test(url.pathname)) url.pathname = url.pathname.replace(/\/+$/, '') + '/mcp';
  await assertPublicHost(url.hostname);
  let seq = 0;
  const rpc = async (method, params, sessionId, isNotif) => {
    const payload = { jsonrpc: '2.0', method, params };
    if (!isNotif) payload.id = ++seq;
    const headers = connAuthHeaders(c, url);
    headers['Content-Type'] = 'application/json';
    headers.Accept = 'application/json, text/event-stream';
    headers['MCP-Protocol-Version'] = '2025-06-18';
    if (sessionId) headers['Mcp-Session-Id'] = sessionId;
    const { res, text } = await fetchLimited(url, {
      method: 'POST', headers, body: JSON.stringify(payload)
    }, 45000);
    return { res, text, id: payload.id };
  };
  const init = await rpc('initialize', {
    protocolVersion: '2025-06-18', capabilities: {},
    clientInfo: { name: 'vitot-web', version: APP_VERSION }
  }, '', false);
  if (init.res.status < 200 || init.res.status >= 300) {
    if (init.res.status === 401 || init.res.status === 403) {
      throw new Error('Pancake POS từ chối API Key (HTTP ' + init.res.status + '): khóa không đúng hoặc chưa được cấp quyền MCP POS. Kiểm tra lại khóa trong Pancake POS rồi dán lại.');
    }
    if (init.res.status === 429) throw new Error('Pancake POS đang giới hạn lượt gọi (HTTP 429). Chờ ít phút rồi thử lại.');
    throw new Error(`Chưa nối được Pancake POS MCP (HTTP ${init.res.status}). Kiểm tra API Key/cách gửi khóa.`);
  }
  mcpParse(init.text, init.res.headers.get('content-type'), init.id);
  const sessionId = init.res.headers.get('mcp-session-id') || '';
  await rpc('notifications/initialized', {}, sessionId, true).catch(() => {});
  return {
    async call(name, args) {
      const call = await rpc('tools/call', { name, arguments: args }, sessionId, false);
      if (call.res.status < 200 || call.res.status >= 300) {
        if (call.res.status === 401 || call.res.status === 403) {
          throw new Error('Pancake POS từ chối API Key (HTTP ' + call.res.status + ').');
        }
        if (call.res.status === 429) throw new Error('Pancake POS đang giới hạn lượt gọi (HTTP 429). Chờ ít phút rồi thử lại.');
        throw new Error(`Pancake POS MCP trả HTTP ${call.res.status} khi gọi ${name}.`);
      }
      const result = mcpParse(call.text, call.res.headers.get('content-type'), call.id);
      const text = Array.isArray(result && result.content)
        ? result.content.filter(x => x && x.type === 'text').map(x => x.text || '').join('\n') : '';
      if (result && result.isError) {
        throw new Error('Pancake POS báo lỗi: ' + String(text || 'không rõ').slice(0, 240));
      }
      const sep = text.indexOf('\n---\n');
      const payload = parseMaybeJson(sep >= 0 ? text.slice(sep + 5) : text)
        || (result && result.structuredContent) || result;
      if (payload && payload.success === false) {
        throw new Error('Pancake POS báo lỗi: ' + String(payload.message || payload.error || 'không rõ').slice(0, 240));
      }
      return payload;
    }
  };
}
async function discoverPancakePosScopes(c) {
  const mcp = await pancakeMcpSession(c);
  const payload = await mcp.call('pos_shop', { action: 'list' });
  return extractScopes(payload, 'shop');
}
function mcpCount(payload) {
  if (!payload || typeof payload !== 'object') return { sample: 0, total: null };
  const total = [payload.total_entries, payload.total, payload.count]
    .find(v => Number.isFinite(Number(v)) && v != null);
  let sample = 0;
  for (const k of ['data', 'orders', 'products', 'tags', 'items', 'results']) {
    if (Array.isArray(payload[k])) { sample = payload[k].length; break; }
  }
  if (!sample && Array.isArray(payload)) sample = payload.length;
  return { sample, total: total == null ? null : Number(total) };
}
/* Đồng bộ/đọc thử Pancake POS: CHỈ shop Admin đã tick, shop_id số nguyên
   theo schema pos_order.list / pos_product.list. Chỉ lưu số đếm an toàn,
   không lưu dữ liệu khách, không lưu khóa. */
async function syncPancakeSelectedShops(c, selectedIds) {
  const started = Date.now();
  const ids = [...new Set((selectedIds || []).map(String))];
  const nameOf = id => {
    const x = (c.availableScopes || []).find(y => String(y.id) === id);
    return x ? x.name : id;
  };
  if (!ids.length) {
    return { ok: true, ms: 0, shops: [],
      message: 'Chưa chọn shop nào — chưa đồng bộ shop nào. Tick đúng shop rồi lưu lựa chọn.' };
  }
  const mcp = await pancakeMcpSession(c);
  const shops = [];
  for (const id of ids) {
    const shopId = Number(id);
    const row = { id, name: nameOf(id), ok: false };
    try {
      if (!Number.isSafeInteger(shopId) || shopId <= 0) {
        throw new Error('Mã shop không phải số nguyên: ' + id);
      }
      const orders = await mcp.call('pos_order', {
        action: 'list', shop_id: shopId, page_size: 1, page_number: 1,
        fields: ['id', 'status', 'inserted_at']
      });
      const oc = mcpCount(orders);
      const products = await mcp.call('pos_product', { action: 'list', shop_id: shopId });
      const pc = mcpCount(products);
      row.ok = true;
      row.ordersSample = oc.sample; row.ordersTotal = oc.total;
      row.productsSample = pc.sample; row.productsTotal = pc.total;
    } catch (err) {
      row.error = String(err && err.message || err).slice(0, 240);
    }
    shops.push(row);
  }
  const ok = shops.every(x => x.ok);
  const names = shops.map(x => x.name).join(', ');
  return { ok, ms: Date.now() - started, shops,
    message: ok
      ? `Đồng bộ thành công ${shops.length} shop đã chọn: ${names}.`
      : 'Chưa đồng bộ được: ' + shops.filter(x => !x.ok)
          .map(x => `${x.name} (${x.error})`).join('; ') };
}
async function discoverScopes(c) {
  const kind = scopeKind(c);
  const started = Date.now();
  if (!kind) {
    return { supported: false, ok: false, scopes: [], ms: 0,
      message: 'Loại kết nối này không có danh sách shop/tài khoản để chọn.' };
  }
  if (c.type === 'pancake-pos') {
    const scopes = await discoverPancakePosScopes(c);
    return { supported: true, ok: true, scopes, ms: Date.now() - started,
      message: scopes.length
        ? `Quét thấy ${scopes.length} shop API Key có quyền. Admin tick đúng shop cần kết nối; app không tự chọn tất cả.`
        : 'API Key chưa thấy shop nào. Kiểm tra quyền của khóa.' };
  }
  const url = new URL(c.address);
  await assertPublicHost(url.hostname);
  const headers = connAuthHeaders(c, url);
  const { res, text } = await fetchLimited(url, { method: 'GET', headers }, 15000);
  if (res.status < 200 || res.status >= 400) {
    throw new Error(`Chưa quét được ${scopeLabel(c)} (HTTP ${res.status}). Kiểm tra địa chỉ danh sách và API Key.`);
  }
  const payload = parseMaybeJson(text);
  const scopes = payload ? extractScopes(payload, kind) : [];
  return { supported: true, ok: true, scopes, ms: Date.now() - started,
    message: scopes.length
      ? `Quét thấy ${scopes.length} ${scopeLabel(c)} API Key có quyền. Admin tick đúng mục cần kết nối; app không tự chọn tất cả.`
      : `Địa chỉ API chưa trả danh sách ${scopeLabel(c)} đọc được. Nhập địa chỉ endpoint danh sách shop/tài khoản của nền tảng.` };
}

async function resolveConnInput(body, existing) {
  if (!body.autoDetect) return { input: cleanConnInput(body, existing), detected: null, scan: null };
  const secret = body.clearSecret ? ''
    : (body.secret != null && String(body.secret) !== '' ? normalizeSecret(body.secret)
      : (existing ? existing.secret || '' : ''));
  if (!secret) throw new Error('Nhập API Key để app tự nhận nền tảng và quét shop.');
  const optionalName = String(body.name || '').trim();
  // Chuỗi kết nối PostgreSQL/Neon tự nhận từ chính khóa.
  if (/^postgres(ql)?:\/\//i.test(secret)) {
    let host = '';
    try { host = new URL(secret).hostname; } catch {}
    const type = /neon\.tech$/i.test(host) ? 'neon' : 'postgres';
    const input = cleanConnInput(Object.assign({}, body, {
      type, name: optionalName || (existing && existing.name) || '',
      purpose: body.purpose || (existing && existing.purpose) || 'Kết nối cơ sở dữ liệu',
      dept: body.dept || (existing && existing.dept) || 'Toàn hệ thống',
      address: secret, authType: 'none', headerName: '', secret
    }), existing);
    return { input, scan: null, detected: {
      type, typeLabel: CONN_TYPES[type], address: maskAddress(secret),
      authType: 'none', authLabel: 'Chuỗi kết nối trong khóa'
    } };
  }
  // Mặc định Vitot: thử Pancake POS MCP bằng X-Api-Key và quét shop.
  // Chỉ gửi khóa tới địa chỉ Pancake POS chính thức (hoặc env máy chủ),
  // không rải khóa sang nền tảng lạ để đoán.
  const candidate = {
    type: 'pancake-pos',
    address: process.env.VITOT_PANCAKE_POS_MCP_URL || 'https://mcp-pos.pancake.biz/mcp',
    authType: 'x-api-key', headerName: '', secret
  };
  let scan;
  try {
    scan = await discoverScopes(candidate);
  } catch (err) {
    const detail = err && err.message ? err.message : '';
    if (/từ chối API Key|giới hạn lượt|timeout/i.test(detail)) throw err;
    throw new Error('Chưa tự nhận được nền tảng từ API Key này' + (detail ? ' (' + detail.slice(0, 160) + ')' : '') + '. Kiểm tra khóa Pancake POS, hoặc mở Nâng cao để chọn nền tảng/địa chỉ/cách gửi khóa.');
  }
  const input = cleanConnInput(Object.assign({}, body, {
    type: 'pancake-pos',
    name: optionalName || (existing && existing.type === 'pancake-pos' ? existing.name : ''),
    purpose: body.purpose || (existing && existing.purpose) || 'Đồng bộ dữ liệu shop đã chọn',
    dept: body.dept || (existing && existing.dept) || 'Toàn hệ thống',
    address: candidate.address, authType: 'x-api-key', headerName: '', secret
  }), existing);
  return { input, scan, detected: {
    type: 'pancake-pos', typeLabel: 'Pancake POS',
    address: candidate.address, authType: 'x-api-key',
    authLabel: CONN_AUTH['x-api-key']
  } };
}
function applyScopeScan(conn, scan, actorName) {
  const now = new Date().toISOString();
  const previous = new Map((conn.availableScopes || []).map(x => [String(x.id), x]));
  const seen = new Set();
  const merged = (scan.scopes || []).map(x => {
    seen.add(String(x.id));
    return Object.assign({}, previous.get(String(x.id)) || {}, x, {
      id: String(x.id), permission: 'ok', lastSeenAt: now
    });
  });
  // Shop đã chọn nhưng lần quét mới không còn thấy: giữ trong danh sách,
  // đánh dấu mất quyền và ngừng đồng bộ, không tự xóa dữ liệu cũ.
  for (const old of conn.availableScopes || []) {
    if (!seen.has(String(old.id)) && (conn.selectedScopeIds || []).map(String).includes(String(old.id))) {
      merged.push(Object.assign({}, old, { permission: 'lost' }));
    }
  }
  conn.availableScopes = merged;
  conn.selectedScopeIds = (conn.selectedScopeIds || []).map(String)
    .filter(id => merged.some(x => String(x.id) === id));
  conn.scopeScan = {
    at: now, ok: !!scan.ok, supported: scan.supported !== false,
    count: (scan.scopes || []).length, ms: scan.ms || null,
    message: scan.message || '', by: actorName || 'Hệ thống'
  };
  return conn.scopeScan;
}
async function scanAndApply(conn, actorName) {
  try {
    const scan = await discoverScopes(conn);
    if (scan.supported) applyScopeScan(conn, scan, actorName);
    return scan;
  } catch (err) {
    conn.scopeScan = {
      at: new Date().toISOString(), ok: false, supported: !!scopeKind(conn),
      count: (conn.availableScopes || []).length, ms: null,
      message: err.message, by: actorName || 'Hệ thống'
    };
    return { supported: !!scopeKind(conn), ok: false, scopes: conn.availableScopes || [], message: err.message };
  }
}
function cleanSelectedScopeIds(body, conn) {
  const raw = Array.isArray(body.selectedScopeIds) ? body.selectedScopeIds : [];
  const allowed = new Set((conn.availableScopes || [])
    .filter(x => x.permission === 'ok').map(x => String(x.id)));
  const selected = [...new Set(raw.map(String))];
  const invalid = selected.filter(id => !allowed.has(id));
  if (invalid.length) throw new Error('Có shop/tài khoản đã chọn không còn trong danh sách quyền vừa quét. Quét lại rồi chọn lại.');
  return selected;
}
function applyScopeSelection(conn, body, actorName) {
  const before = new Set((conn.selectedScopeIds || []).map(String));
  const selected = cleanSelectedScopeIds(body, conn);
  const keepData = body.keepDataOnUnselect !== false;
  conn.keepDataOnUnselect = keepData;
  const now = new Date().toISOString();
  const removed = [...before].filter(id => !selected.includes(id));
  conn.removedScopes = Array.isArray(conn.removedScopes) ? conn.removedScopes : [];
  for (const id of removed) {
    const scope = (conn.availableScopes || []).find(x => String(x.id) === id);
    conn.removedScopes.unshift({
      id, name: scope ? scope.name : id, removedAt: now,
      keepData, dataAction: keepData ? 'keep' : 'delete-requested',
      by: actorName || 'Admin'
    });
  }
  conn.removedScopes = conn.removedScopes.slice(0, 50);
  conn.selectedScopeIds = selected;
  return { selected, removed, keepData };
}
let scopeRecheckRunning = false;
const autoSyncAttempted = new Set();
async function recheckConnectionScopes() {
  if (scopeRecheckRunning) return;
  scopeRecheckRunning = true;
  try {
    const data = connLoad();
    let changed = false;
    for (const conn of data.connections) {
      if (conn.enabled === false || !scopeKind(conn) || !conn.secret) continue;
      const dueMs = Math.max(1000, Number(process.env.VITOT_SCOPE_RECHECK_MS || 6 * 3600 * 1000));
      const lastScan = conn.scopeScan && Date.parse(conn.scopeScan.at || '');
      if (Number.isFinite(lastScan) && Date.now() - lastScan < dueMs) continue;
      const beforeIds = (conn.availableScopes || []).map(x => String(x.id) + ':' + (x.permission || 'ok')).join(',');
      const scan = await scanAndApply(conn, 'Hệ thống kiểm tra định kỳ');
      const afterIds = (conn.availableScopes || []).map(x => String(x.id) + ':' + (x.permission || 'ok')).join(',');
      conn.updatedAt = new Date().toISOString();
      changed = true;
      if (beforeIds !== afterIds || !scan.ok) {
        connAudit(null, 'Kiểm tra quyền shop định kỳ', conn, scan.message);
      }
    }
    if (changed) connSave();
  } catch (err) {
    console.error('[connections] kiểm tra quyền định kỳ lỗi:', err && err.message);
  } finally { scopeRecheckRunning = false; }
}
async function testConnection(c, selectedOverride) {
  const started = Date.now();
  if (c.type === 'pancake-pos') {
    // MCP không nhận GET thẳng (HTTP 400): kiểm tra bằng tools/call.
    const selected = Array.isArray(selectedOverride) ? selectedOverride : (c.selectedScopeIds || []);
    if (!selected.length) {
      const scopes = await discoverPancakePosScopes(c);
      return { ok: true, ms: Date.now() - started, shops: [],
        message: `Kết nối Pancake POS được, quét thấy ${scopes.length} shop. Tick đúng shop cần đồng bộ rồi lưu lựa chọn.` };
    }
    return syncPancakeSelectedShops(c, selected);
  }
  const url = new URL(c.address);
  await assertPublicHost(url.hostname);
  if (c.type === 'neon' || c.type === 'postgres') {
    const port = Number(url.port || 5432);
    await new Promise((resolve, reject) => {
      const sock = net.connect({ host: url.hostname, port, timeout: 8000 });
      sock.once('connect', () => { sock.destroy(); resolve(); });
      sock.once('timeout', () => { sock.destroy(); reject(new Error('Máy chủ dữ liệu phản hồi chậm.')); });
      sock.once('error', () => reject(new Error('Chưa nối được tới máy chủ dữ liệu.')));
    });
    return { ok: true, ms: Date.now() - started,
      message: 'Đọc thử: nối được tới máy chủ dữ liệu (chưa xác thực đăng nhập DB).' };
  }
  const headers = connAuthHeaders(c, url);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 9000);
  let res;
  try {
    res = await fetch(url, { method: 'GET', headers, redirect: 'manual', signal: ctl.signal });
    try { await res.body.cancel(); } catch {}
  } catch {
    throw new Error('Chưa đọc thử được địa chỉ API. Kiểm tra địa chỉ và mạng của nền tảng.');
  } finally { clearTimeout(timer); }
  const ms = Date.now() - started;
  if (res.status >= 200 && res.status < 400) {
    return { ok: true, ms, httpStatus: res.status,
      message: `Đọc thử thành công (HTTP ${res.status}).` };
  }
  if (res.status === 401 || res.status === 403) {
    return { ok: false, ms, httpStatus: res.status,
      message: `Nền tảng từ chối khóa (HTTP ${res.status}). Kiểm tra API Key và cách gửi khóa.` };
  }
  if (res.status === 404) {
    return { ok: false, ms, httpStatus: res.status,
      message: 'Nối được nền tảng nhưng địa chỉ API trả HTTP 404. Kiểm tra đường dẫn đọc thử.' };
  }
  if (res.status === 429) {
    return { ok: true, ms, httpStatus: res.status,
      message: 'Nối được nền tảng, đang bị giới hạn lượt gọi (HTTP 429).' };
  }
  return { ok: false, ms, httpStatus: res.status,
    message: `Đọc thử chưa đạt (HTTP ${res.status}).` };
}
async function handleConnections(req, res, url) {
  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401, { error: 'Chưa đăng nhập.', code: 'NO_SESSION' });
  const user = sess.rec.user || {};
  const isAdminUser = !!user.admin;
  const canRead = isAdminUser || !!user.director;
  if (!canRead) return sendJson(req, res, 403, { error: 'Chỉ Admin mới quản lí cổng kết nối.' });
  if (req.method !== 'GET') {
    if (!isAdminUser) return sendJson(req, res, 403, { error: 'Chỉ Admin mới thêm/sửa cổng kết nối. Giám đốc xem tổng quan.' });
    if (req.headers['x-vitot-request'] !== '1') {
      return sendJson(req, res, 403, { error: 'Yêu cầu chưa đúng nguồn app.' });
    }
  }
  let data;
  try { data = connLoad(); }
  catch {
    return sendJson(req, res, 500, {
      error: 'Kho cổng kết nối chưa mở được. Kiểm tra VITOT_CONNECTION_SECRET trên máy chủ.'
    });
  }
  const p = url.pathname;
  const listPayload = () => ({
    ok: true, canEdit: isAdminUser,
    types: CONN_TYPES, departments: CONN_DEPTS, authTypes: CONN_AUTH,
    connections: data.connections.map(publicConn),
    audit: data.audit.slice(0, 60),
    storage: process.env.VITOT_CONNECTION_SECRET
      ? 'Khóa mã hóa đặt bằng biến môi trường máy chủ.'
      : 'Khóa mã hóa tự tạo phía máy chủ. Đặt VITOT_CONNECTION_SECRET và kho lưu bền trên Render để cổng không mất khi redeploy.'
  });
  if (p === '/api/connections' && req.method === 'GET') {
    // Cổng cũ đã tick shop nhưng lỗi HTTP 400 do GET MCP: tự đồng bộ lại
    // đúng shop đã chọn một lần, Admin không phải tick lại.
    for (const conn of data.connections) {
      if (conn.type === 'pancake-pos' && conn.enabled !== false
          && (conn.selectedScopeIds || []).length && !conn.lastSync
          && !autoSyncAttempted.has(conn.id)) {
        autoSyncAttempted.add(conn.id);
        syncPancakeSelectedShops(conn, conn.selectedScopeIds)
          .then(r => {
            conn.lastSync = Object.assign({ at: new Date().toISOString() }, r);
            conn.lastTest = conn.lastSync;
            conn.updatedAt = conn.lastSync.at;
            connAudit(null, 'Đồng bộ shop đã chọn', conn, r.message);
            connSave();
          })
          .catch(err => {
            conn.lastSync = { at: new Date().toISOString(), ok: false, shops: [], message: err.message };
            conn.lastTest = conn.lastSync;
            connSave();
          });
      }
    }
    return sendJson(req, res, 200, listPayload());
  }
  const body = await readBody(req).catch(err => ({ __err: err.message }));
  if (body.__err) return sendJson(req, res, 400, { error: body.__err });
  try {
    if (p === '/api/connections/test-draft' && req.method === 'POST') {
      const resolved = await resolveConnInput(body, null);
      const draft = resolved.input;
      draft.availableScopes = (resolved.scan && resolved.scan.scopes) || [];
      const result = await testConnection(draft, body.selectedScopeIds);
      let scan = resolved.scan;
      if (!scan && scopeKind(draft)) {
        try { scan = await discoverScopes(draft); }
        catch (err) { scan = { supported: true, ok: false, scopes: [], message: err.message }; }
      }
      return sendJson(req, res, 200, { ok: result.ok, result, scan, detected: resolved.detected });
    }
    if (p === '/api/connections/scan-draft' && req.method === 'POST') {
      const resolved = await resolveConnInput(body, null);
      const draft = resolved.input;
      let scan = resolved.scan;
      if (!scan) {
        try { scan = await discoverScopes(draft); }
        catch (err) { scan = { supported: !!scopeKind(draft), ok: false, scopes: [], message: err.message }; }
      }
      return sendJson(req, res, 200, { ok: scan.ok, scan, detected: resolved.detected });
    }
    if (p === '/api/connections' && req.method === 'POST') {
      const resolved = await resolveConnInput(body, null);
      const input = resolved.input;
      const now = new Date().toISOString();
      const conn = Object.assign({ id: crypto.randomUUID() }, input, {
        lastTest: null, lastSync: null, availableScopes: [], selectedScopeIds: [],
        removedScopes: [], keepDataOnUnselect: body.keepDataOnUnselect !== false,
        scopeScan: null, createdAt: now, updatedAt: now,
        createdBy: user.name || 'Admin', updatedBy: user.name || 'Admin'
      });
      let scan = resolved.scan;
      if (scan && scan.supported) applyScopeScan(conn, scan, user.name || 'Admin');
      else if (scopeKind(conn)) scan = await scanAndApply(conn, user.name || 'Admin');
      let selection = { selected: [], removed: [], keepData: conn.keepDataOnUnselect };
      if (scan && scan.ok && Array.isArray(body.selectedScopeIds)) {
        selection = applyScopeSelection(conn, body, user.name || 'Admin');
      }
      if (body.test !== false) {
        try {
          const r = await testConnection(conn, selection.selected);
          conn.lastTest = Object.assign({ at: new Date().toISOString() }, r);
          if (conn.type === 'pancake-pos' && selection.selected.length) conn.lastSync = conn.lastTest;
        } catch (err) {
          conn.lastTest = { at: new Date().toISOString(), ok: false, message: err.message };
          if (conn.type === 'pancake-pos' && selection.selected.length) conn.lastSync = conn.lastTest;
        }
      }
      data.connections.unshift(conn);
      connAudit(user, 'Thêm cổng', conn,
        `${CONN_TYPES[conn.type]} · ${conn.dept} · ${conn.lastTest ? conn.lastTest.message : 'Chưa kiểm tra'}`
        + (scan ? ` · ${scan.message} · Đã chọn ${selection.selected.length} ${scopeLabel(conn)}` : ''));
      connSave();
      return sendJson(req, res, 201, Object.assign(listPayload(), { connection: publicConn(conn), scan, detected: resolved.detected }));
    }
    const m = p.match(/^\/api\/connections\/([0-9a-f-]{36})(?:\/(test|toggle|scan|scopes))?$/i);
    if (!m) return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
    const conn = data.connections.find(c => c.id === m[1]);
    if (!conn) return sendJson(req, res, 404, { error: 'Không còn cổng kết nối này.' });
    if (m[2] === 'test' && req.method === 'POST') {
      let result;
      try { result = await testConnection(conn); }
      catch (err) { result = { ok: false, message: err.message }; }
      conn.lastTest = Object.assign({ at: new Date().toISOString() }, result);
      if (conn.type === 'pancake-pos' && (conn.selectedScopeIds || []).length) conn.lastSync = conn.lastTest;
      conn.updatedAt = conn.lastTest.at;
      connAudit(user, 'Kiểm tra đọc thử', conn, result.message);
      connSave();
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), result }));
    }
    if (m[2] === 'scan' && req.method === 'POST') {
      const scan = await scanAndApply(conn, user.name || 'Admin');
      conn.updatedAt = new Date().toISOString();
      conn.updatedBy = user.name || 'Admin';
      connAudit(user, 'Quét quyền shop/tài khoản', conn, scan.message);
      connSave();
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), scan }));
    }
    if (m[2] === 'scopes' && req.method === 'POST') {
      if (!scopeKind(conn)) throw new Error('Loại kết nối này không có shop/tài khoản để chọn.');
      const selection = applyScopeSelection(conn, body, user.name || 'Admin');
      let sync = null;
      if (conn.type === 'pancake-pos') {
        try { sync = await syncPancakeSelectedShops(conn, selection.selected); }
        catch (err) { sync = { ok: false, shops: [], message: err.message }; }
        conn.lastSync = Object.assign({ at: new Date().toISOString() }, sync);
        conn.lastTest = conn.lastSync;
      }
      conn.updatedAt = new Date().toISOString();
      conn.updatedBy = user.name || 'Admin';
      const names = selection.selected.map(id => {
        const x = (conn.availableScopes || []).find(y => String(y.id) === id);
        return x ? x.name : id;
      });
      connAudit(user, 'Chọn shop/tài khoản đồng bộ', conn,
        `Chỉ đồng bộ ${selection.selected.length} ${scopeLabel(conn)}${names.length ? ': ' + names.join(', ') : ''}`
        + (selection.removed.length
          ? ` · Bỏ chọn ${selection.removed.length}, ${selection.keepData ? 'giữ dữ liệu cũ' : 'yêu cầu xóa dữ liệu đã đồng bộ của mục bỏ chọn'}`
          : '')
        + (sync ? ' · ' + sync.message : ''));
      connSave();
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), selection, sync }));
    }
    if (m[2] === 'toggle' && req.method === 'POST') {
      conn.enabled = !!body.enabled;
      conn.updatedAt = new Date().toISOString();
      conn.updatedBy = user.name || 'Admin';
      connAudit(user, conn.enabled ? 'Bật cổng' : 'Tắt cổng', conn, conn.enabled ? 'Đã bật' : 'Đã tắt');
      connSave();
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn) }));
    }
    if (!m[2] && req.method === 'PUT') {
      const beforeIdentity = [conn.type, conn.address, conn.authType, conn.headerName, conn.secret].join('|');
      const resolved = (body.autoDetect && body.secret)
        ? await resolveConnInput(body, conn)
        : { input: cleanConnInput(Object.assign({}, body, {
            type: body.type || conn.type,
            name: body.name != null && String(body.name).trim() ? body.name : conn.name,
            purpose: body.purpose || conn.purpose,
            dept: body.dept || conn.dept,
            address: body.address || conn.address,
            authType: body.authType || conn.authType,
            headerName: body.headerName != null ? body.headerName : conn.headerName,
            note: body.note != null ? body.note : conn.note,
            enabled: body.enabled != null ? body.enabled : conn.enabled
          }), conn), detected: null, scan: null };
      const input = resolved.input;
      Object.assign(conn, input, {
        updatedAt: new Date().toISOString(), updatedBy: user.name || 'Admin'
      });
      const afterIdentity = [conn.type, conn.address, conn.authType, conn.headerName, conn.secret].join('|');
      let scan = resolved.scan;
      if (scan && scan.supported) applyScopeScan(conn, scan, user.name || 'Admin');
      else if (scopeKind(conn) && (beforeIdentity !== afterIdentity || body.scanScopes)) {
        scan = await scanAndApply(conn, user.name || 'Admin');
      }
      if (Array.isArray(body.selectedScopeIds)) {
        if (scopeKind(conn) && !conn.scopeScan) scan = await scanAndApply(conn, user.name || 'Admin');
        applyScopeSelection(conn, body, user.name || 'Admin');
      }
      if (body.test) {
        try {
          const r = await testConnection(conn);
          conn.lastTest = Object.assign({ at: new Date().toISOString() }, r);
          if (conn.type === 'pancake-pos' && (conn.selectedScopeIds || []).length) conn.lastSync = conn.lastTest;
        } catch (err) {
          conn.lastTest = { at: new Date().toISOString(), ok: false, message: err.message };
          if (conn.type === 'pancake-pos' && (conn.selectedScopeIds || []).length) conn.lastSync = conn.lastTest;
        }
      }
      connAudit(user, 'Sửa cổng', conn,
        `${CONN_TYPES[conn.type]} · ${conn.dept}${body.secret ? ' · đã thay API Key' : ''}${body.clearSecret ? ' · đã xóa API Key' : ''}`);
      connSave();
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), scan, detected: resolved.detected }));
    }
    if (!m[2] && req.method === 'DELETE') {
      if (body.confirm !== true) return sendJson(req, res, 400, { error: 'Cần xác nhận xóa cổng kết nối.' });
      data.connections = data.connections.filter(c => c.id !== conn.id);
      connAudit(user, 'Xóa cổng', conn, `${CONN_TYPES[conn.type]} · ${conn.dept}`);
      connSave();
      return sendJson(req, res, 200, listPayload());
    }
    return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
  } catch (err) {
    return sendJson(req, res, 400, { error: err.message || 'Chưa thực hiện được.' });
  }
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
      status: ready ? 'ok' : 'build-missing',
      version: APP_VERSION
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
  if (url.pathname.startsWith('/api/connections')) {
    handleConnections(req, res, url).catch(err => {
      console.error('[connections]', err && err.message);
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

const SCOPE_RECHECK_MS = Math.max(1000,
  Number(process.env.VITOT_SCOPE_RECHECK_MS || 6 * 3600 * 1000));
setTimeout(() => { recheckConnectionScopes().catch(() => {}); },
  Math.min(SCOPE_RECHECK_MS, 60000)).unref();
setInterval(() => { recheckConnectionScopes().catch(() => {}); }, SCOPE_RECHECK_MS).unref();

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

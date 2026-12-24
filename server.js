'use strict';

/* Vitot Web Service v38: giao diện demo 100% + backend app cũ gộp
   trong cùng một service/repo. Mặc định backend cũ (backend/app-cu)
   chạy tiến trình con nội bộ 127.0.0.1, không phụ thuộc
   vitot.onrender.com; PIN/phân quyền/thiết bị/cổng vị trí/Neon/POS
   do backend cũ quyết định, token chỉ giữ phía server trong phiên
   cookie HttpOnly. VITOT_UPSTREAM chỉ còn đường dự phòng/rollback
   khi đặt rõ (lúc đó không spawn backend nội bộ). Ghi mặc định mở
   theo quyền backend cũ; khóa khẩn cấp VITOT_WRITES=0. Lịch nền
   backend cũ mặc định tắt (VITOT_LEGACY_BACKGROUND=1 mới bật) để
   chạy song song service cũ không chạy trùng. */

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const dns = require('node:dns').promises;
const net = require('node:net');
const path = require('node:path');
const zlib = require('node:zlib');
const { AsyncLocalStorage } = require('node:async_hooks');
const { execFileSync } = require('node:child_process');
const dataMetrics = new AsyncLocalStorage(); // đo lượt gọi/byte theo từng cổng
/* v97 June chốt 21/12/2026: app chỉ vận hành 08:00–21:00
   Asia/Bangkok. Ngoài khung, lịch nền không gọi Neon/POS/Shopee
   và không giữ ấm; người dùng chủ động mở/thao tác vẫn vào được.
   VITOT_OPERATING_NOW_MS chỉ để harness kiểm giờ biên. */
function vitotOperatingMinutes(date) {
  const base = date || (Number(process.env.VITOT_OPERATING_NOW_MS) > 0
    ? new Date(Number(process.env.VITOT_OPERATING_NOW_MS)) : new Date());
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone:'Asia/Bangkok',
    hour:'2-digit', minute:'2-digit', hour12:false }).formatToParts(base);
  const h = Number(parts.find(x => x.type === 'hour').value);
  const m = Number(parts.find(x => x.type === 'minute').value);
  return h * 60 + m;
}
function vitotInOperatingWindow(date) {
  const mins = vitotOperatingMinutes(date);
  return mins >= 8 * 60 && mins < 21 * 60;
}

const neonFeatureCtx = new AsyncLocalStorage();
const neonBuckets = new Map();
const NEON_GROUPS = { sale:'Sale', kho:'Kho', ship:'Ship', nhanvien:'Nhân viên' };
function neonDayKey(ms) {
  return new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Bangkok',
    year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date(ms || Date.now()));
}
function neonBytes(v) {
  try { return Buffer.byteLength(typeof v === 'string' ? v : JSON.stringify(v == null ? '' : v)); }
  catch { return 0; }
}
function neonGroupKey(c) {
  const id = String(c && c.id || '');
  if (id.startsWith('env-')) return id.slice(4);
  const label = typeof neonGroupOf === 'function' ? neonGroupOf(c) : '';
  return Object.keys(NEON_GROUPS).find(k => NEON_GROUPS[k] === label) || '';
}
function neonTrack(c, sent, received, ms, error, query) {
  if (/vitot_transfer_metrics/.test(String(query || ''))) return;
  /* Lượt tự đo (đếm bảng/đọc báo cáo) không tính vào số truyền
     vận hành, tránh mở panel là số tự phồng. */
  if (String(neonFeatureCtx.getStore() || '').startsWith('__')) return;
  const dept = neonGroupKey(c); if (!dept) return;
  const day = neonDayKey();
  const rawFeature = neonFeatureCtx.getStore() || 'Tải dữ liệu màn';
  /* v31: mốc epoch Kho-2 — số đo mới mang tiền tố để tách lỗi kỳ
     hiện tại sau cắt khỏi lỗi tích lũy trước cắt, không xóa lịch sử. */
  const feature = dept === 'kho' ? 'Kho-2 · ' + rawFeature : rawFeature;
  const key = day + '|' + dept + '|' + feature;
  let b = neonBuckets.get(key);
  if (!b) { b = { day, dept, feature, sent:0, received:0, queries:0, errors:0, ms:0 };
    neonBuckets.set(key, b); }
  b.sent += sent || 0; b.received += received || 0; b.queries++;
  if (error) b.errors++;
  b.ms += Math.max(0, ms || 0);
}
function neonRequeue(r) {
  const key = r.day + '|' + r.dept + '|' + r.feature;
  const cur = neonBuckets.get(key);
  if (cur) { cur.sent += r.sent; cur.received += r.received;
    cur.queries += r.queries; cur.errors += r.errors; cur.ms += r.ms; }
  else neonBuckets.set(key, r);
}
let neonFlushBusy = false;
const neonMetricsTableReady106 = new Set(); /* v106 tạo bảng metrics một lần/process/Neon */
async function neonFlushMetrics() {
  if (!METRICS_ENABLED85) { neonBuckets.clear(); return; } /* v85 secondary không ghi metrics */
  if (neonFlushBusy || !neonBuckets.size) return;
  neonFlushBusy = true;
  const rows = [...neonBuckets.values()]; neonBuckets.clear();
  try {
    for (const dept of Object.keys(NEON_GROUPS)) {
      const mine = rows.filter(r => r.dept === dept);
      const conn = typeof envNeonConn === 'function' ? envNeonConn(dept) : null;
      if (!mine.length) continue;
      if (!conn) { mine.forEach(r => neonRequeue(r)); continue; }
      let metricsDone106 = 0;
      try {
        if (!neonMetricsTableReady106.has(dept)) {
          await neonQuery(conn, `CREATE TABLE IF NOT EXISTS vitot_transfer_metrics (
            day_key text NOT NULL, feature text NOT NULL,
            sent_bytes bigint NOT NULL DEFAULT 0, received_bytes bigint NOT NULL DEFAULT 0,
            queries bigint NOT NULL DEFAULT 0, errors bigint NOT NULL DEFAULT 0,
            duration_ms bigint NOT NULL DEFAULT 0, updated_ms bigint NOT NULL DEFAULT 0,
            PRIMARY KEY(day_key, feature))`, []);
          neonMetricsTableReady106.add(dept);
        }
        /* v106: một INSERT lô cho mọi feature của Neon, thay N lượt. */
        for (let i = 0; i < mine.length; i += 100) {
          const part = mine.slice(i, i + 100), params = [], now106 = Date.now();
          const values = part.map(r => {
            const b = params.length;
            params.push(r.day, r.feature, r.sent, r.received, r.queries,
              r.errors, r.ms, now106);
            return '(' + Array.from({ length:8 },
              (_, k) => '$' + (b + k + 1)).join(',') + ')';
          });
          await neonQuery(conn, `INSERT INTO vitot_transfer_metrics
            (day_key,feature,sent_bytes,received_bytes,queries,errors,duration_ms,updated_ms)
            VALUES ${values.join(',')}
            ON CONFLICT(day_key,feature) DO UPDATE SET
            sent_bytes=vitot_transfer_metrics.sent_bytes+EXCLUDED.sent_bytes,
            received_bytes=vitot_transfer_metrics.received_bytes+EXCLUDED.received_bytes,
            queries=vitot_transfer_metrics.queries+EXCLUDED.queries,
            errors=vitot_transfer_metrics.errors+EXCLUDED.errors,
            duration_ms=vitot_transfer_metrics.duration_ms+EXCLUDED.duration_ms,
            updated_ms=EXCLUDED.updated_ms`, params);
          metricsDone106 = i + part.length;
        }
      } catch { neonMetricsTableReady106.delete(dept);
        mine.slice(metricsDone106).forEach(r => neonRequeue(r)); }
    }
  } finally { neonFlushBusy = false; }
}
setInterval(() => { if (vitotInOperatingWindow()) neonFlushMetrics().catch(() => {}); }, 60000).unref(); /* v95 gom 60s; v97 ngoài 08:00–21:00 không chạm Neon */
const neonStorageCache = new Map();
async function neonStorageReport(conn, dept) {
  const cached = dept && neonStorageCache.get(dept);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) return cached.value;
  const value = await neonFeatureCtx.run('__report__', () => neonStorageReportFresh(conn));
  if (dept) neonStorageCache.set(dept, { at: Date.now(), value });
  return value;
}
async function neonStorageReportFresh(conn) {
  if (!conn) return { configured:false, tables:0, records:0, largest:[], error:'Chưa gắn Neon.' };
  try {
    const tables = await neonQuery(conn,
      `SELECT table_schema, table_name FROM information_schema.tables
       WHERE table_type='BASE TABLE'
         AND table_schema NOT IN ('pg_catalog','information_schema')
       ORDER BY table_schema, table_name`, []);
    const counts = [];
    // Đếm thật từng bảng trong một lượt UNION ALL; lỗi một bảng thì
    // đếm riêng để báo đúng bảng lỗi, không làm mất cả nguồn.
    if (tables.length) {
      const sql = tables.map((t,i) =>
        `SELECT ${i} AS idx, count(*)::bigint AS n FROM ${quoteIdent(t.table_schema)}.${quoteIdent(t.table_name)}`
      ).join(' UNION ALL ');
      try {
        const rows = await neonQuery(conn, sql, []);
        const byIdx = new Map(rows.map(r => [Number(r.idx), Number(r.n)||0]));
        tables.forEach((t,i) => counts.push({ schema:t.table_schema, table:t.table_name,
          records:byIdx.get(i)||0, ok:true }));
      } catch {
        for (const t of tables) {
          try {
            const rows = await neonQuery(conn,
              `SELECT count(*)::bigint AS n FROM ${quoteIdent(t.table_schema)}.${quoteIdent(t.table_name)}`, []);
            counts.push({ schema:t.table_schema, table:t.table_name,
              records:Number(rows[0] && rows[0].n)||0, ok:true });
          } catch (e) {
            counts.push({ schema:t.table_schema, table:t.table_name, records:0, ok:false,
              error:String(e && e.message || e).slice(0,180) });
          }
        }
      }
    }
    const ok = counts.filter(x => x.ok);
    return { configured:true, tables:counts.length,
      tablesOk:ok.length, tablesError:counts.length-ok.length,
      records:ok.reduce((a,x)=>a+x.records,0),
      largest:ok.slice().sort((a,b)=>b.records-a.records).slice(0,5),
      errors:counts.filter(x=>!x.ok).slice(0,5),
      exact:counts.every(x=>x.ok) };
  } catch (e) {
    return { configured:true, tables:0, records:0, largest:[],
      error:String(e && e.message || e).slice(0,180), exact:false };
  }
}
async function neonTransferReport(req) {
  // Backend con giữ bucket riêng; yêu cầu flush trước khi đọc để số
  // hôm nay không thiếu tối đa 20 giây cuối. Lỗi flush không chặn báo cáo.
  if (req && LEGACY_INTERNAL) {
    try { await upstream(req, 'POST', '/api/internal/neon-flush', {}, null,
      { 'X-Vitot-Internal': INTERNAL_SYNC_SECRET }); } catch {}
  }
  await neonFlushMetrics().catch(() => {});
  const today = neonDayKey();
  const d7 = neonDayKey(Date.now() - 6 * 86400000);
  const monthStart = today.slice(0, 7) + '-01';
  const from = d7 < monthStart ? d7 : monthStart;
  const groups = [];
  for (const dept of Object.keys(NEON_GROUPS)) {
    const conn = envNeonConn(dept);
    let rows = [], error = '';
    if (conn) {
      try {
        rows = await neonQuery(conn,
          'SELECT day_key, feature, sent_bytes, received_bytes, queries, errors, duration_ms FROM vitot_transfer_metrics WHERE day_key >= $1 ORDER BY day_key, feature',
          [from]);
      } catch (e) {
        if (!/does not exist|relation/i.test(String(e.message || e)))
          error = String(e.message || e).slice(0, 180);
      }
    }
    const all = rows.map(r => ({ day:String(r.day_key), dept, feature:String(r.feature),
      sent:Number(r.sent_bytes)||0, received:Number(r.received_bytes)||0,
      queries:Number(r.queries)||0, errors:Number(r.errors)||0, ms:Number(r.duration_ms)||0 }));
    for (const b of neonBuckets.values()) if (b.dept === dept) all.push({ ...b });
    const period = (start) => {
      const mine = all.filter(r => r.day >= start && r.day <= today);
      const sent = mine.reduce((a,r)=>a+r.sent,0);
      const received = mine.reduce((a,r)=>a+r.received,0);
      const queries = mine.reduce((a,r)=>a+r.queries,0);
      const byFeature = {};
      mine.forEach(r => { const name = String(r.feature).replace(/^Kho-2 · /, '');
        byFeature[name] = (byFeature[name]||0) + r.sent + r.received; });
      const ranked = Object.entries(byFeature).sort((a,b)=>b[1]-a[1]);
      const top = ranked[0] || null;
      const isCur = r => dept !== 'kho' || String(r.feature).startsWith('Kho-2 · ');
      const errorsCurrent = mine.filter(isCur).reduce((a,r)=>a+r.errors,0);
      const errorsAccumulated = mine.filter(r=>!isCur(r)).reduce((a,r)=>a+r.errors,0);
      return { sent, received, total:sent+received, queries,
        errors:errorsCurrent, errorsCurrent, errorsAccumulated,
        errorsScope:dept==='kho' ? 'Lỗi kỳ hiện tại sau cắt Kho-2' : 'Lỗi trong kỳ',
        avgBytes:queries ? Math.round((sent+received)/queries) : 0,
        topFeature:top ? { name:top[0], bytes:top[1] } : null,
        topFeatures:ranked.slice(0,3).map(([name,bytes]) => ({ name, bytes })) };
    };
    const todayP = period(today);
    groups.push({ key:dept, label:NEON_GROUPS[dept], project:dept==='kho'?'vitot-kho-2':'', configured:!!conn, error,
      storage:await neonStorageReport(conn, dept),
      warningLimitBytes:100*1024*1024,
      today:todayP, days7:period(d7), month:period(monthStart),
      warningPct:Math.round(todayP.total/(100*1024*1024)*1000)/10,
      /* Dự kiến cuối ngày theo nhịp trung bình từ 00:00
         Asia/Bangkok tới lúc đo (tối thiểu 1 giờ để sáng sớm
         không phóng đại); chỉ là dự kiến, không phải số thật. */
      ...(() => {
        const startMs = Date.parse(today + 'T00:00:00+07:00');
        const elapsedH = Math.max(1, (Date.now() - startMs) / 3600000);
        const pace = todayP.total / elapsedH;
        const projected = Math.round(pace * 24);
        return { elapsedHours:Math.round(elapsedH*10)/10,
          paceBytesPerHour:Math.round(pace),
          projectedTotal:projected,
          projectedPct:Math.round(projected/(100*1024*1024)*1000)/10,
          hoursToLimit:pace > 0 && todayP.total < 100*1024*1024
            ? Math.round(((100*1024*1024 - todayP.total) / pace) * 10) / 10 : null };
      })() });
  }
  return { ok:true, measuredAt:new Date().toISOString(), today, resetAt:today+'T00:00:00+07:00', resetRule:'Reset mỗi ngày 00:00 Asia/Bangkok; số hôm nay chỉ tính day_key hôm nay, bền qua deploy trong vitot_transfer_metrics từng Neon.',
    warningLimitMb:100,
    note:'Số app đo từ byte SQL/tham số gửi và byte kết quả nhận ở máy chủ app; chưa gồm TLS/giao thức PostgreSQL và truyền nội bộ Neon. Mốc 100 MB/ngày mỗi Neon là cảnh báo vận hành của Vitot, không phải hạn mức Neon.',
    neonLimitNote:'Hạn mức Neon Free thật tính riêng theo từng dự án trên Neon Console (truyền dữ liệu tháng, dung lượng lưu và CU-hrs); thanh 100 MB không thay số Neon Console.',
    groups };
}

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'dist');
const INDEX_FILE = path.join(PUBLIC_DIR, 'index.html');
/* Render có thể đổi nguồn/build command ngoài render.yaml; dist/ không
   commit Git nên server tự build đồng bộ nếu thiếu, tránh màn 503
   'Chưa build giao diện' khi start trực tiếp node server.js. */
(function ensureDistBuilt() {
  const needed = [INDEX_FILE, path.join(PUBLIC_DIR, 'assets', 'app.js'), path.join(PUBLIC_DIR, 'assets', 'app.css')];
  if (needed.every(f => fs.existsSync(f))) return;
  console.log('[build] Thiếu dist/, tự chạy build giao diện trước khi start…');
  execFileSync(process.execPath, [path.join(ROOT, 'tools', 'gen-screen-registry.mjs')], { cwd: ROOT, stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build-static.mjs')], { cwd: ROOT, stdio: 'inherit' });
})();
const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 4173);
/* v38 — MỘT địa chỉ chính duy nhất vitot.onrender.com (June chốt
   20/12): backend đăng nhập chạy nội bộ cùng service, không gọi
   chéo vitot-vn và không tự gọi vòng chính mình. Env cũ còn sót
   VITOT_UPSTREAM trỏ vitot/vitot-vn.onrender.com hoặc chính host
   Render này bị BỎ QUA (không xóa cấu hình/dữ liệu), tự chữa về
   backend nội bộ. Upstream ngoài khác chỉ dùng khi Admin đặt rõ
   VITOT_ALLOW_EXTERNAL_UPSTREAM=1 (rollback có chủ đích). */
const UPSTREAM_RAW = String(process.env.VITOT_UPSTREAM || '').trim().replace(/\/+$/, '');
function upstreamHostOf(v) { try { return new URL(v).hostname.toLowerCase(); } catch { return ''; } }
const SELF_HOSTS = new Set(['vitot.onrender.com', 'vitot-vn.onrender.com',
  String(process.env.RENDER_EXTERNAL_HOSTNAME || '').toLowerCase(),
  upstreamHostOf(process.env.RENDER_EXTERNAL_URL || '')].filter(Boolean));
const UPSTREAM_HOST = upstreamHostOf(UPSTREAM_RAW);
const UPSTREAM_IGNORED = !!UPSTREAM_RAW && (SELF_HOSTS.has(UPSTREAM_HOST)
  || process.env.VITOT_ALLOW_EXTERNAL_UPSTREAM !== '1');
const UPSTREAM_EXPLICIT = UPSTREAM_IGNORED ? '' : UPSTREAM_RAW;
if (UPSTREAM_IGNORED) console.log('[legacy] Bỏ qua VITOT_UPSTREAM cũ (địa chỉ chính duy nhất, tránh gọi vòng/chéo service); dùng backend nội bộ. Cấu hình gốc không bị xóa.');
/* VITOT_LEGACY_INTERNAL=0 còn sót mà không có upstream ngoài hợp lệ
   từng làm đăng nhập chết 'Chưa kết nối máy chủ' — tự bật nội bộ. */
const LEGACY_INTERNAL = !UPSTREAM_EXPLICIT;
/* v85 MỘT NHÀ BẰNG CẤU HÌNH: VITOT_HOME_ROLE=primary|secondary.
   Hostname/custom domain .click không suy vai trò. Thiếu vai trò
   giữ hành vi cũ để deploy trước khi đặt env không khóa nhầm nhà
   chính; secondary ép tắt ghi/nền kể cả cờ cũ còn sót =1. */
const HOME_ROLE85 = ['primary','secondary'].includes(String(process.env.VITOT_HOME_ROLE || '').trim().toLowerCase())
  ? String(process.env.VITOT_HOME_ROLE).trim().toLowerCase() : 'unset';
const HOME_SECONDARY85 = HOME_ROLE85 === 'secondary';
const HOME_PRIMARY85 = HOME_ROLE85 === 'primary';
const LEGACY_BACKGROUND = HOME_SECONDARY85 ? false
  : HOME_PRIMARY85 ? true : process.env.VITOT_LEGACY_BACKGROUND === '1';
const SHIPNOTE_BACKGROUND = false; /* v85 bỏ hàng chờ ghi chú nền/cờ hostname */
const WRITES_ENABLED = HOME_SECONDARY85 ? false
  : HOME_PRIMARY85 ? true : process.env.VITOT_WRITES !== '0';
const PARENT_BACKGROUND = HOME_SECONDARY85 ? false
  : HOME_PRIMARY85 ? true
  : process.env.VITOT_BACKGROUND === '1' || LEGACY_BACKGROUND;
const ACTIVITY_ENABLED85 = !HOME_SECONDARY85;
const METRICS_ENABLED85 = !HOME_SECONDARY85;
if (HOME_ROLE85 === 'unset') console.log('[home-role] Chưa đặt VITOT_HOME_ROLE=primary|secondary; giữ hành vi cờ cũ, chưa khóa một nhà.');
const legacyState = { child: null, port: 0, ready: false, restarts: 0, stopping: false, error: '', exitCode: null, probing: false,
  dbError: false, dbSuspectAt: 0, dbHealth: null, dbProbing: false, dbProbeTimer: null };
const INTERNAL_SYNC_SECRET = crypto.randomBytes(32).toString('hex');
/* Chẩn đoán env chỉ theo TÊN + có/không, tuyệt đối không log giá trị. */
const LEGACY_ENV_NAMES = ['DATABASE_URL','DATABASE_URL_SHIP','DATABASE_URL_KHO','DATABASE_URL_SALE','DATABASE_URL_NHAN_VIEN','DATABASE_URL_NHAN_VIEN_2','GOOGLE_SERVICE_ACCOUNT_JSON','STAFF_PIN_SECRET','SHIP_POS_KEY_SECRET','CONN_MANUAL_SECRET','VITOT_CONNECTION_SECRET','VITOT_UPSTREAM','VITOT_LEGACY_PORT','VITOT_HOME_ROLE','VITOT_LEGACY_BACKGROUND','VITOT_BACKGROUND','VITOT_WRITES','GEMINI_API_KEY','GEMINI_MODEL'];
function legacyEnvPresence(){ const o={}; for(const n of LEGACY_ENV_NAMES) o[n]=!!String(process.env[n]||'').trim(); return o; }
console.log('[legacy] Env backend nội bộ (chỉ tên, không giá trị):', JSON.stringify(legacyEnvPresence()));
function upstreamBase() {
  if (UPSTREAM_EXPLICIT) return UPSTREAM_EXPLICIT;
  return legacyState.port ? `http://127.0.0.1:${legacyState.port}` : '';
}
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
  ship: 'ship', giaohang: 'ship', thungan: 'thungan', ketoan: 'ketoan',
  ketoannb: 'ketoan', ketoannoibo: 'ketoan', ketoanth: 'ketoan-th',
  ketoantonghop: 'ketoan-th', hcns: 'hcns', nhansu: 'hcns',
  quantri: 'quantri', quantritoiuu: 'quantri', quantriutoiuu: 'quantri', quantrioptimal: 'quantri',
  mkt: 'mkt', mktads: 'mkt', marketing: 'mkt', shopee: 'shopee',
  giamdoc: 'giamdoc', director: 'giamdoc'
};
function deptKeyOf(v) {
  return String(v || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '');
}

const sessions = new Map(); // sid cũ -> {token, user, createdAt, expiresAt} (tương thích phiên trước v7)
const loginAttemptCache = new Map(); // chống gửi trùng đốt lượt thử PIN upstream
const tokenUserCache = new Map(); // sha256(token) -> {user, at} — chỉ đệm, nguồn thật là /api/me app cũ
const presenceSessions = new Map(); // sha256(token) -> phiên online thật (heartbeat), không lưu token/PIN
const PRESENCE_TTL_MS = 75 * 1000;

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
  '.webmanifest': 'application/manifest+json; charset=utf-8',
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

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > (maxBytes || 64 * 1024)) { reject(new Error('Dữ liệu gửi lên quá lớn.')); req.destroy(); return; }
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

function readRawBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > (maxBytes || 3 * 1024 * 1024)) { reject(new Error('Ảnh gửi lên quá lớn.')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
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
    if (i > 0) {
      const raw = part.slice(i + 1).trim();
      try { out[part.slice(0, i).trim()] = decodeURIComponent(raw); }
      catch { out[part.slice(0, i).trim()] = raw; } // cookie hỏng không làm 500 màn đăng nhập
    }
  });
  return out;
}

function getSession(req) {
  const sid = parseCookies(req)[COOKIE_NAME];
  if (!sid) return null;
  if (sid.startsWith('t1.')) {
    /* v1.191226.7: cookie phiên chứa token app cũ (HttpOnly, Secure
       khi HTTPS) để phiên KHÔNG mất khi máy chủ cập nhật/redeploy —
       trước đây phiên nằm Map bộ nhớ, redeploy là bị đá về đăng nhập
       và mất màn đang thao tác. Quyền luôn xác minh lại qua /api/me. */
    try {
      const token = Buffer.from(sid.slice(3), 'base64url').toString('utf8');
      if (token) return { sid, rec: { token, user: null } };
    } catch {}
    return null;
  }
  const rec = sessions.get(sid);
  if (!rec) return null;
  if (rec.expiresAt < Date.now()) { sessions.delete(sid); return null; }
  return { sid, rec };
}
async function resolveSessionUser(req, sess) {
  if (!sess) return null;
  if (sess.rec.user) return sess.rec.user;
  const hash = crypto.createHash('sha256').update(sess.rec.token).digest('hex');
  const hit = tokenUserCache.get(hash);
  if (hit && Date.now() - hit.at < 60000) { sess.rec.user = hit.user; return hit.user; }
  const up = await upstream(req, 'GET', '/api/me', null, sess.rec.token);
  if (up.status !== 200) return null;
  const user = mapUser(up.json.user);
  if (!user) return null;
  tokenUserCache.set(hash, { user, at: Date.now() });
  sess.rec.user = user;
  return user;
}

function pruneSessions() {
  const now = Date.now();
  for (const [sid, rec] of sessions) if (rec.expiresAt < now) sessions.delete(sid);
}

/* Gọi app cũ phía server. Chuyển tiếp IP/UA thật để luật IP nước
   ngoài, IP nội bộ theo bộ phận và thiết bị của app cũ áp đúng. */
function upstreamOnce(req, method, apiPath, body, token, extraHeaders) {
  return new Promise((resolve, reject) => {
    let url;
    try { url = new URL(upstreamBase() + apiPath); } catch { reject(new Error('Cấu hình máy chủ đăng nhập chưa đúng.')); return; }
    const payload = body == null ? null : (Buffer.isBuffer(body) ? body : Buffer.from(JSON.stringify(body)));
    const headers = {
      Accept: 'application/json',
      'User-Agent': String(req.headers['user-agent'] || 'VitotWeb/1.0'),
      'X-Forwarded-For': clientIp(req),
      'X-Real-IP': clientIp(req)
    };
    if (payload) {
      headers['Content-Type'] = (extraHeaders && extraHeaders['Content-Type']) || 'application/json';
      headers['Content-Length'] = payload.length;
    }
    if (token) headers.Authorization = `Bearer ${token}`;
    if (extraHeaders) Object.assign(headers, extraHeaders);
    const lib = url.protocol === 'http:' ? http : https;
    const up = lib.request(url, { method, headers, timeout: apiPath==='/api/admin/migrate-kho'?290000:25000 }, upRes => {
      const chunks = [];
      upRes.on('data', c => chunks.push(c));
      upRes.on('end', () => {
        const buffer = Buffer.concat(chunks);
        const text = buffer.toString('utf8');
        let json = {};
        try { json = text ? JSON.parse(text) : {}; } catch { json = {}; }
        resolve({ status: upRes.statusCode || 502, json, buffer,
          headers: upRes.headers || {} });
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

/* Chờ backend nội bộ sẵn sàng (khởi động lạnh/spawn lại) thay vì
   báo 'Chưa kết nối máy chủ đăng nhập' ngay khi legacyReady=false.
   Chỉ chờ tối đa ~20 giây rồi vẫn thử gọi một lần. */
async function waitLegacyReady(timeoutMs) {
  if (!LEGACY_INTERNAL || legacyReady()) return;
  const deadline = Date.now() + (timeoutMs || 20000);
  while (Date.now() < deadline) {
    if (legacyReady()) return;
    if (legacyState.port && await probeLegacy()) return;
    await new Promise(r => setTimeout(r, 250));
  }
}
async function upstream(req, method, apiPath, body, token, extraHeaders) {
  await waitLegacyReady(20000);
  try { return await upstreamOnce(req, method, apiPath, body, token, extraHeaders); }
  catch (err) {
    /* Backend nội bộ vừa spawn lại giữa chừng: chờ sẵn sàng, thử lại
       đúng một lần. Đăng nhập PIN có chống gửi trùng phía trên nên
       không đốt thêm lượt khi request đầu chưa tới được backend. */
    if (!LEGACY_INTERNAL) throw err;
    /* v23: không retry mù mutation — backend có thể đã ghi mà đáp
       mất, gửi lại là ghi đôi. Chỉ GET/HEAD và đăng nhập (chống
       trùng phía trên) mới thử lại. */
    if (!['GET','HEAD'].includes(String(method).toUpperCase())
        && !/^\/api\/(auth\/)?login/.test(apiPath)) throw err;
    await waitLegacyReady(10000);
    if (!legacyReady()) throw err;
    return upstreamOnce(req, method, apiPath, body, token, extraHeaders);
  }
}

/* v50: MỘT nguồn sự thật cho công tắc thiết bị — cài đặt hệ thống
   explicit (devicePolicyUpdatedAt>0, chỉ ghi khi Admin thật lưu mục
   Bảo mật). v48/v49 vẫn chặn Hoàng Thị Quỳnh dù June đã tắt vì:
   (1) tài khoản June dept quantri + vai trò Admin cờ admin=false bị
   ACL /api/settings + snapshot chặn, lần tắt không thành explicit;
   (2) snapshot incidental từ thiết bị/màn khác còn deviceRegister
   mặc định true, updatedAt mới hơn, thắng snapshot đã tắt;
   (3) cache đồng bộ 60s + cache lượt đăng nhập bị chặn giữ kết quả
   cũ qua lần đổi công tắc/backend spawn lại.
   Luật v50: explicit thắng tuyệt đối, snapshot không bao giờ lật
   explicit. Chưa có explicit thì snapshot Admin/Quản trị từng tắt
   (false) thắng mọi snapshot true incidental — June đã tắt là tắt,
   tự chữa thành explicit khi đồng bộ; muốn bật lại phải lưu Bảo
   mật thật (đường explicit). Tắt = bỏ chặn mọi tài khoản, máy
   dùng chung đăng nhập được. */
let devicePolicySyncCache={key:'',at:0};
function devicePolicyFromStore(){
  try{
    const data=connLoad();
    const sec=data&&data.settings&&data.settings.system&&data.settings.system.security;
    const explicitAt=sec?Number(sec.devicePolicyUpdatedAt||0):0;
    if(sec&&typeof sec.deviceRegister==='boolean'&&explicitAt>0)
      return {deviceRegister:sec.deviceRegister,shipDeviceExempt:sec.shipDeviceExempt!==false,at:explicitAt,source:'system'};
    const records=data&&data.workflow&&Array.isArray(data.workflow.records)?data.workflow.records:[];
    let off=null,on=null;
    for(const rec of records){
      if(rec&&rec.deleted)continue;
      const st=rec&&rec.payload&&rec.payload.state&&rec.payload.state.settings;
      if(!st||typeof st.deviceRegister!=='boolean')continue;
      if(!(rec.dept==='admin'||rec.dept==='quantri'))continue;
      const at=Date.parse(rec.updatedAt||rec.createdAt||'')||0;
      const v={deviceRegister:st.deviceRegister,shipDeviceExempt:st.shipDeviceExempt!==false,at,source:'snapshot'};
      if(st.deviceRegister===false){if(!off||at>=off.at)off=v;}
      else if(!on||at>=on.at)on=v;
    }
    if(off)return off;
    if(on)return on;
    if(sec&&typeof sec.deviceRegister==='boolean')
      return {deviceRegister:sec.deviceRegister,shipDeviceExempt:sec.shipDeviceExempt!==false,at:0,source:'system-default'};
    return null;
  }catch{return null;}
}
function persistDevicePolicyExplicit(v){
  try{
    const data=connLoad();
    if(!data.settings||typeof data.settings!=='object')data.settings={};
    if(!data.settings.system||typeof data.settings.system!=='object')data.settings.system={};
    if(!data.settings.system.security||typeof data.settings.system.security!=='object')
      data.settings.system.security={};
    const sec=data.settings.system.security;
    sec.deviceRegister=!!v.deviceRegister;
    sec.shipDeviceExempt=v.shipDeviceExempt!==false;
    sec.devicePolicyUpdatedAt=Date.now();
    connSave();
  }catch(e){console.error('[device-policy] Ghi explicit lỗi:',e.message);}
}
async function syncDevicePolicy(req,force,values){
  if(!LEGACY_INTERNAL)return null;
  const v=values||devicePolicyFromStore(); if(!v)return null;
  /* Tự chữa: giá trị suy từ snapshot (June tắt thời snapshot) ghi
     thành explicit ngay, từ nay snapshot incidental không lật được. */
  if(!values&&v.source==='snapshot')persistDevicePolicyExplicit(v);
  const key=JSON.stringify([!!v.deviceRegister,v.shipDeviceExempt!==false]);
  /* Không cache bỏ qua đồng bộ nữa: backend con spawn lại/restart
     revert settings thì lượt đăng nhập kế tiếp đồng bộ lại ngay.
     Chỉ gộp các lượt đồng bộ trùng đang chạy trong 2 giây. */
  if(!force&&devicePolicySyncCache.key===key&&Date.now()-devicePolicySyncCache.at<2000)return v;
  const up=await upstream(req,'POST','/api/internal/device-policy',
    {deviceRegister:!!v.deviceRegister,shipDeviceExempt:v.shipDeviceExempt!==false},
    null,{'X-Vitot-Internal':INTERNAL_SYNC_SECRET});
  console.log('[device-policy] Đồng bộ công tắc thiết bị:',v.deviceRegister?'bật':'tắt',
    'nguồn',v.source||'explicit','HTTP',up.status);
  if(up.status>=200&&up.status<300){
    if(devicePolicySyncCache.key&&devicePolicySyncCache.key!==key)loginAttemptCache.clear();
    devicePolicySyncCache={key,at:Date.now()};
  }
  return v;
}

function mapUser(user) {
  if (!user || typeof user !== 'object') return null;
  let dept = DEPT_MAP[deptKeyOf(user.dept)]
    || DEPT_MAP[deptKeyOf(user.boPhan)]
    || DEPT_MAP[deptKeyOf(user.deptLabel)] || '';
  /* Bộ phận tài khoản thắng cờ quyền: Admin/HCNS vẫn vào đúng
     bộ phận của mình; cờ chỉ dùng khi tài khoản không ghi bộ phận. */
  if (!dept && user.director) dept = 'giamdoc';
  else if (!dept && user.admin) dept = 'admin';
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

/* v49: một chuẩn Admin dùng chung — June dept quantri + vai trò
   Admin có cờ admin=false từ backend, trước đây bị cắt ACL/
   connections/ghi nhân sự dù là Admin hệ thống. */
function isAdminLike(user) {
  if (!user) return false;
  return !!user.admin || !!user.director
    || ['admin','giamdoc'].includes(user.dept)
    || (user.dept === 'quantri' && /\badmin\b/i.test(String(user.role || '')));
}

/* v2.201226.14: Admin THẬT cho Cài đặt/Kết nối/lịch/device-policy.
   Chỉ cờ admin, bộ phận admin, hoặc Quản trị + vai trò Admin.
   Giám đốc (cờ director / bộ phận giamdoc) KHÔNG tự thành Admin:
   chỉ xem tổng quan, không sửa hệ thống. Tài khoản vừa có cờ
   admin vừa director thì vẫn là Admin thật theo cờ admin. */
function isTrueAdmin(user) {
  if (!user) return false;
  return !!user.admin || user.dept === 'admin'
    || (user.dept === 'quantri' && /\badmin\b/i.test(String(user.role || '')));
}
function isDirectorUser(user) {
  return !!user && (!!user.director || user.dept === 'giamdoc')
    && !isTrueAdmin(user);
}

/* ===== v2.221226.40 ĐO HOẠT ĐỘNG 06:00–22:00 Asia/Bangkok =====
   June chốt đo từ 23/12/2026: ai (bộ phận/nhân viên) dùng màn nào,
   thao tác gì, PC/Mobile, bản app nào, theo từng giờ; đếm đạt/lỗi,
   bucket thời lượng cho p50/p95, mã lỗi ngắn khi lỗi.
   - Chỉ gom trong RAM theo khóa giờ|bộ phận|nhân viên|màn|thao tác|
     thiết bị|version; flush 60 giây/lượt (chỉ trong khung đo) upsert
     lô vào MỘT bảng tổng hợp activity_hourly trên Neon Nhân viên.
   - Tuyệt đối không lưu PIN/Key/secret/nội dung khách/body: chỉ lấy
     nhân viên/bộ phận từ phiên, màn từ header x-vh-screen, thiết bị
     từ x-vh-device, version từ x-vh-version (thiếu thì bản server),
     thao tác suy từ đường dẫn đã cắt id, lỗi chỉ mã ngắn/HTTP code.
   - Đo sau khi đáp xong, try/catch nuốt lỗi: không làm chậm/hỏng
     thao tác thật. Ngoài 06:00–22:00 không ghi nhận, không flush.
   - Chưa có hộp lỗi hệ thống sẵn (error_catalog là danh mục lỗi
     Sale) nên lỗi fail gom vào activity_hourly.error_codes và API
     Admin trả top lỗi. */
const ACTIVITY_START_DAY = process.env.VITOT_ACTIVITY_START_DAY || '2026-12-23';
const ACTIVITY_DUR_EDGES = [50, 100, 250, 500, 1000, 2000, 5000, 10000, 30000];
const activityBuckets = new Map();
let activityTableReady = false, activityFlushBusy = false;
function activityNow() {
  const ms = Number(process.env.VITOT_ACTIVITY_NOW_MS) || 0;
  return ms > 0 ? new Date(ms) : new Date();
}
function activityParts(date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Bangkok',
    year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit',
    minute:'2-digit', hour12:false }).formatToParts(date || activityNow());
  const get = t => parts.find(x => x.type === t).value;
  return { day:`${get('year')}-${get('month')}-${get('day')}`,
    hour:Number(get('hour')) % 24, minute:Number(get('minute')) };
}
function activityInWindow(date) {
  const p = activityParts(date);
  const mins = p.hour * 60 + p.minute;
  return p.day >= ACTIVITY_START_DAY && mins >= 6 * 60 && mins < 22 * 60;
}
const activityClean = (v, max) => String(v || '')
  .replace(/[^\p{L}\p{N} ._/|-]/gu, '-').trim().slice(0, max || 80);
function activityScreenOf(req) {
  const raw = String(req.headers['x-vh-screen'] || '').trim();
  const clean = raw.replace(/[^a-zA-Z0-9/_-]/g, '-').slice(0, 80);
  return clean || 'unknown';
}
function activityDeviceOf(req) {
  const raw = String(req.headers['x-vh-device'] || '').toLowerCase();
  if (/mobile|phone|tablet|android|ios|iphone|ipad/.test(raw)) return 'Mobile';
  if (/pc|desktop|windows|mac|linux/.test(raw)) return 'PC';
  return /mobile|android|iphone|ipad/i.test(
    String(req.headers['user-agent'] || '')) ? 'Mobile' : 'PC';
}
function activityVersionOf(req) {
  const raw = String(req.headers['x-vh-version'] || '').trim();
  return /^[a-zA-Z0-9._-]{1,30}$/.test(raw) ? raw : (APP_VERSION || 'unknown');
}
function activityActionOf(method, pathname) {
  const p = String(pathname || '').replace(/^\/api\/legacy(?=\/)/, '/api');
  if (p === '/api/auth/login') return 'login';
  if (p === '/api/auth/logout') return 'logout';
  if (p === '/api/auth/change-pin') return 'change-pin';
  if (p.startsWith('/api/auth/pin-reset')) return 'pin-reset';
  if (p === '/api/attendance' && method === 'POST') return 'attendance-punch';
  if (p === '/api/att/mode' && method === 'POST') return 'attendance-mode';
  if (p.startsWith('/api/att/')) return 'attendance-' +
    (p.split('/').filter(x => /^[a-z][a-z0-9-]{0,23}$/.test(x)).slice(2, 4)
      .join('-') || 'view');
  const segs = p.replace(/^\/api\//, '').split('/')
    .filter(x => /^[a-z][a-z0-9-]{0,23}$/.test(x)).slice(0, 3);
  return (String(method || 'GET').toLowerCase() + ' ' +
    (segs.join('/') || 'api')).slice(0, 80);
}
function activityUserOf(req) {
  try {
    if (req.__vhUser) return req.__vhUser;
    const sess = getSession(req);
    if (!sess) return null;
    if (sess.rec.user) return sess.rec.user;
    const hash = crypto.createHash('sha256')
      .update(String(sess.rec.token || '')).digest('hex');
    const hit = tokenUserCache.get(hash);
    return hit ? hit.user : null;
  } catch { return null; }
}
function activityRecord(req, pathname, status, durMs, errorCode) {
  try {
    if (!ACTIVITY_ENABLED85 || !activityInWindow()) return;
    const p = activityParts();
    const user = activityUserOf(req);
    const dept = activityClean(user && user.dept, 40) || 'unknown';
    const staff = activityClean(user && (user.name || user.id), 80) || 'unknown';
    const screen = activityScreenOf(req);
    const action = activityActionOf(req.method, pathname);
    const device = activityDeviceOf(req);
    const version = activityVersionOf(req);
    const key = [p.day, p.hour, dept, staff, screen, action, device, version]
      .join('|');
    let b = activityBuckets.get(key);
    if (!b) {
      b = { day:p.day, hour:p.hour, dept, staff, screen, action, device,
        version, ok:0, fail:0,
        dur:new Array(ACTIVITY_DUR_EDGES.length + 1).fill(0), errors:{} };
      activityBuckets.set(key, b);
    }
    if (status >= 200 && status < 400) b.ok++;
    else {
      b.fail++;
      const code = /^[A-Z][A-Z0-9_]{1,39}$/.test(String(errorCode || ''))
        ? String(errorCode) : 'HTTP_' + (Number(status) || 0);
      b.errors[code] = (b.errors[code] || 0) + 1;
    }
    let bi = ACTIVITY_DUR_EDGES.findIndex(e => durMs <= e);
    if (bi < 0) bi = ACTIVITY_DUR_EDGES.length;
    b.dur[bi]++;
    if (activityBuckets.size > 10000) {
      /* Trần RAM: bỏ khóa cũ nhất, đo hoạt động không được phình bộ nhớ. */
      activityBuckets.delete(activityBuckets.keys().next().value);
    }
  } catch {}
}
const ACTIVITY_SKIP = [/^\/healthz$/, /^\/health$/, /^\/api\/version$/,
  /^\/api\/realtime\/events$/, /^\/api\/ship-pos\/events$/,
  /^\/api\/auth\/(presence|activity|me)$/, /^\/api\/internal\//,
  /^\/api\/admin\/activity(\/export\.csv)?$/];
function activityWatch(req, res, url) {
  try {
    if (!url.pathname.startsWith('/api/')) return;
    if (ACTIVITY_SKIP.some(re => re.test(url.pathname))) return;
    if (!activityInWindow()) return;
    const t0 = Date.now();
    const pathname = url.pathname;
    let done = false, errorCode = '';
    const finish = () => {
      if (done) return;
      done = true;
      activityRecord(req, pathname, res.statusCode || 0,
        Date.now() - t0, errorCode);
    };
    const end = res.end.bind(res);
    res.end = (...args) => {
      try {
        if ((res.statusCode || 0) >= 400 && !errorCode) {
          const chunk = args.find(a => Buffer.isBuffer(a)
            || typeof a === 'string');
          const text = chunk ? String(chunk).slice(0, 65536) : '';
          const m = text.match(/"code"\s*:\s*"([A-Z][A-Z0-9_]{1,39})"/);
          if (m) errorCode = m[1];
        }
      } catch {}
      const out = end(...args);
      finish();
      return out;
    };
    res.on('close', finish);
  } catch {}
}
async function activityFlush() {
  if (!ACTIVITY_ENABLED85) { activityBuckets.clear(); return 0; }
  if (activityFlushBusy || !activityBuckets.size) return 0;
  if (!activityInWindow()) return 0;
  const conn = envNeonConn('nhanvien');
  if (!conn) return 0;
  activityFlushBusy = true;
  const rows = [...activityBuckets.values()];
  activityBuckets.clear();
  try {
    await neonFeatureCtx.run('Đo hoạt động', async () => {
      if (!activityTableReady) {
        await neonQuery(conn, `CREATE TABLE IF NOT EXISTS activity_hourly (
          day text NOT NULL, hour int NOT NULL, dept text NOT NULL,
          staff text NOT NULL, screen text NOT NULL, action text NOT NULL,
          device text NOT NULL, version text NOT NULL,
          ok_count bigint NOT NULL DEFAULT 0,
          fail_count bigint NOT NULL DEFAULT 0,
          dur_buckets jsonb NOT NULL DEFAULT '[]',
          error_codes jsonb NOT NULL DEFAULT '{}',
          PRIMARY KEY (day, hour, dept, staff, screen, action, device, version))`, []);
        activityTableReady = true;
      }
      const CHUNK = 100;
      for (let i = 0; i < rows.length; i += CHUNK) {
        const part = rows.slice(i, i + CHUNK);
        const params = [];
        const values = part.map(r => {
          const b = params.length;
          params.push(r.day, r.hour, r.dept, r.staff, r.screen, r.action,
            r.device, r.version, r.ok, r.fail,
            JSON.stringify(r.dur), JSON.stringify(r.errors));
          return '(' + Array.from({ length:12 },
            (_, k) => '$' + (b + k + 1)).join(',') + ')';
        });
        await neonQuery(conn, `INSERT INTO activity_hourly
          (day,hour,dept,staff,screen,action,device,version,
           ok_count,fail_count,dur_buckets,error_codes)
          VALUES ${values.join(',')}
          ON CONFLICT (day,hour,dept,staff,screen,action,device,version)
          DO UPDATE SET
            ok_count = activity_hourly.ok_count + EXCLUDED.ok_count,
            fail_count = activity_hourly.fail_count + EXCLUDED.fail_count,
            dur_buckets = (SELECT jsonb_agg(
                COALESCE((activity_hourly.dur_buckets->>gi)::bigint, 0)
                + COALESCE((EXCLUDED.dur_buckets->>gi)::bigint, 0)
                ORDER BY gi)
              FROM generate_series(0, ${ACTIVITY_DUR_EDGES.length}) AS gi),
            error_codes = (SELECT COALESCE(jsonb_object_agg(k, s), '{}'::jsonb)
              FROM (SELECT key AS k, sum(value::bigint) AS s FROM (
                SELECT * FROM jsonb_each_text(activity_hourly.error_codes)
                UNION ALL
                SELECT * FROM jsonb_each_text(EXCLUDED.error_codes)) t
                GROUP BY key) u)`, params);
      }
    });
    return rows.length;
  } catch (err) {
    /* Ghi lỗi thì gom lại RAM chờ lượt flush sau, không mất số đo
       và không chạm thao tác người dùng. */
    for (const r of rows) {
      const key = [r.day, r.hour, r.dept, r.staff, r.screen, r.action,
        r.device, r.version].join('|');
      const cur = activityBuckets.get(key);
      if (!cur) { activityBuckets.set(key, r); continue; }
      cur.ok += r.ok; cur.fail += r.fail;
      r.dur.forEach((n, i) => { cur.dur[i] += n; });
      for (const [code, n] of Object.entries(r.errors))
        cur.errors[code] = (cur.errors[code] || 0) + n;
    }
    console.error('[activity] flush lỗi, giữ RAM chờ lượt sau:',
      String(err && err.message || err).slice(0, 160));
    return 0;
  } finally { activityFlushBusy = false; }
}
const activityFlushTimer = setInterval(() => {
  activityFlush().catch(() => {});
}, 60000);
activityFlushTimer.unref();
function activityPercentile(dur, pct) {
  const total = (dur || []).reduce((a, n) => a + (Number(n) || 0), 0);
  if (!total) return 0;
  const target = Math.max(1, Math.ceil(total * pct / 100));
  let acc = 0;
  for (let i = 0; i < dur.length; i++) {
    acc += Number(dur[i]) || 0;
    if (acc >= target)
      return ACTIVITY_DUR_EDGES[Math.min(i, ACTIVITY_DUR_EDGES.length - 1)];
  }
  return ACTIVITY_DUR_EDGES[ACTIVITY_DUR_EDGES.length - 1];
}
async function handleAdminActivity(req, res, url) {
  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401,
    { error:'Chưa đăng nhập.', code:'NO_SESSION' });
  const user = await resolveSessionUser(req, sess).catch(() => null);
  if (!user) return sendJson(req, res, 401,
    { error:'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code:'SESSION_EXPIRED' });
  if (!isTrueAdmin(user)) return sendJson(req, res, 403,
    { error:'Chỉ Admin xem đo hoạt động.', code:'ADMIN_ONLY' });
  const dayParam = String(url.searchParams.get('day') || '').trim();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(dayParam)
    ? dayParam : activityParts().day;
  const merged = new Map();
  const addRow = r => {
    const key = [r.day, r.hour, r.dept, r.staff, r.screen, r.action,
      r.device, r.version].join('|');
    let cur = merged.get(key);
    if (!cur) {
      cur = { day:r.day, hour:Number(r.hour), dept:r.dept, staff:r.staff,
        screen:r.screen, action:r.action, device:r.device,
        version:r.version, ok:0, fail:0,
        dur:new Array(ACTIVITY_DUR_EDGES.length + 1).fill(0), errors:{} };
      merged.set(key, cur);
    }
    cur.ok += Number(r.ok) || 0;
    cur.fail += Number(r.fail) || 0;
    (Array.isArray(r.dur) ? r.dur : []).forEach((n, i) => {
      if (i < cur.dur.length) cur.dur[i] += Number(n) || 0;
    });
    const errs = (r.errors && typeof r.errors === 'object') ? r.errors : {};
    for (const [code, n] of Object.entries(errs))
      cur.errors[code] = (cur.errors[code] || 0) + (Number(n) || 0);
  };
  let source = 'ram';
  const conn = envNeonConn('nhanvien');
  if (conn) {
    try {
      const rows = await neonFeatureCtx.run('Đo hoạt động', () => neonQuery(conn,
        `SELECT day, hour, dept, staff, screen, action, device, version,
           ok_count, fail_count, dur_buckets, error_codes
         FROM activity_hourly WHERE day = $1
         ORDER BY hour, dept, staff, screen, action`, [day]));
      for (const r of rows) addRow({ ...r, ok:r.ok_count, fail:r.fail_count,
        dur:typeof r.dur_buckets === 'string'
          ? JSON.parse(r.dur_buckets || '[]') : r.dur_buckets,
        errors:typeof r.error_codes === 'string'
          ? JSON.parse(r.error_codes || '{}') : r.error_codes });
      source = 'neon+ram';
    } catch { source = 'ram'; /* bảng chưa tạo/lỗi đọc: hiện phần RAM */ }
  }
  let pending = 0;
  for (const r of activityBuckets.values())
    if (r.day === day) { addRow(r); pending++; }
  const rows = [...merged.values()].map(r => ({ ...r,
    total:r.ok + r.fail,
    p50Ms:activityPercentile(r.dur, 50),
    p95Ms:activityPercentile(r.dur, 95) }))
    .sort((a, b) => a.hour - b.hour || b.total - a.total);
  if (url.pathname.endsWith('/export.csv')) {
    const esc = v => '"' + String(v == null ? '' : v)
      .replace(/"/g, '""') + '"';
    const lines = [['day','hour','dept','staff','screen','action','device',
      'version','ok','fail','total','p50_ms','p95_ms','error_codes']
      .join(',')];
    for (const r of rows) lines.push([r.day, r.hour, r.dept, r.staff,
      r.screen, r.action, r.device, r.version, r.ok, r.fail, r.total,
      r.p50Ms, r.p95Ms,
      Object.entries(r.errors).map(([c, n]) => c + ':' + n).join(' ')]
      .map(esc).join(','));
    const payload = Buffer.from('\uFEFF' + lines.join('\r\n') + '\r\n');
    res.writeHead(200, { 'Content-Type':'text/csv; charset=utf-8',
      'Content-Length':payload.length, 'Cache-Control':'no-store',
      'Content-Disposition':`attachment; filename="activity-${day}.csv"`,
      'X-Content-Type-Options':'nosniff' });
    return res.end(req.method === 'HEAD' ? undefined : payload);
  }
  const groupBy = field => {
    const m = new Map();
    for (const r of rows) {
      const k = String(r[field]);
      let g = m.get(k);
      if (!g) { g = { key:k, ok:0, fail:0, total:0,
        dur:new Array(ACTIVITY_DUR_EDGES.length + 1).fill(0) }; m.set(k, g); }
      g.ok += r.ok; g.fail += r.fail; g.total += r.total;
      r.dur.forEach((n, i) => { g.dur[i] += n; });
    }
    return [...m.values()].map(g => ({ key:g.key, ok:g.ok, fail:g.fail,
      total:g.total, p50Ms:activityPercentile(g.dur, 50),
      p95Ms:activityPercentile(g.dur, 95) }))
      .sort((a, b) => b.total - a.total);
  };
  const errMap = new Map();
  for (const r of rows)
    for (const [code, n] of Object.entries(r.errors))
      errMap.set(code, (errMap.get(code) || 0) + n);
  const allDur = new Array(ACTIVITY_DUR_EDGES.length + 1).fill(0);
  rows.forEach(r => r.dur.forEach((n, i) => { allDur[i] += n; }));
  return sendJson(req, res, 200, {
    ok:true, day, timezone:'Asia/Bangkok', window:{ from:'06:00', to:'22:00' },
    startDay:ACTIVITY_START_DAY, source, pendingRows:pending,
    totals:{ ok:rows.reduce((a, r) => a + r.ok, 0),
      fail:rows.reduce((a, r) => a + r.fail, 0),
      total:rows.reduce((a, r) => a + r.total, 0),
      p50Ms:activityPercentile(allDur, 50),
      p95Ms:activityPercentile(allDur, 95) },
    byHour:groupBy('hour').sort((a, b) => Number(a.key) - Number(b.key)),
    byDept:groupBy('dept'), byStaff:groupBy('staff'),
    byScreen:groupBy('screen'), byAction:groupBy('action'),
    byDevice:groupBy('device'), byVersion:groupBy('version'),
    topErrors:[...errMap.entries()].map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count).slice(0, 20),
    rows
  });
}

/* v2.201226.35: chủ sở hữu từng khóa shared-state. Ghi chỉ bộ
   phận chủ khóa (Admin thật mọi khóa; Giám đốc chỉ khóa ghi rõ
   giamdoc/đơn từ/đề xuất/lịch của mình), đọc lọc theo bộ phận
   liên quan — khóa tài chính/MKT/Shopee không còn lộ/ghi toàn cục.
   '*' = mọi nhân viên nhưng vẫn kiểm chủ ô/mục ở record-upsert. */
const SHARED_KEY_WRITE = {
  scheduleWeek:'*', calModes:'*', wsCalModes:'*', wsCalRegistered:'*',
  calRegistered:'*', shiftTimes:'*', saleShiftCodes:'*', workForms:'*',
  donTu:'*', donTuPay:['hcns','giamdoc','quantri'], proposals:'*', reminders:'*',
  activityLog:[], qtImprovements:'*',
  tnTien:['thungan','ketoan','ketoan-th'],
  tnDoiSoat:['thungan','ketoan','ketoan-th'],
  tnPhiQuay:['thungan','ketoan','ketoan-th'],
  tnCa:['thungan','ketoan','ketoan-th'],
  ktCod:['thungan','ketoan','ketoan-th'],
  ktCashier:['thungan','ketoan','ketoan-th'],
  ktDaily:['ketoan','ketoan-th'], ktShipPay:['ketoan','ketoan-th'],
  recon:['kho','thungan','ketoan','ketoan-th'],
  spOrders:['shopee','kho'], spReturns:['shopee','kho'],
  spBatches:['shopee','kho'], spRecon:['shopee','ketoan','ketoan-th'],
  mktCampaigns:['mkt','quantri'], mktChannels:['mkt','quantri'],
  mktDaily:['mkt','quantri'], mktLeads:['mkt','quantri','sale'],
  qtIssues:['quantri','giamdoc'], qtBottlenecks:['quantri','giamdoc'],
  kpiPlan:['quantri','sale'],
  codPaid:['thungan','ketoan','ketoan-th','vandon','ship'],
  shipSeq:['ship','vandon']
};
const SHARED_KEY_READ = {
  scheduleWeek:'*', calModes:'*', wsCalModes:'*', wsCalRegistered:'*',
  calRegistered:'*', shiftTimes:'*', saleShiftCodes:'*', workForms:'*',
  donTu:'*', donTuPay:'*', proposals:'*', reminders:'*',
  qtImprovements:'*',
  activityLog:['admin','giamdoc','quantri','hcns'],
  tnTien:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  tnDoiSoat:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  tnPhiQuay:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  tnCa:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  ktCod:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  ktCashier:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  ktDaily:['ketoan','ketoan-th','thungan','admin','giamdoc','quantri'],
  ktShipPay:['ketoan','ketoan-th','admin','giamdoc','quantri'],
  recon:['kho','sale','thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  spOrders:['shopee','kho','admin','giamdoc','quantri'],
  spReturns:['shopee','kho','admin','giamdoc','quantri'],
  spBatches:['shopee','kho','admin','giamdoc','quantri'],
  spRecon:['shopee','ketoan','ketoan-th','admin','giamdoc','quantri'],
  mktCampaigns:['mkt','quantri','admin','giamdoc'],
  mktChannels:['mkt','quantri','admin','giamdoc'],
  mktDaily:['mkt','quantri','admin','giamdoc'],
  mktLeads:['mkt','quantri','sale','admin','giamdoc'],
  qtIssues:['quantri','admin','giamdoc','hcns'],
  qtBottlenecks:['quantri','admin','giamdoc','hcns'],
  kpiPlan:['sale','quantri','admin','giamdoc','hcns'],
  codPaid:['ship','vandon','thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  shipSeq:['ship','vandon','admin','giamdoc','quantri']
};
function sharedKeyReadDepts(key){
  const v=SHARED_KEY_READ[key];
  return v==='*'?'*':(Array.isArray(v)?v:[]);
}
function sharedKeyCanWrite(user,key){
  if(isTrueAdmin(user))return true;
  const v=SHARED_KEY_WRITE[key];
  if(v==='*')return true;
  return Array.isArray(v)&&v.includes(user.dept);
}

/* ===== Realtime delta SSE dùng chung: GET /api/realtime/events =====
   Mọi user đã đăng nhập (mọi bộ phận) đều mở được. Server chỉ đẩy
   TÍN HIỆU nhỏ {seq,scope,action,dept,at,count} khi một mutation
   workflow/actions/settings/schedule/legacy thành công — không tên
   khách, SĐT, tiền, PIN/key hay nội dung bản ghi. Client nhận scope
   rồi tự tải lại đúng phần dữ liệu theo quyền của mình.
   - Lọc bộ phận: mỗi scope có audience; Admin-like nhận mọi scope
     thường, scope adminOnly (cài đặt bảo mật/phân quyền, dashboard/
     audit legacy) chỉ Admin thật.
   - Chống burst: gộp mutation cùng scope+audience trong 300ms
     thành một event kèm count (shared-state ghi mỗi thao tác);
     client đọc chậm bị cắt thay vì dồn bộ đệm.
   - Heartbeat comment 25s; vòng đệm 200 event phát lại phần lỡ
     khi EventSource nối lại kèm Last-Event-ID. */
const rtClients = new Set();
const rtPending = new Map(); // scope|audience -> {event, timer}
const rtRing = [];           // {seq, frame, depts, adminOnly}
let rtSeq = 0;
const RT_COALESCE_MS = 300;
const RT_MAX_CLIENTS = 600;
const RT_MAX_PER_USER = 6;

function rtCleanAction(v) {
  const s = String(v || '').toLowerCase().replace(/[^a-z0-9/_-]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 60);
  return s || 'update';
}
function rtAudience(client, depts, adminOnly) {
  if (adminOnly) return client.trueAdmin;
  if (client.adminLike) return true;
  return depts === '*' || (Array.isArray(depts) && depts.includes(client.dept));
}
function rtFlush(key) {
  const p = rtPending.get(key); if (!p) return;
  rtPending.delete(key);
  const e = p.event; e.seq = ++rtSeq;
  const payload = { seq:e.seq, scope:e.scope, action:e.action, dept:e.dept,
    at:new Date().toISOString(), count:e.count, ...(e.extra || {}) };
  const frame = 'id: ' + e.seq + '\nevent: delta\ndata: '
    + JSON.stringify(payload) + '\n\n';
  rtRing.push({ seq:e.seq, frame, depts:e.depts, adminOnly:e.adminOnly });
  if (rtRing.length > 200) rtRing.splice(0, rtRing.length - 200);
  for (const c of [...rtClients]) {
    if (!rtAudience(c, e.depts, e.adminOnly)) continue;
    try {
      if (c.res.writableLength > 262144) { c.res.destroy(); rtClients.delete(c); continue; }
      c.res.write(frame);
    } catch { rtClients.delete(c); }
  }
}
function rtBroadcast(scope, action, actorDept, depts, extra, adminOnly) {
  const aud = adminOnly ? 'admin'
    : depts === '*' ? '*' : [...new Set(depts)].sort().join(',');
  const key = scope + '|' + aud;
  const old = rtPending.get(key);
  if (old) { // burst: gộp vào event đang chờ, không kéo dài hạn 300ms
    old.event.count++;
    old.event.action = rtCleanAction(action);
    old.event.dept = actorDept || old.event.dept;
    if (extra) old.event.extra = extra;
    return;
  }
  const timer = setTimeout(() => rtFlush(key), RT_COALESCE_MS);
  timer.unref();
  rtPending.set(key, { timer, event:{ scope, action:rtCleanAction(action),
    dept:actorDept || '', count:1, extra:extra || null,
    depts:adminOnly ? [] : (depts === '*' ? '*' : [...new Set(depts)]),
    adminOnly:!!adminOnly } });
}
/* Suy scope + audience từ action workflow / section settings /
   đường legacy. Trả null = không phát (đọc, đăng nhập, xem PIN...).
   Bộ phận người thao tác luôn nằm trong audience để máy khác của
   chính họ cũng cập nhật. */
function rtScopeOf(info) {
  const own = info.dept || '';
  const withOwn = depts => [...new Set([...depts, own].filter(Boolean))];
  if (info.kind === 'workflow') {
    const act = String(info.action || '');
    if (/^record-/.test(act)) {
      if (String(info.collection || '') !== 'shared-state')
        return { scope:'record', action:act, depts:withOwn(['hcns']) };
      /* v35: delta shared chọn lọc theo khóa đã đổi, không broadcast
         '*' — khóa tài chính chỉ Thu ngân/Kế toán, MKT chỉ MKT... */
      const keys = Array.isArray(info.sharedKeys) ? info.sharedKeys : [];
      let depts = [];
      for (const k of keys) {
        const rd = sharedKeyReadDepts(k);
        if (rd === '*') { depts = '*'; break; }
        depts.push(...rd);
      }
      if (!keys.length) depts = withOwn([]);
      return { scope:'shared-state', action:act,
        depts:depts === '*' ? '*' : withOwn(depts),
        extra:{ keys:keys.slice(0, 40) } };
    }
    const table = [
      [/^order-/, 'orders', ['sale','kho','vandon','ship','thungan','ketoan','ketoan-th','shopee']],
      [/^weigh-/, 'weigh', ['sale','kho']],
      [/^schedule-/, 'schedule', ['hcns']],
      [/^attendance/, 'attendance', ['hcns']],
      [/^staff-/, 'hr-staff', ['hcns']],
      [/^contract-/, 'hr-contract', ['hcns']],
      [/^payroll-/, 'hr-payroll', ['hcns','ketoan','ketoan-th']],
      [/^leave-/, 'leave', '*'],
      [/^improvement-/, 'improvement', '*'],
      [/^proposal-/, 'proposal', '*'],
      [/^default-mode-/, 'schedule', '*']
    ];
    for (const [re, scope, depts] of table)
      if (re.test(act))
        return { scope, action:act, depts:depts === '*' ? '*' : withOwn(depts) };
    return { scope:'workflow', action:act, depts:withOwn([]) };
  }
  if (info.kind === 'connections')
    return { scope:'connections', action:info.action || 'connections',
      depts:[], adminOnly:true };
  if (info.kind === 'runtime-policy')
    return { scope:'runtime-policy', action:'settings-save', depts:'*' };
  if (info.kind === 'actions')
    return { scope:'actions', action:info.action, depts:withOwn([]) };
  if (info.kind === 'settings') {
    if (!info.changed) return null; // lưu không đổi gì = không mutation
    const section = rtCleanAction(info.section);
    return section === 'business'
      ? { scope:'runtime-policy', action:'settings-save', depts:'*', extra:{ section } }
      : { scope:'settings', action:'settings-save', depts:[], adminOnly:true, extra:{ section } };
  }
  if (info.kind === 'schedule')
    return { scope:'schedule-policy', action:info.open ? 'open' : 'lock',
      depts:'*', extra:{ open:!!info.open } };
  if (info.kind === 'legacy') {
    const seg = String(info.target || '').replace(/^\/api\//, '')
      .split('/').filter(Boolean);
    const head = seg[0] || '';
    if (['login','logout','session','pin-reset','loc-gate','internal','me']
        .includes(head)) return null;
    const joined = seg.join('/');
    if (joined === 'staff/pin/reveal' || joined === 'staff/pos-key/check')
      return null; // đọc PIN/kiểm key: không phát tín hiệu
    /* Action chỉ giữ đoạn chữ ngắn (bỏ id số/chuỗi dài) — payload
       không lộ mã đơn/bản ghi. */
    const action = seg.filter(s => /^[a-z][a-z0-9-]{0,23}$/.test(s))
      .slice(0, 3).join('/') || 'legacy';
    const table = {
      'ship-pos':['ship-orders',['ship','vandon','kho','thungan','ketoan']],
      'ship-home':['ship-orders',['ship','vandon','kho','thungan','ketoan']],
      vandon:['ship-orders',['ship','vandon','kho','thungan','ketoan']],
      delivery:['ship-orders',['ship','vandon','kho','thungan','ketoan']],
      /* v2.221226.5: cấu hình Kho (ngưỡng/kho/ĐVT/danh mục) tách
         scope kho-config — client chỉ nạp lại cấu hình, không kéo
         tồn+phiếu như delta kho thường. */
      kho:['unit-thresholds','warehouses','units','units-config','catalog']
        .includes(seg[1])
        ? ['kho-config',['kho','sale','vandon']]
        : ['kho',['kho','sale','vandon']],
      weigh:['weigh',['kho','sale']],
      sale:seg[1] === 'schedule' ? ['schedule',['hcns']] : ['sale',['sale','mkt']],
      'work-schedule':['schedule',['hcns']],
      att:seg[1] === 'mode' ? ['schedule',['hcns']] : ['attendance',['hcns']],
      staff:['hr-staff',['hcns']],
      emergency:['cod',['thungan','ketoan','ketoan-th','ship','vandon']],
      'pos-sync':['shopee',['shopee','sale']],
      drive:['photo',[]]
    };
    if (['settings','dashboard','audit','admin'].includes(head))
      return { scope:head === 'settings' ? 'settings' : 'admin',
        action, depts:[], adminOnly:true };
    const hit = table[head];
    if (hit) return { scope:hit[0], action, depts:withOwn(hit[1]) };
    return { scope:'legacy-' + rtCleanAction(head), action, depts:withOwn([]) };
  }
  return null;
}
/* Bọc res.end ở router cho các đường ghi: handler gắn req.__rt
   (action/section/target + bộ phận) khi đã rõ mutation; đáp thành
   công (hoặc force khi dữ liệu đã lưu nhưng đồng bộ lỗi 502) mới
   phát delta — lỗi 4xx/5xx không phát. */
function rtWatch(req, res) {
  if (!['POST','PUT','PATCH','DELETE'].includes(req.method)) return;
  const end = res.end.bind(res);
  let done = false;
  res.end = (...args) => {
    if (!done) {
      done = true;
      try {
        const info = req.__rt;
        const ok = res.statusCode >= 200 && res.statusCode < 400;
        if (info && (ok || info.force)) {
          const s = rtScopeOf(info);
          if (s) rtBroadcast(s.scope, s.action, info.dept,
            s.depts, s.extra, s.adminOnly);
        }
      } catch {}
    }
    return end(...args);
  };
}
async function handleRealtimeEvents(req, res) {
  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401, { error:'Chưa đăng nhập.', code:'NO_SESSION' });
  const user = await resolveSessionUser(req, sess).catch(() => null);
  if (!user) return sendJson(req, res, 401,
    { error:'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code:'SESSION_EXPIRED' });
  const uid = String(user.id || (user.name + '|' + user.dept));
  let mine = 0;
  for (const c of rtClients) if (c.uid === uid) mine++;
  if (rtClients.size >= RT_MAX_CLIENTS || mine >= RT_MAX_PER_USER)
    return sendJson(req, res, 429,
      { error:'Đang có quá nhiều kết nối cập nhật, thử lại sau.' });
  res.writeHead(200, { 'Content-Type':'text/event-stream; charset=utf-8',
    'Cache-Control':'no-store', Connection:'keep-alive',
    'X-Accel-Buffering':'no', 'X-Content-Type-Options':'nosniff' });
  const client = { res, uid, dept:user.dept,
    adminLike:isAdminLike(user), trueAdmin:isTrueAdmin(user) };
  rtClients.add(client);
  res.write('retry: 3000\n');
  res.write('event: hello\ndata: ' + JSON.stringify({
    seq:rtSeq, dept:user.dept, at:new Date().toISOString() }) + '\n\n');
  /* v35: client nối lại thủ công gửi ?since=<seq> (EventSource mới
     không có Last-Event-ID) — trước đây bị bỏ, lỡ delta im lặng.
     Lấy mốc lớn hơn trong hai nguồn; mốc cũ hơn vòng đệm = đã lỡ
     event không phát lại được, gửi resync để client bù chọn lọc. */
  let sinceRaw = 0;
  try { sinceRaw = Number(new URL(req.url || '/', 'http://x')
    .searchParams.get('since')) || 0; } catch {}
  const lastId = Math.max(Number(req.headers['last-event-id']) || 0,
    Number.isFinite(sinceRaw) ? sinceRaw : 0);
  if (lastId > 0 && lastId < rtSeq) {
    const oldest = rtRing.length ? rtRing[0].seq : rtSeq + 1;
    if (lastId < oldest - 1) {
      res.write('id: ' + rtSeq + '\nevent: delta\ndata: '
        + JSON.stringify({ seq:rtSeq, scope:'all', action:'resync',
          dept:'', at:new Date().toISOString(), count:1 }) + '\n\n');
    } else {
      for (const r of rtRing)
        if (r.seq > lastId && rtAudience(client, r.depts, r.adminOnly))
          res.write(r.frame);
    }
  }
  const close = () => rtClients.delete(client);
  req.on('close', close); res.on('close', close);
}
const rtHeartbeat = setInterval(() => {
  if (!vitotInOperatingWindow()) return; /* v97: ngoài giờ không giữ SSE/ping nền */
  for (const c of [...rtClients]) {
    try {
      if (c.res.writableLength > 65536) { c.res.destroy(); rtClients.delete(c); continue; }
      c.res.write(': ping\n\n');
    } catch { rtClients.delete(c); }
  }
}, 25000);
rtHeartbeat.unref();

/* v87: online thật theo heartbeat phiên đăng nhập. Chỉ giữ trong
   bộ nhớ máy chủ, khóa bằng băm token; không ghi Neon/POS, không
   lưu PIN/token. Máy chủ khởi động lại thì các máy đang mở tự
   heartbeat lại trong tối đa 20 giây. */
const PRESENCE_DEPT_LABELS = {
  admin:'Admin', giamdoc:'Giám đốc', quantri:'Quản trị & Tối ưu',
  sale:'Sale', kho:'Kho', ship:'Ship', vandon:'Vận đơn',
  thungan:'Thu ngân', ketoan:'Kế toán', 'ketoan-th':'Kế toán tổng hợp',
  hcns:'HCNS', mkt:'MKT Ads', shopee:'Shopee'
};
function presenceKey(sess) {
  return crypto.createHash('sha256').update(String(sess && sess.rec && sess.rec.token || '')).digest('hex');
}
function prunePresence(now) {
  const at = now || Date.now();
  for (const [key, rec] of presenceSessions)
    if (!rec || at - rec.lastSeenAt > PRESENCE_TTL_MS) presenceSessions.delete(key);
}
function touchPresence(sess, user, info) {
  if (!sess || !user || !user.name) return null;
  const now = Date.now();
  const key = presenceKey(sess);
  const old = presenceSessions.get(key);
  const clean = (v, n) => String(v || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
  const rec = {
    user,
    dept: clean((info && info.dept) || (old && old.dept) || user.dept, 40) || user.dept,
    screen: clean((info && info.screen) || (old && old.screen), 80),
    doing: clean((info && info.doing) || (old && old.doing), 120),
    firstSeenAt: old ? old.firstSeenAt : now,
    lastSeenAt: now,
    validatedAt: old && old.user && old.user.name === user.name ? old.validatedAt : now
  };
  presenceSessions.set(key, rec);
  prunePresence(now);
  return rec;
}
async function presenceUser(req, sess) {
  if (!sess) return null;
  const old = presenceSessions.get(presenceKey(sess));
  /* Heartbeat 20 giây/lần không gọi app cũ mỗi lần; xác minh lại
     tối đa 5 phút/lần để phiên bị thu hồi không online quá lâu. */
  if (old && old.user && Date.now() - (old.validatedAt || 0) < 5 * 60 * 1000)
    return old.user;
  const user = await resolveSessionUser(req, sess);
  if (!user) presenceSessions.delete(presenceKey(sess));
  return user;
}
/* v56: gộp heartbeat RAM với phiên thật Neon Nhân viên (qua
   backend nội bộ, đệm 10 giây + single-flight, không kéo Neon
   mỗi lượt Admin mở màn). Heartbeat cho màn/đang làm tươi;
   phiên thật cứu người tab ẩn/mobile đóng băng timer, máy chủ
   vừa khởi động lại, hoặc heartbeat đứt mà phiên còn hạn. */
let presenceSessionCache = { at: 0, users: [] };
let presenceSessionInflight = null;
async function backendPresenceUsers(req) {
  if (Date.now() - presenceSessionCache.at < 10000)
    return presenceSessionCache.users;
  if (presenceSessionInflight) return presenceSessionInflight;
  presenceSessionInflight = (async () => {
    try {
      const up = await upstream(req, 'POST',
        '/api/internal/presence-sessions', {}, null,
        { 'X-Vitot-Internal': INTERNAL_SYNC_SECRET });
      if (up.status !== 200 || !up.json || !Array.isArray(up.json.users))
        return presenceSessionCache.users;
      const users = [];
      for (const row of up.json.users) {
        const user = mapUser(row && row.user);
        if (!user || !user.name) continue;
        users.push({
          id: user.id || (user.name + '|' + user.dept),
          name: user.name,
          dept: user.dept,
          deptLabel: PRESENCE_DEPT_LABELS[user.dept]
            || user.deptLabel || user.boPhan || user.dept,
          role: user.role || '',
          screen: '', doing: 'Đang dùng app',
          firstSeenAt: Number(row.firstSeenAt) || Number(row.lastActivityAt) || Date.now(),
          lastSeenAt: Number(row.lastActivityAt) || Date.now(),
          sessions: Math.max(1, Number(row.sessions) || 1),
          source: 'session'
        });
      }
      presenceSessionCache = { at: Date.now(), users };
      return users;
    } catch { return presenceSessionCache.users; }
    finally { presenceSessionInflight = null; }
  })();
  return presenceSessionInflight;
}
function mergePresenceUsers(heartbeatUsers, sessionUsers) {
  const byId = new Map();
  for (const u of sessionUsers || []) byId.set(String(u.id), { ...u });
  for (const u of heartbeatUsers || []) {
    const key = String(u.id);
    const old = byId.get(key);
    if (!old) { byId.set(key, { ...u, source: 'heartbeat' }); continue; }
    byId.set(key, {
      ...old, ...u,
      dept: u.dept || old.dept,
      deptLabel: u.deptLabel || old.deptLabel,
      screen: u.screen || old.screen,
      doing: u.doing || old.doing,
      firstSeenAt: Math.min(old.firstSeenAt || u.firstSeenAt, u.firstSeenAt || old.firstSeenAt),
      lastSeenAt: Math.max(old.lastSeenAt || 0, u.lastSeenAt || 0),
      sessions: Math.max(old.sessions || 1, u.sessions || 1),
      source: 'both'
    });
  }
  return [...byId.values()].sort((a, b) =>
    b.lastSeenAt - a.lastSeenAt || a.name.localeCompare(b.name, 'vi'));
}
function onlinePresenceUsers() {
  const now = Date.now();
  prunePresence(now);
  const byUser = new Map();
  for (const rec of presenceSessions.values()) {
    const u = rec.user || {};
    const id = String(u.id || '') || (u.name + '|' + u.dept);
    const old = byUser.get(id);
    if (!old || rec.lastSeenAt > old.lastSeenAt) {
      byUser.set(id, {
        id,
        name: u.name || '',
        dept: rec.dept || u.dept || '',
        deptLabel: PRESENCE_DEPT_LABELS[rec.dept || u.dept]
          || u.deptLabel || u.boPhan || rec.dept || '',
        role: u.role || '',
        screen: rec.screen || '',
        doing: rec.doing || '',
        firstSeenAt: old ? Math.min(old.firstSeenAt, rec.firstSeenAt) : rec.firstSeenAt,
        lastSeenAt: rec.lastSeenAt,
        sessions: (old ? old.sessions : 0) + 1
      });
    } else {
      old.sessions += 1;
      old.firstSeenAt = Math.min(old.firstSeenAt, rec.firstSeenAt);
    }
  }
  return [...byUser.values()].sort((a, b) =>
    b.lastSeenAt - a.lastSeenAt || a.name.localeCompare(b.name, 'vi'));
}
/* Lỗi từ app cũ có thể chứa chi tiết kỹ thuật (DB/host/stack) —
   nhân viên chỉ thấy câu ngắn gọn; giữ code/attemptsLeft/lock để
   giao diện hướng dẫn đúng. Câu nghiệp vụ thường (PIN sai, khóa,
   thiết bị, vị trí, PIN tạm) giữ nguyên. */
function cleanAuthError(msg, fallback) {
  const s = String(msg || '').trim();
  if (!s) return fallback;
  if (/psql|sql|stack|econn|fetch failed|password authentication|internal|https?:\/\/|:\d{2,5}\b|\/srv\/|\.js:\d|traceback|exception/i.test(s))
    return fallback;
  return s.slice(0, 300);
}

async function handleAuth(req, res, url) {
  const p = url.pathname;

  if (p === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    const pin = String(body.pin || '').replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(pin)) return sendJson(req, res, 400, { error: 'Nhập mã PIN để đăng nhập.' });
    const deviceId = String(body.deviceId || '').slice(0, 120);
    /* Một lần bấm/Enter chỉ được đốt đúng một lượt thử ở app cũ.
       Request trùng cùng IP+thiết bị+PIN đang chạy hoặc vừa sai trong
       5 giây trả lại cùng kết quả, không gọi upstream lần nữa. PIN chỉ
       nằm trong khóa băm bộ nhớ ngắn hạn, không ghi log/lưu bền. */
    const attemptKey = crypto.createHash('sha256')
      .update(clientIp(req) + '|' + deviceId + '|' + pin).digest('hex');
    let up;
    try {
      /* v50: đồng bộ công tắc thiết bị TRƯỚC cache lượt thử — lượt
         vừa bị chặn thiết bị không được trả lại từ cache sau khi
         June đã tắt công tắc (sync đổi key thì xóa cache). */
      await syncDevicePolicy(req,false).catch(()=>null);
      const cachedAttempt = loginAttemptCache.get(attemptKey);
      if (cachedAttempt && (cachedAttempt.promise
          || Date.now() - cachedAttempt.at < 5000)) {
        up = cachedAttempt.promise ? await cachedAttempt.promise : cachedAttempt.result;
      } else {
        const promise = upstream(req, 'POST', '/api/login', { pin, deviceId });
        loginAttemptCache.set(attemptKey, { promise, at: Date.now() });
        try {
          up = await promise;
          /* PIN đúng nhưng bị chặn thiết bị/khóa thử sai/PIN tạm hết
             hạn-đã dùng: không đệm kết quả, Admin cấp PIN tạm mới
             hoặc hết khóa là thử lại vào ngay, không trả kết quả cũ. */
          if ((up.status === 200 && up.json.token)
              || (up.json && ['DEVICE_BLOCKED', 'DEVICE_ID_REQUIRED', 'PIN_LOCKED', 'IP_BLOCKED', 'TEMP_PIN_EXPIRED', 'TEMP_PIN_USED', 'TEMP_PIN_ORPHAN', 'ACCOUNT_INACTIVE', 'PIN_DUPLICATE', 'DEPT_NOT_OPEN'].includes(up.json.code)))
            loginAttemptCache.delete(attemptKey);
          else loginAttemptCache.set(attemptKey, { result: up, at: Date.now() });
        } catch (err) {
          loginAttemptCache.delete(attemptKey);
          throw err;
        }
      }
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    } finally {
      for (const [k, v] of loginAttemptCache)
        if (!v.promise && Date.now() - v.at > 30000) loginAttemptCache.delete(k);
    }
    if (up.status !== 200 || !up.json.token) {
      const j = up.json || {};
      return sendJson(req, res, up.status || 401, {
        error: cleanAuthError(j.error, 'Chưa đăng nhập được. Kiểm tra mạng rồi thử lại, hoặc liên hệ Admin.'),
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
        error: 'Bộ phận của tài khoản này chưa được mở đăng nhập trên app. Liên hệ Admin sửa bộ phận hồ sơ.',
        code: 'DEPT_NOT_OPEN'
      });
    }
    pruneSessions();
    req.__vhUser = user; /* v40 đo hoạt động đăng nhập */
    touchPresence({ rec: { token: String(up.json.token) } }, user, { dept: user.dept, doing: 'Vừa đăng nhập' });
    const sid = 't1.' + Buffer.from(String(up.json.token), 'utf8').toString('base64url');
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
      const j = Object.assign({}, up.json || {});
      if (j.error) j.error = cleanAuthError(j.error, 'Chưa gửi được yêu cầu. Thử lại hoặc liên hệ Admin.');
      return sendJson(req, res, up.status, j);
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
          { error: cleanAuthError(up.json && up.json.error, 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.'), code: (up.json && up.json.code) || 'SESSION_EXPIRED' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      const user = mapUser(up.json.user);
      if (!user) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 403, { error: 'Bộ phận của tài khoản này chưa được mở trên giao diện mới. Liên hệ Admin.' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      sess.rec.user = user;
      touchPresence(sess, user, { dept: user.dept });
      return sendJson(req, res, 200, { ok: true, user });
    } catch (err) {
      /* Mạng/máy chủ chậm không xóa phiên. */
      return sendJson(req, res, 502, { error: err.message, code: 'UPSTREAM_DOWN' });
    }
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    presenceSessions.delete(presenceKey(sess));
    sessions.delete(sess.sid);
    upstream(req, 'POST', '/api/logout', {}, sess.rec.token).catch(() => {});
    return sendJson(req, res, 200, { ok: true },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
  }


  if (p === '/api/auth/presence' && req.method === 'POST') {
    const body = await readBody(req).catch(() => ({}));
    const user = await presenceUser(req, sess).catch(() => null);
    if (!user) return sendJson(req, res, 401,
      { error: 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code: 'SESSION_EXPIRED' },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
    touchPresence(sess, user, body || {});
    return sendJson(req, res, 200, { ok: true, ttlSeconds: PRESENCE_TTL_MS / 1000 });
  }

  if (p === '/api/auth/presence' && req.method === 'GET') {
    const user = await presenceUser(req, sess).catch(() => null);
    if (!user) return sendJson(req, res, 401,
      { error: 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code: 'SESSION_EXPIRED' },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
    if (!isAdminLike(user) && user.dept !== 'hcns')
      return sendJson(req, res, 403, { error: 'Chỉ Admin/HCNS xem được nhân viên đang online.' });
    touchPresence(sess, user, { dept: user.dept, screen: 'nhan-vien-dang-lam', doing: 'Nhân viên đang làm' });
    const users = mergePresenceUsers(onlinePresenceUsers(),
      await backendPresenceUsers(req));
    return sendJson(req, res, 200, {
      ok: true, users, count: users.length,
      ttlSeconds: PRESENCE_TTL_MS / 1000, serverTime: Date.now()
    });
  }

  if (p === '/api/auth/activity' && req.method === 'POST') {
    try {
      const up = await upstream(req, 'POST', '/api/session/activity', {}, sess.rec.token);
      if (up.status === 401) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 401,
          { error: cleanAuthError(up.json && up.json.error, 'Đã tự đăng xuất do không sử dụng — vui lòng đăng nhập lại.'), code: (up.json && up.json.code) || 'SESSION_EXPIRED' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      if (up.status === 200 && sess.rec.user) touchPresence(sess, sess.rec.user, { dept: sess.rec.user.dept });
      return sendJson(req, res, up.status, up.json || { ok: true });
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message, code: 'UPSTREAM_DOWN' });
    }
  }

  if (p === '/api/auth/change-pin' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    const currentPin = String(body.currentPin || '').replace(/\D/g, '');
    const newPin = String(body.newPin || '').replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(currentPin))
      return sendJson(req, res, 400, { error: 'Nhập PIN hiện tại.' });
    if (!/^\d{6}$/.test(newPin))
      return sendJson(req, res, 400, { error: 'PIN mới phải gồm đúng 6 chữ số.' });
    if (newPin === currentPin)
      return sendJson(req, res, 400, { error: 'PIN mới phải khác PIN hiện tại.' });
    try {
      const up = await upstream(req, 'POST', '/api/settings/pin',
        { currentPin, newPin }, sess.rec.token);
      if (up.status === 200 && sess.rec.user) sess.rec.user.mustChangePin = false;
      const j = Object.assign({}, up.json || {});
      if (j.error) j.error = cleanAuthError(j.error, 'Chưa đổi được PIN. Thử lại hoặc liên hệ Admin.');
      return sendJson(req, res, up.status, j);
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  if (p === '/api/auth/loc-verify' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    /* Giao diện gửi {status:'ok',lat,lng,acc,ts} — phải chuyển đủ
       tọa độ lên app cũ; trước đây chỉ gửi status nên cổng vị trí
       không bao giờ xác minh được, user đăng nhập đúng vẫn kẹt. */
    const payload = String(body.status || 'ok') === 'ok'
      ? {
          status: 'ok',
          lat: Number(body.lat), lng: Number(body.lng),
          acc: Number(body.acc), ts: Number(body.ts)
        }
      : { status: String(body.status) };
    try {
      const up = await upstream(req, 'POST', '/api/loc-gate/verify', payload, sess.rec.token);
      const j = Object.assign({}, up.json || {});
      if (j.error) j.error = cleanAuthError(j.error, 'Chưa xác minh được vị trí. Bật định vị rồi thử lại.');
      return sendJson(req, res, up.status, j);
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
  neon: 'Neon', postgres: 'PostgreSQL',
  'google-sheets': 'Google Sheets', 'google-drive': 'Google Drive',
  shopee: 'Shopee', api: 'API HTTPS', webhook: 'Webhook', khac: 'Khác'
};
const CONN_DEPTS = ['Toàn hệ thống','Admin','Giám đốc','Sale','Kho','Vận đơn','Ship','Thu ngân','Kế toán','Kế toán tổng hợp','Kế toán nội bộ','HCNS','Quản trị & Tối ưu','MKT Ads','Shopee'];
const CONN_AUTH = {
  none: 'Không gửi khóa', bearer: 'Header Authorization: Bearer',
  'api-key': 'Header API Key (tự đặt tên)', 'x-api-key': 'Header X-Api-Key',
  basic: 'Basic Auth (user:khóa)', query: 'Query ?api_key='
};
const CONN_STORE = process.env.VITOT_CONNECTION_STORE
  || path.join(ROOT, 'data', 'connections.enc.json');
/* v1.191226.7 — KHO BỀN: Render Free không có đĩa bền, file kho cổng
   mất mỗi redeploy (gốc lỗi 19/12: đã tick shop Shopee mà panel báo
   chưa tick). Có chuỗi Neon/PostgreSQL ở biến môi trường máy chủ
   (VITOT_CONNECTION_DATABASE_URL hoặc DATABASE_URL_NHAN_VIEN /
   DATABASE_URL — đặt 1 lần trên Render, env sống qua mọi redeploy)
   thì hộp mã hóa lưu vào bảng riêng vitot_vn_connection_store qua
   Neon HTTP SQL; khóa mã hóa suy từ chính chuỗi kết nối máy chủ
   (không lộ ra ngoài) nếu chưa đặt VITOT_CONNECTION_SECRET.
   Không có chuỗi bền thì vẫn chạy file tạm nhưng báo rõ trên màn. */
/* v49: làm sạch chuỗi env như backend cũ (dán dính tiền tố
   DATABASE_URL=, nháy bao, khoảng trắng) — trước đây lớp giao
   diện từ chối chuỗi mà backend vẫn chạy, màn Neon rỗng oan. */
function cleanDbUrl(v){
  let out=String(v||'').trim().replace(/^[A-Z][A-Z0-9_]*=/,'').trim();
  if(/^["'][\s\S]*["']$/.test(out))out=out.slice(1,-1).trim();
  return out.replace(/\s+/g,'');
}
/* v44: bỏ fallback DATABASE_URL chung — kho kết nối chỉ Neon
   Nhân viên; thiếu biến thì báo rõ, không lặng lẽ dùng Neon cũ. */
const CONN_DB_URL = cleanDbUrl(process.env.VITOT_CONNECTION_DATABASE_URL
  || process.env.DATABASE_URL_NHAN_VIEN || '');
const CONN_DURABLE = /^postgres(ql)?:\/\//i.test(CONN_DB_URL);
let connCache = null;
let connDurableReady = false;
let connDurableError = '';
let connSaveQueue = Promise.resolve();
async function durableQuery(query, params) {
  const endpoint = process.env.VITOT_NEON_SQL_URL
    || `https://${new URL(CONN_DB_URL).hostname}/sql`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': CONN_DB_URL },
    body: JSON.stringify({ query, params: params || [] }),
    signal: AbortSignal.timeout(20000)
  });
  const text = await res.text();
  let payload = {};
  try { payload = text ? JSON.parse(text) : {}; } catch {}
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Kho bền từ chối (HTTP ${res.status})`
      + (payload.message ? ': ' + String(payload.message).slice(0, 160) : ''));
  }
  return payload.rows || [];
}
async function initConnStore() {
  if (!CONN_DURABLE) return;
  try {
    if (!HOME_SECONDARY85) await durableQuery('CREATE TABLE IF NOT EXISTS vitot_vn_connection_store '
      + '(id text PRIMARY KEY, box text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
    const rows = await durableQuery(
      'SELECT box FROM vitot_vn_connection_store WHERE id = $1', ['main']);
    if (rows.length && rows[0].box) {
      /* v49: chỉ sẵn sàng SAU khi giải mã thành công. Giải mã lỗi
         (đổi secret/chuỗi) mà vẫn ready thì connSave kế tiếp ghi
         hộp rỗng đè hộp thật, mất cổng + workflow. */
      connCache = decryptConnBox(rows[0].box);
      connDurableReady = true;
      console.log('[connections] Đã nạp cổng kết nối từ kho bền Neon: '
        + connCache.connections.length + ' cổng.');
    } else {
      connDurableReady = true;
      /* Lần đầu có kho bền: chuyển hộp file tạm hiện có lên bền. */
      const local = connLoad();
      if (!HOME_SECONDARY85 && (local.connections.length || local.audit.length
          || Object.keys(local.settings || {}).length)) connSave();
    }
  } catch (err) {
    connDurableError = String(err && err.message || err).slice(0, 200);
    console.error('[connections] Kho bền chưa mở được:', connDurableError);
  }
}

let connKeyCache = null;
function connKey() {
  /* v2.201226.13: scryptSync rat nang CPU; truoc day moi connSave
     (moi thao tac/snapshot) deu suy khoa lai, chan event loop.
     Khoa khong doi trong mot tien trinh -> dem mot lan. */
  if (connKeyCache) return connKeyCache;
  connKeyCache = connKeyDerive();
  return connKeyCache;
}
function connKeyDerive() {
  const envSecret = String(process.env.VITOT_CONNECTION_SECRET || '');
  if (envSecret.length >= 16) return crypto.scryptSync(envSecret, 'vitot-connections-v1', 32);
  if (CONN_DURABLE) return crypto.scryptSync(CONN_DB_URL, 'vitot-connections-v1', 32);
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
function decryptConnBox(raw) {
  const box = JSON.parse(raw);
  const decipher = crypto.createDecipheriv('aes-256-gcm', connKey(),
    Buffer.from(box.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(box.tag, 'base64'));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(box.data, 'base64')), decipher.final()
  ]).toString('utf8');
  const data = JSON.parse(plain);
  return {
    connections: Array.isArray(data.connections) ? data.connections : [],
    audit: Array.isArray(data.audit) ? data.audit : [],
    settings: data.settings && typeof data.settings === 'object' ? data.settings : {},
    workflow: data.workflow && typeof data.workflow === 'object' ? data.workflow : null
  };
}
function connLoad() {
  if (connCache) return connCache;
  let raw;
  try { raw = fs.readFileSync(CONN_STORE, 'utf8'); }
  catch { connCache = { connections: [], audit: [], settings: {}, workflow: null }; return connCache; }
  connCache = decryptConnBox(raw);
  return connCache;
}
let connSaveTimer = null, connSaveDirty = false, connFileError = '';
function connSave() {
  if (HOME_SECONDARY85) return; /* v85 nhà phụ không ghi đè hộp kết nối */
  /* v2.201226.13 gop ghi ben: truoc day moi thao tac (ke ca snapshot
     moi cu bam) ma hoa + ghi file + xep hang gui TOAN BO hop
     (workflow+snapshot) len Neon Nhan vien, khong gop -> dot truyen
     Neon va cham thao tac. Nay danh dau ban, ghi mot lan sau 700ms
     im lang (ban moi nhat thang); duong can ben ngay (lich dang ki,
     cai tien) di connSaveAndWait flush tuc thi nhu cu. */
  connSaveDirty = true;
  if (connSaveTimer) clearTimeout(connSaveTimer);
  connSaveTimer = setTimeout(() => { connSaveTimer = null; connFlushSave(); }, 700);
  if (connSaveTimer.unref) connSaveTimer.unref();
}
function connFlushSave() {
  if (!connSaveDirty) return;
  connSaveDirty = false;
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
  try {
    fs.mkdirSync(path.dirname(CONN_STORE), { recursive: true });
    const tmp = `${CONN_STORE}.tmp-${process.pid}`;
    fs.writeFileSync(tmp, box, { mode: 0o600 });
    fs.renameSync(tmp, CONN_STORE);
    connFileError = '';
  } catch (e) { connFileError = 'Ghi file kho lỗi: ' + String(e && e.message || e).slice(0, 160);
    connSaveDirty = true; }
  if (CONN_DURABLE && connDurableReady) {
    /* Ghi bền nối hàng, không chặn thao tác; lỗi ghi hiện ở payload. */
    connSaveQueue = connSaveQueue.then(() => durableQuery(
      'INSERT INTO vitot_vn_connection_store (id, box, updated_at) VALUES ($1, $2, now()) '
      + 'ON CONFLICT (id) DO UPDATE SET box = EXCLUDED.box, updated_at = now()',
      ['main', box])).then(() => { connDurableError = ''; })
      .catch(err => {
        connDurableError = String(err && err.message || err).slice(0, 200);
        console.error('[connections] Ghi kho bền lỗi:', connDurableError);
        /* v23: lỗi ghi bền không nuốt mất thao tác — đánh dấu bẩn
           và tự ghi lại sau 5 giây tới khi bền. */
        connSaveDirty = true;
        if (!connSaveTimer) {
          connSaveTimer = setTimeout(() => { connSaveTimer = null; connFlushSave(); }, 5000);
          if (connSaveTimer.unref) connSaveTimer.unref();
        }
      });
  }
}
async function connSaveAndWait() {
  if (HOME_SECONDARY85) return { durable:false, mode:'secondary-readonly' };
  if (connSaveTimer) { clearTimeout(connSaveTimer); connSaveTimer = null; }
  connSaveDirty = true;
  connFlushSave();
  await connSaveQueue;
  if (CONN_DURABLE && (!connDurableReady || connDurableError))
    throw new Error('Chưa ghi bền được vào Neon: '
      + (connDurableError || 'kho bền chưa sẵn sàng'));
  if (!CONN_DURABLE && connFileError)
    throw new Error('Chưa ghi bền được vào kho file: ' + connFileError);
  return { durable: CONN_DURABLE && connDurableReady, mode: CONN_DURABLE ? 'neon' : 'file-tam' };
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
    return decodeURIComponent(u.toString());
  } catch { return address; }
}
function scopeKind(c) {
  if (c.type === 'pancake-pos' || c.type === 'shopee') return 'shop';
  if (c.type === 'pancake-inbox') return 'page';
  if (c.type === 'neon' || c.type === 'postgres') return 'table';
  if (c.type === 'google-sheets') return 'tab';
  if (c.type === 'google-drive') return 'file';
  if (c.type === 'api' || c.type === 'khac' || c.type === 'webhook') return 'account';
  return '';
}
function isNeonConn(c) { return !!c && (c.type === 'neon' || c.type === 'postgres'); }
function scopeLabel(c) {
  return { shop: 'shop', page: 'trang', table: 'bảng', tab: 'tab',
    file: 'file/thư mục', account: 'tài khoản' }[scopeKind(c)] || 'mục';
}
function publicScopes(c) {
  /* Neon (v1.191226.11): không tick chọn bảng — mọi bảng quét thấy
     đều đã kết nối, bảng mới quét thấy là tự vào danh sách. */
  const all = isNeonConn(c);
  const selected = new Set((c.selectedScopeIds || []).map(String));
  return (c.availableScopes || []).map(x => ({
    id: String(x.id), name: x.name || String(x.id), kind: x.kind || scopeKind(c),
    detail: x.detail || '', selected: all ? (x.permission || 'ok') === 'ok' : selected.has(String(x.id)),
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
  else if (isNeonConn(c) && c.scopeScan && c.scopeScan.ok) {
    status = 'Đang chạy';
  } else if (scopeKind(c) && c.scopeScan && c.scopeScan.ok && scopes.length && !selectedScopes.length) {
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
    lastShopeeSync: c.lastShopeeSync || null,
    scopeKind: scopeKind(c), scopeLabel: scopeKind(c) ? scopeLabel(c) : '',
    allScopes: isNeonConn(c), scopeMode: isNeonConn(c) ? 'all' : 'select',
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
/* Form 2 trường (tên + khóa): Inbox/Shopee/Khác gói thông tin phụ
   vào chính ô khóa: Inbox "PageID|token", Shopee
   "PartnerID|PartnerKey|ShopID|AccessToken" (hoặc JSON), Khác
   "https://địa-chỉ|APIKey". Nâng cao vẫn ghi đè được. */
function unpackTwoFieldSecret(body) {
  const secret = body.secret != null ? String(body.secret).trim() : '';
  if (!secret || !secret.includes('|')) return body;
  const parts = secret.split('|').map(x => x.trim());
  const out = Object.assign({}, body);
  if (body.type === 'pancake-inbox' && parts.length >= 2 && !body.address) {
    out.address = 'https://pages.fm/api/public_api/v1/pages/'
      + encodeURIComponent(parts[0]) + '/conversations';
    out.authType = body.authType || 'query';
    out.secret = parts.slice(1).join('|');
  } else if (body.type === 'shopee' && parts.length >= 4) {
    out.address = body.address || 'https://partner.shopeemobile.com';
    out.authType = 'none';
    out.secret = JSON.stringify({ partnerId: parts[0], partnerKey: parts[1],
      shopId: parts[2], accessToken: parts.slice(3).join('|') });
  } else if ((body.type === 'khac' || body.type === 'api') && /^https?:\/\//.test(parts[0])) {
    out.address = body.address || parts[0];
    out.authType = body.authType && body.authType !== 'none' ? body.authType : 'bearer';
    out.secret = parts.slice(1).join('|');
  }
  return out;
}
function cleanConnInput(rawBody, existing) {
  const body = unpackTwoFieldSecret(rawBody || {});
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
  else if (body.secret != null && String(body.secret) !== '') secret = /^\s*\{/.test(String(body.secret)) ? String(body.secret).trim() : normalizeSecret(body.secret);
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
    /* Nhiều cổng cùng nền tảng (vd 4 Neon Sale/Kho/Ship/Nhân viên)
       là bình thường: phân biệt theo tên cổng, trùng tên thì tự
       thêm số thứ tự thay vì chặn kết nối. */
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
    const ms = dataMetrics.getStore();
    if (ms) { ms.apiCalls++; ms.responseBytes += Buffer.byteLength(text); ms.requestBytes=(ms.requestBytes||0)+Buffer.byteLength(String((opts&&opts.body)||'')); }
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
  /* Pancake POS pos_shop trả {shops:[{id,name,pages:[...]}]}: lấy thẳng
     shop ở tầng shops, không để trang con (pages[].shop_id + tên trang)
     chen vào làm lệch tên/mã shop. */
  const direct = payload && Array.isArray(payload.shops) ? payload.shops
    : payload && payload.data && Array.isArray(payload.data.shops) ? payload.data.shops : null;
  if (direct && kind === 'shop') {
    for (const sh of direct) {
      const id = sh && (sh.id != null ? sh.id : sh.shop_id);
      const name = sh && (sh.name || sh.shop_name);
      if (id != null && name) {
        found.set(String(id), { id: String(id), name: String(name).slice(0, 160),
          kind, detail: String(sh.currency || '').slice(0, 120), permission: 'ok' });
      }
    }
    if (found.size) return [...found.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }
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
async function pancakeMcpSessionFresh(c) {
  const url = new URL(c.address);
  if (!/\/mcp\/?$/.test(url.pathname)) url.pathname = url.pathname.replace(/\/+$/, '') + '/mcp';
  await assertPublicHost(url.hostname);
  let seq = 0;
  const rpc = async (method, params, sessionId, isNotif) => {
    const payload = { jsonrpc: '2.0', method, params };
    if (!isNotif) payload.id = ++seq;
    const headers = connAuthHeaders(c, url);
    headers['Content-Type'] = (extraHeaders && extraHeaders['Content-Type']) || 'application/json';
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
/* v73: dùng chung phiên MCP POS theo cổng+khóa 10 phút, gộp lượt
   khởi tạo đang bay; mỗi shop/màn không initialize lại. */
const pancakeMcpSessionCache = new Map();
async function pancakeMcpSession(c) {
  const key = crypto.createHash('sha256')
    .update(String(c.id||'')+'|'+String(c.address||'')+'|'+String(c.secret||''))
    .digest('hex').slice(0,24);
  const hit = pancakeMcpSessionCache.get(key);
  if (hit && hit.value && Date.now()-hit.at < 10*60*1000) {
    const ms=dataMetrics.getStore(); if(ms)ms.cacheHits=(ms.cacheHits||0)+1;
    return hit.value;
  }
  if (hit && hit.promise) return hit.promise;
  const promise = pancakeMcpSessionFresh(c).then(value => {
    pancakeMcpSessionCache.set(key,{at:Date.now(),value,promise:null});
    return value;
  }).catch(e => { pancakeMcpSessionCache.delete(key); throw e; });
  pancakeMcpSessionCache.set(key,{at:Date.now(),value:null,promise});
  return promise;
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
      const products = await mcp.call('pos_product', { action:'list', shop_id:shopId, page_size:1, page_number:1 });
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
/* ---------- Mỗi nền tảng một API riêng ----------
   Pancake POS: API Key quét shop · Pancake Inbox: token + Page ID
   Neon: chuỗi kết nối quét database/schema/bảng; đọc/ghi theo
   đúng quyền của chuỗi kết nối Admin gắn (v1.191226.10)
   Sheets: link + tab · Drive: thư mục · Shopee: Partner/Shop/Token
   Khác: địa chỉ + cách gửi khóa. */
function googleIdFrom(address, kind) {
  const raw = String(address || '').trim();
  const m = raw.match(/\/(?:d|folders)\/([A-Za-z0-9_-]{10,})/)
    || raw.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{10,}$/.test(raw)) return raw;
  throw new Error(kind === 'sheet'
    ? 'Link Google Sheets chưa đúng. Dán link dạng docs.google.com/spreadsheets/d/…'
    : 'Link thư mục Google Drive chưa đúng. Dán link dạng drive.google.com/drive/folders/…');
}
function neonConnStr(c) {
  return /^postgres(ql)?:\/\//i.test(c.secret || '') ? c.secret
    : /^postgres(ql)?:\/\//i.test(c.address || '') ? c.address : '';
}
const neonPgPools = new Map();
async function neonQueryPg(connStr, query, params, conn) {
  let Pool;
  try { ({ Pool } = require('pg')); } catch { throw new Error('Thiếu thư viện pg phía máy chủ.'); }
  let pool = neonPgPools.get(connStr);
  if (!pool) {
    pool = new Pool({ connectionString: connStr, max: 1,
      idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000,
      ssl: /sslmode=require|neon\.tech/i.test(connStr) ? { rejectUnauthorized: false } : undefined });
    pool.on('error', () => {});
    neonPgPools.set(connStr, pool);
  }
  const t0 = Date.now();
  try {
    const r = await pool.query(query, params || []);
    if (conn) neonTrack(conn, neonBytes(query) + neonBytes(params || []),
      neonBytes(r.rows || []), Date.now() - t0, false, query);
    return r.rows || [];
  } catch (e) {
    if (conn) neonTrack(conn, neonBytes(query) + neonBytes(params || []),
      neonBytes(String(e.message || e)), Date.now() - t0, true, query);
    throw e;
  }
}
/* v2.201226.35: phân loại câu SQL đọc/ghi cho retry/fallback.
   WITH ... INSERT/UPDATE/DELETE là câu GHI (CTE ghi) — trước đây
   coi WITH là đọc nên lỗi đường HTTP chạy lại qua pg, ghi đôi.
   Bảo thủ: bất kỳ từ khóa ghi nào ngoài chuỗi/comment đều là ghi;
   chỉ SELECT/WITH...SELECT/TABLE/VALUES/EXPLAIN(không ANALYZE)
   thuần mới là đọc. */
function sqlIsReadOnly(query) {
  let q = String(query || '');
  q = q.replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .replace(/'(?:[^']|'')*'/g, "''");
  if (/\b(insert|update|delete|merge|truncate|drop|create|alter|grant|revoke|copy|call|do|vacuum|reindex|cluster|refresh|lock)\b/i.test(q))
    return false;
  if (/^\s*explain\b/i.test(q)) return !/\banalyze\b/i.test(q);
  return /^\s*(select|with|table|values)\b/i.test(q);
}
async function neonQuery(c, query, params, dbName) {
  let connStr = neonConnStr(c);
  if (!connStr) throw new Error('Dán chuỗi kết nối Neon dạng postgresql://… để kết nối tất cả database/schema/bảng.');
  if (dbName) {
    /* Cùng một chuỗi kết nối, đổi database đích: khóa có quyền
       database nào thì đọc/ghi được database đó, quyền do Neon quyết. */
    try {
      const u = new URL(connStr);
      u.pathname = '/' + encodeURIComponent(dbName);
      connStr = u.toString();
    } catch {}
  }
  let endpoint = process.env.VITOT_NEON_SQL_URL || '';
  let res, text;
  try {
    if (!endpoint) {
      const host = new URL(connStr).hostname;
      await assertPublicHost(host);
      endpoint = `https://${host}/sql`;
    }
    const reqBody = JSON.stringify({ query, params: params || [] });
    const t0 = Date.now();
    ({ res, text } = await fetchLimited(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': connStr },
      body: reqBody
    }, 20000));
    neonTrack(c, Buffer.byteLength(reqBody), Buffer.byteLength(text || ''),
      Date.now() - t0, !(res.status >= 200 && res.status < 300), query);
  } catch (httpErr) {
    /* v23: câu ghi lỗi đường HTTP có thể đã commit — không chạy
       lại qua pg (ghi đôi). Chỉ câu đọc mới dự phòng pg. */
    if (!sqlIsReadOnly(query))
      throw new Error('Chưa rõ kết quả ghi Neon (mất đáp) — tải lại kiểm tra trước khi bấm lại.');
    return neonQueryPg(connStr, query, params, c);
  }
  const payload = parseMaybeJson(text);
  if (res.status < 200 || res.status >= 300) {
    /* v41: HTTP SQL có thể lỗi theo endpoint/pooler trong khi chuỗi
       pg trực tiếp (backend cũ dùng) vẫn tốt. Thử pg trước khi báo
       lỗi; chỉ lỗi SQL thật mới hiện đích danh. */
    if (!sqlIsReadOnly(query))
      throw new Error('Neon từ chối thao tác ghi (HTTP ' + res.status + ')'
        + (payload && payload.message ? ': ' + String(payload.message).slice(0, 180) : '.'));
    try { return await neonQueryPg(connStr, query, params, c); }
    catch (pgErr) {
      const msg = String(pgErr && pgErr.message || pgErr);
      if (/does not exist|permission denied|syntax error|invalid input/i.test(msg))
        throw new Error('Neon từ chối truy vấn: ' + msg.slice(0, 180));
      throw new Error(`Neon từ chối thao tác (HTTP ${res.status})`
        + (payload && payload.message ? ': ' + String(payload.message).slice(0, 180) : '. Kiểm tra chuỗi kết nối.'));
    }
  }
  return (payload && payload.rows) || [];
}
/* Kết nối TẤT CẢ database/schema/bảng khóa chạm tới được
   (v1.191226.11): quét mọi database không phải template, mọi
   schema ngoài hệ thống, mọi bảng/view. Không tick chọn; bảng
   thêm sau tự xuất hiện ở lượt quét mở/làm mới kế tiếp. */
async function discoverNeonTables(c) {
  let databases = [];
  try {
    const rows = await neonQuery(c,
      'SELECT datname FROM pg_database WHERE datallowconn AND NOT datistemplate ORDER BY datname');
    databases = rows.map(r => String(r.datname || '')).filter(Boolean);
  } catch {}
  if (!databases.length) {
    const rows = await neonQuery(c, 'SELECT current_database() AS db');
    databases = [String((rows[0] && rows[0].db) || '')].filter(Boolean);
  }
  const out = [];
  const inaccessible = [];
  for (const db of databases) {
    try {
      const rows = await neonQuery(c,
        "SELECT table_schema, table_name, table_type "
        + "FROM information_schema.tables "
        + "WHERE table_schema NOT IN ('pg_catalog','information_schema') "
        + "ORDER BY table_schema, table_name", [], db);
      for (const r of rows) {
        out.push({
          id: `${db}.${r.table_schema}.${r.table_name}`, name: r.table_name, kind: 'table',
          db, schema: r.table_schema, tableType: r.table_type || '',
          detail: `database ${db} · schema ${r.table_schema} · quyền theo chuỗi kết nối`,
          permission: 'ok'
        });
      }
    } catch (err) {
      inaccessible.push(db);
      if (databases.length === 1) throw err;
    }
  }
  out.inaccessibleDatabases = inaccessible;
  out.databases = databases;
  return out;
}

/* ---------- Neon đọc/ghi theo quyền khóa (v1.191226.11) ----------
   Tất cả bảng khóa chạm tới được, không tick chọn. Chỉ Admin ghi,
   xóa phải xác nhận, mọi thao tác ghi nhật ký. Mọi giá trị đi qua tham số $n, tên
   schema/bảng/cột lấy từ information_schema rồi mới quote.
   Khóa chỉ đọc thì database tự từ chối ghi và lỗi đó hiện đích
   danh, app không giả vờ thành công. */
function quoteIdent(x) { return '"' + String(x).replace(/"/g, '""') + '"'; }
function parseTableId(tableId) {
  const raw = String(tableId || '');
  const parts = raw.split('.');
  if (parts.length >= 3 && parts[0] && parts[1] && parts.slice(2).join('.')) {
    return { db: parts[0], schema: parts[1], table: parts.slice(2).join('.'), id: raw };
  }
  const dot = raw.indexOf('.');
  if (dot < 1 || dot === raw.length - 1) throw new Error('Bảng chưa đúng dạng database.schema.bảng.');
  return { db: '', schema: raw.slice(0, dot), table: raw.slice(dot + 1), id: raw };
}
async function neonTableMeta(c, tableId) {
  const t = parseTableId(tableId);
  const cols = await neonQuery(c,
    'SELECT column_name, data_type, is_nullable, column_default, ordinal_position '
    + 'FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 '
    + 'ORDER BY ordinal_position', [t.schema, t.table], t.db || undefined);
  if (!cols.length) throw new Error(`Không thấy bảng ${t.id} hoặc khóa không có quyền xem bảng này.`);
  const pkRows = await neonQuery(c,
    'SELECT a.attname AS column_name FROM pg_index i '
    + 'JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey) '
    + 'WHERE i.indrelid = ($1 || \'.\' || $2)::regclass AND i.indisprimary', [t.schema, t.table], t.db || undefined)
    .catch(() => []);
  const typeRows = await neonQuery(c,
    'SELECT table_type FROM information_schema.tables WHERE table_schema = $1 AND table_name = $2',
    [t.schema, t.table], t.db || undefined).catch(() => []);
  return { ...t, columns: cols.map(x => ({
      name: x.column_name, type: x.data_type,
      nullable: x.is_nullable === 'YES', hasDefault: x.column_default != null })),
    primaryKey: pkRows.map(x => x.column_name),
    isView: !!(typeRows[0] && typeRows[0].table_type === 'VIEW') };
}
function neonWhereByKey(meta, key, params) {
  const pk = meta.primaryKey.length ? meta.primaryKey : null;
  if (pk) {
    const clauses = pk.map(col => {
      if (!key || !(col in key)) throw new Error(`Thiếu khóa chính ${col} để xác định dòng.`);
      params.push(key[col]);
      return `${quoteIdent(col)} = $${params.length}`;
    });
    return clauses.join(' AND ');
  }
  if (!key || !key.__ctid) throw new Error('Bảng không có khóa chính và thiếu định danh dòng (ctid).');
  params.push(key.__ctid);
  return `ctid = $${params.length}::tid`;
}
/* v35: cột nhạy cảm nhận diện theo CHỨA từ khóa (pin_encrypted,
   token_value, password_hash, secret_key...) — trước đây chỉ khớp
   tên exact nên cột biến thể lọt nguyên giá trị qua CRUD thô. */
const NEON_RAW_SENSITIVE_COL =
  /(pin|password|passwd|secret|token|hash|credential|api[_-]?key|pos[_-]?key|private[_-]?key|session|cookie|auth)/i;
function neonColSensitive(name) {
  const k = String(name || '');
  if (/^(pinstatus|keystatus|pin_status|key_status)$/i.test(k)) return false;
  return NEON_RAW_SENSITIVE_COL.test(k);
}
function neonSanitizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (neonColSensitive(k)) continue;
    out[k] = v;
  }
  return out;
}
async function neonListRows(c, tableId, limit, offset) {
  const meta = await neonTableMeta(c, tableId);
  const lim = Math.min(200, Math.max(1, Number(limit) || 50));
  const off = Math.max(0, Number(offset) || 0);
  const qualified = `${quoteIdent(meta.schema)}.${quoteIdent(meta.table)}`;
  const ctidCol = meta.isView ? '' : ', ctid::text AS __ctid';
  const order = meta.primaryKey.length
    ? ' ORDER BY ' + meta.primaryKey.map(quoteIdent).join(', ') : '';
  /* Không SELECT * nữa: cột nhạy cảm không rời database. */
  const safeCols = meta.columns.map(x => x.name)
    .filter(x => !neonColSensitive(x));
  if (!safeCols.length) throw new Error('Bảng này chỉ có cột nhạy cảm, không mở CRUD thô.');
  const rows = await neonQuery(c,
    `SELECT ${safeCols.map(quoteIdent).join(', ')}${ctidCol} FROM ${qualified}${order} LIMIT $1 OFFSET $2`, [lim, off], meta.db || undefined);
  const countRows = await neonQuery(c, `SELECT count(*)::bigint AS n FROM ${qualified}`, [], meta.db || undefined);
  return { table: meta.id,
    columns: meta.columns.filter(x => !neonColSensitive(x.name)),
    primaryKey: meta.primaryKey,
    isView: meta.isView, rows: rows.map(neonSanitizeRow), total: Number(countRows[0] && countRows[0].n) || 0,
    limit: lim, offset: off };
}
function neonCleanValues(meta, values) {
  const allowed = new Map(meta.columns.map(x => [x.name, x]));
  const out = {};
  for (const [k, v] of Object.entries(values || {})) {
    if (!allowed.has(k)) throw new Error(`Cột ${k} không có trong bảng ${meta.id}.`);
    if (neonColSensitive(k))
      throw new Error(`Cột ${k} là cột nhạy cảm, không ghi qua CRUD thô.`);
    out[k] = v === '' ? null : v;
  }
  return out;
}
async function neonInsertRow(c, tableId, values) {
  const meta = await neonTableMeta(c, tableId);
  const vals = neonCleanValues(meta, values);
  const cols = Object.keys(vals);
  if (!cols.length) throw new Error('Nhập ít nhất một cột để thêm dòng.');
  const qualified = `${quoteIdent(meta.schema)}.${quoteIdent(meta.table)}`;
  const rows = await neonQuery(c,
    `INSERT INTO ${qualified} (${cols.map(quoteIdent).join(', ')}) `
    + `VALUES (${cols.map((_, i) => '$' + (i + 1)).join(', ')}) RETURNING ${cols.map(quoteIdent).join(', ')}`,
    cols.map(k => vals[k]), meta.db || undefined);
  return { table: meta.id, row: neonSanitizeRow(rows[0] || null) };
}
async function neonUpdateRow(c, tableId, key, values) {
  const meta = await neonTableMeta(c, tableId);
  const vals = neonCleanValues(meta, values);
  const cols = Object.keys(vals).filter(k => !meta.primaryKey.includes(k));
  if (!cols.length) throw new Error('Không có cột nào để sửa (khóa chính giữ nguyên).');
  const params = cols.map(k => vals[k]);
  const where = neonWhereByKey(meta, key, params);
  const qualified = `${quoteIdent(meta.schema)}.${quoteIdent(meta.table)}`;
  const rows = await neonQuery(c,
    `UPDATE ${qualified} SET ${cols.map((k, i) => `${quoteIdent(k)} = $${i + 1}`).join(', ')} `
    + `WHERE ${where} RETURNING ${cols.map(quoteIdent).join(', ')}`, params, meta.db || undefined);
  if (!rows.length) throw new Error('Không còn dòng này trong bảng (có thể đã bị xóa).');
  return { table: meta.id, row: neonSanitizeRow(rows[0]) };
}
async function neonDeleteRow(c, tableId, key) {
  const meta = await neonTableMeta(c, tableId);
  const params = [];
  const where = neonWhereByKey(meta, key, params);
  const qualified = `${quoteIdent(meta.schema)}.${quoteIdent(meta.table)}`;
  const safeCols = meta.columns.map(x => x.name)
    .filter(x => !neonColSensitive(x));
  const rows = await neonQuery(c,
    `DELETE FROM ${qualified} WHERE ${where} RETURNING ${safeCols.length ? safeCols.map(quoteIdent).join(', ') : '1 AS deleted'}`, params, meta.db || undefined);
  if (!rows.length) throw new Error('Không còn dòng này trong bảng (có thể đã bị xóa).');
  return { table: meta.id, row: neonSanitizeRow(rows[0]) };
}
/* Chẩn đoán 4 Neon cho Admin/Giám đốc: chỉ metadata + quyền + độ trễ,
   không trả chuỗi kết nối, không đọc giá trị PIN. Quyền ghi suy từ
   has_table_privilege, không ghi thử vào dữ liệu thật. */
function neonGroupOf(c) {
  const text = deptKeyOf([c.name, c.dept, c.purpose].join(' '));
  if (/nhanvien|hcns|nhansu/.test(text)) return 'Nhân viên';
  if (/sale|banhang/.test(text)) return 'Sale';
  if (/kho/.test(text)) return 'Kho';
  if (/ship|vandon|giaohang/.test(text)) return 'Ship';
  return 'Khác';
}

async function neonWriteTest(c) {
  const started = Date.now();
  const secret = String(c.secret || c.address || '').trim();
  if (!/^postgres(ql)?:\/\//i.test(secret))
    return { ok:false, status:'Chưa có chuỗi Neon', error:'Chưa gắn chuỗi kết nối.' };
  let Pool;
  try { ({ Pool } = require('pg')); }
  catch { return { ok:false, status:'Lỗi ghi thử', error:'Thiếu thư viện pg phía máy chủ.' }; }
  const pool = new Pool({ connectionString:secret, max:1,
    connectionTimeoutMillis:10000, query_timeout:15000,
    ssl:/sslmode=disable/i.test(secret) ? false : { rejectUnauthorized:false } });
  let client = null, marker = 'VITOT-WRITE-TEST-' + Date.now();
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query('CREATE TEMP TABLE vitot_write_test (marker text PRIMARY KEY, note text) ON COMMIT DROP');
    await client.query('INSERT INTO vitot_write_test(marker,note) VALUES ($1,$2)', [marker,'test']);
    const upd = await client.query('UPDATE vitot_write_test SET note=$2 WHERE marker=$1', [marker,'updated']);
    const del = await client.query('DELETE FROM vitot_write_test WHERE marker=$1', [marker]);
    await client.query('ROLLBACK');
    return { ok:true, status:'Ghi thử đạt, đã hoàn tác', latencyMs:Date.now()-started,
      inserted:1, updated:upd.rowCount||0, deleted:del.rowCount||0, rolledBack:true,
      note:'Bảng tạm trong giao dịch, không chạm bảng dữ liệu thật.' };
  } catch (err) {
    if (client) { try { await client.query('ROLLBACK'); } catch {} }
    return { ok:false, status:'Lỗi ghi thử', latencyMs:Date.now()-started,
      error:cleanAuthError(err && err.message, 'Neon từ chối ghi thử.') };
  } finally {
    if (client) client.release();
    await pool.end().catch(()=>{});
  }
}
const ENV_NEON_SOURCES = {
  sale: ['Sale', 'DATABASE_URL_SALE'], kho: ['Kho', 'DATABASE_URL_KHO'],
  ship: ['Ship', 'DATABASE_URL_SHIP'], nhanvien: ['Nhân viên', 'DATABASE_URL_NHAN_VIEN']
};
function envNeonConn(key) {
  const spec = ENV_NEON_SOURCES[String(key || '').toLowerCase()];
  if (!spec) return null;
  const secret = cleanDbUrl(process.env[spec[1]] || '');
  if (!/^postgres(ql)?:\/\//i.test(secret)) return null;
  return { id: 'env-' + String(key).toLowerCase(), name: 'Neon ' + spec[0] + ' · env',
    dept: spec[0], purpose: spec[0], type: 'neon', secret, address: secret,
    enabled: true, envSource: true };
}
const STAFF_DEPT_LABELS = { admin:'Admin', giamdoc:'Giám đốc', sale:'Sale', kho:'Kho',
  vandon:'Vận đơn', ship:'Giao hàng', thungan:'Thu ngân', ketoan:'Kế toán',
  'ketoan-th':'Kế toán tổng hợp', ketoanth:'Kế toán tổng hợp',
  'ketoan-nb':'Kế toán nội bộ', ketoannb:'Kế toán nội bộ', hcns:'HCNS',
  quantri:'Quản trị & Tối ưu', mkt:'MKT Ads', shopee:'Shopee' };
function staffDeptLabel(v) {
  const raw = String(v || '').trim();
  if (STAFF_DEPT_LABELS[raw.toLowerCase()]) return STAFF_DEPT_LABELS[raw.toLowerCase()];
  /* v36: biến thể tên bộ phận (không dấu/thừa khoảng trắng/Ship/Quản trị/
     Nhân sự/Marketing) quy về nhãn chuẩn để hồ sơ không rơi bộ phận lạ. */
  const norm = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '');
  const alias = { giaohang:'ship', quantri:'quantri', quantritoiuu:'quantri',
    nhansu:'hcns', marketing:'mkt', mktads:'mkt', ketoannoibo:'ketoannb',
    ketoantonghop:'ketoanth' }[norm];
  if (alias) return STAFF_DEPT_LABELS[alias];
  const byNorm = Object.keys(STAFF_DEPT_LABELS).find(k =>
    STAFF_DEPT_LABELS[k].toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '') === norm);
  return (byNorm && STAFF_DEPT_LABELS[byNorm]) || raw || 'Sale';
}
/* v36: 'Nghỉ phép'/'Nghỉ đột xuất' là nghỉ ca, không phải nghỉ việc —
   không được ghi thành trạng thái Nghỉ khóa đăng nhập. */
function staffStatusIsInactive(v) {
  const t = String(v || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  if (/nghi phep|nghi dot xuat/.test(t)) return false;
  return /(^|\s)(nghi|ngung)(\s|$)|nghi viec|da nghi|inactive|vo hieu|disabled/.test(t);
}
/* PIN nhân viên lưu THẲNG số xuống Neon Nhân viên (June chốt
   16:47+16:56 22/12/2026): tạo/sửa/tự cấp không mã hóa lại; bản
   pinenc$v1$ cũ chỉ giải mã thành đúng số thẳng. Giá trị PIN không
   vào log; chỉ Admin xem/Copy qua đường reveal có nhật ký. */
const PIN_ENC_PREFIX = 'pinenc$v1$';
function staffPinSecretCandidates() {
  /* v2.221226.37: như backend — quét mọi biến DATABASE_URL/bí mật
     (kể cả Neon Nhân viên cũ _CU/_2) + biến thể định dạng chuỗi để
     giải mã PIN hai chiều đời cũ sau cắt Nhân viên-2. Không log giá trị. */
  const raw = [process.env.STAFF_PIN_SECRET, process.env.CONN_MANUAL_SECRET,
    process.env.SHIP_POS_KEY_SECRET, process.env.VITOT_CONNECTION_SECRET,
    process.env.DATABASE_URL_NHAN_VIEN, process.env.DATABASE_URL_NHAN_VIEN_CU,
    process.env.DATABASE_URL_NHAN_VIEN_2, process.env.DATABASE_URL,
    process.env.DATABASE_URL_SHIP, process.env.DATABASE_URL_KHO,
    process.env.DATABASE_URL_SALE];
  for (const [k, v] of Object.entries(process.env))
    if (/DATABASE_URL|STAFF_PIN|CONN_MANUAL|SHIP_POS_KEY|VITOT_CONNECTION/.test(k)) raw.push(v);
  const variants = [];
  for (const item of raw) {
    const v = String(item || '').trim().replace(/^["']|["']$/g, '');
    if (!v) continue;
    const add = x => { if (x && !variants.includes(x)) variants.push(x); };
    add(v);
    if (/^postgres(ql)?:\/\//i.test(v)) {
      add(v.replace(/^postgres:\/\//i, 'postgresql://'));
      add(v.replace(/^postgresql:\/\//i, 'postgres://'));
      try {
        const u = new URL(v);
        u.searchParams.delete('sslmode'); u.searchParams.delete('channel_binding');
        add(u.toString()); add(u.toString().replace(/\?$/, ''));
        const bare = u.toString().replace(/\?$/, '');
        for (const q of ['?sslmode=require', '?sslmode=require&channel_binding=require'])
          for (const b of [bare, bare.replace(/^postgres:\/\//i, 'postgresql://'),
              bare.replace(/^postgresql:\/\//i, 'postgres://')]) add(b + q);
      } catch {}
    }
  }
  return variants.map(x =>
    crypto.createHash('sha256').update('vitot-staff-pin-v1:' + x).digest());
}
function decryptStaffPin(stored) {
  const v = String(stored || '').trim();
  if (!v.startsWith(PIN_ENC_PREFIX)) return '';
  const parts = v.slice(PIN_ENC_PREFIX.length).split('.');
  if (parts.length !== 3) return '';
  for (const secret of staffPinSecretCandidates()) {
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', secret,
        Buffer.from(parts[0], 'base64url'));
      d.setAuthTag(Buffer.from(parts[1], 'base64url'));
      return Buffer.concat([d.update(Buffer.from(parts[2], 'base64url')),
        d.final()]).toString('utf8');
    } catch {}
  }
  return '';
}
function isEasyStaffPin(pin) {
  const p = String(pin || '');
  if (!/^\d{6}$/.test(p)) return true;
  if (/^(\d)\1{5}$/.test(p)) return true;
  const d = [...p].map(Number);
  const seq = step => d.every((x, i) => !i || x === (d[i-1] + step + 10) % 10);
  return seq(1) || seq(-1) || /^(012345|123456|234567|345678|456789|567890|987654|876543|765432|654321|543210|111111|000000)$/.test(p)
    || /^(.{2,3})\1+$/.test(p);
}
function generateStaffPin(used) {
  for (let i = 0; i < 200; i++) {
    const pin = String(crypto.randomInt(100000, 1000000));
    if (!isEasyStaffPin(pin) && !(used && used.has(pin))) return pin;
  }
  throw new Error('Chưa sinh được mã đăng nhập không trùng, thử lưu lại.');
}
function staffSourceIdOf(r) {
  if (!r) return '';
  for (const k of ['sourceId','legacyId','legacy_id','staffId','staff_id','id']) {
    const v = String(r[k] || '').trim();
    if (/^staff-[a-z0-9-]+$/i.test(v)) return v;
  }
  return '';
}
function canonicalDeptKey(v) {
  return DEPT_MAP[deptKeyOf(v)] || deptKeyOf(v);
}
/* v43+v44: tạo/sửa/xóa nhân sự ghi THẬT bảng staff Neon Nhân viên
   (env), chờ ghi xong mới báo thành công. Tạo lần đầu (hoặc dòng cũ
   chưa có PIN) tự cấp PIN 6 số mã hóa hai chiều, legacy_id là mã
   nguồn liên kết mắt/Copy; sửa nhân sự đã có PIN không đụng cột pin.
   Xóa chỉ khi confirm (route đã bắt confirm ở workflow). */
async function neonStaffWrite(action, rec, body) {
  const c = envNeonConn('nhanvien');
  if (!c) return null;
  await neonQuery(c, `CREATE TABLE IF NOT EXISTS staff (
    id bigserial PRIMARY KEY, row_no int NOT NULL DEFAULT 0,
    legacy_id text NOT NULL UNIQUE, full_name text NOT NULL DEFAULT '',
    dept text NOT NULL DEFAULT '', role text NOT NULL DEFAULT '',
    pin text NOT NULL DEFAULT '', status text NOT NULL DEFAULT '',
    phone text NOT NULL DEFAULT '')`);
  await neonQuery(c, "ALTER TABLE staff ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT ''");
  await neonQuery(c, 'ALTER TABLE staff ADD COLUMN IF NOT EXISTS deleted_at timestamptz');
  await neonQuery(c, "ALTER TABLE staff ADD COLUMN IF NOT EXISTS deleted_by text NOT NULL DEFAULT ''");
  await neonQuery(c, "ALTER TABLE staff ADD COLUMN IF NOT EXISTS delete_reason text NOT NULL DEFAULT ''");
  /* v64 (June): hồ sơ phụ lưu bền cùng dòng staff, tải lại form
     Sửa nhân sự hiện sẵn dữ liệu đã nhập, không trống. */
  for (const col of ['dob','address','gmail','joined','work_form',
      'work_time','contract_type','contract_end','doc','doc_due'])
    await neonQuery(c, `ALTER TABLE staff ADD COLUMN IF NOT EXISTS ${col} text NOT NULL DEFAULT ''`);
  await neonQuery(c, "ALTER TABLE staff ADD COLUMN IF NOT EXISTS base_salary numeric NOT NULL DEFAULT 0");
  const name = String(rec.name || body.name || '').trim();
  const dept = staffDeptLabel(rec.dept || body.dept);
  const origName = String(body.origName || '').trim();
  const origDept = staffDeptLabel(body.origDept || dept);
  if (action === 'delete') {
    /* v45 (June chốt 21:31 22/12/2026): xóa HẲN đúng một dòng khỏi
       Neon Nhân viên kèm phiên/thiết bị; ưu tiên mã nguồn, thiếu mã
       mà trùng tên+bộ phận thì báo mơ hồ, không xóa cả hai. Nhật ký
       giữ theo retention, không đụng bộ phận khác. */
    const wantedId = staffSourceIdOf(rec) || staffSourceIdOf(body);
    let candidates = [];
    if (wantedId) candidates = await neonQuery(c,
      `SELECT legacy_id, full_name, dept, role, phone, status, deleted_at
       FROM staff WHERE legacy_id=$1`, [wantedId]);
    else if (name) {
      candidates = await neonQuery(c,
        `SELECT legacy_id, full_name, dept, role, phone, status, deleted_at
         FROM staff WHERE full_name=$1 AND dept=$2
           AND deleted_at IS NULL AND COALESCE(status,'') NOT ILIKE '%đã xóa%'
         ORDER BY row_no, id`, [name, dept]);
      const role = String(body.role || rec.role || '').trim();
      const phone = String(body.phone || rec.phone || '').trim();
      if (candidates.length > 1 && (role || phone)) {
        const narrowed = candidates.filter(r =>
          (!role || String(r.role || '') === role)
          && (!phone || String(r.phone || '') === phone));
        if (narrowed.length) candidates = narrowed;
      }
      if (candidates.length > 1) {
        const e = new Error('Có ' + candidates.length + ' dòng trùng '
          + name + ' · ' + dept + ' nhưng dòng đang bấm chưa có mã nguồn. '
          + 'Chưa xóa dòng nào để tránh xóa nhầm; tải lại Nhân sự rồi bấm Xóa đúng dòng.');
        e.status = 409; throw e;
      }
    }
    const target = candidates[0] || null;
    if (!target) return { source:'neon-nhanvien', hardDeleted:false,
      softDeleted:false, deleted:0, legacyId:wantedId || '',
      remainingDuplicates:0 };
    await neonQuery(c,
      'DELETE FROM sessions WHERE staff_id=$1', [target.legacy_id])
      .catch(() => []);
    await neonQuery(c,
      'DELETE FROM account_devices WHERE staff_id=$1', [target.legacy_id])
      .catch(() => []);
    for (const key of ['pin_temp', 'pin_must_change']) {
      await neonQuery(c,
        `UPDATE settings SET value = to_jsonb(
           ((value #>> '{}')::jsonb - $1)::text), updated_at = now()
         WHERE key = $2 AND jsonb_typeof(value) = 'string'
           AND (value #>> '{}') LIKE '{%'`,
        [target.legacy_id, key]).catch(() => []);
    }
    const rows = await neonQuery(c,
      `UPDATE staff SET status='Đã nghỉ', pin=''
       WHERE legacy_id=$1 RETURNING legacy_id, full_name, dept`,
      [target.legacy_id]);
    const remain = await neonQuery(c,
      `SELECT count(*)::int AS n FROM staff
       WHERE full_name=$1 AND dept=$2 AND legacy_id<>$3
         AND deleted_at IS NULL AND COALESCE(status,'') NOT ILIKE '%đã xóa%'`,
      [target.full_name, target.dept, target.legacy_id]);
    return { source:'neon-nhanvien', resigned:rows.length > 0,
      hardDeleted:false, softDeleted:rows.length > 0, status:'Đã nghỉ',
      deleted:rows.length, legacyId:target.legacy_id,
      sourceId:target.legacy_id,
      remainingDuplicates:Number(remain[0] && remain[0].n) || 0 };
  }
  const status = staffStatusIsInactive(rec.status || body.status || body.employmentStatus || '')
    ? 'Nghỉ' : 'Đang làm';
  const role = String(rec.role || body.role || '').trim();
  const phone = String(rec.phone || body.phone || '').trim();
  const prof = {
    dob:String(rec.dob || body.dob || '').slice(0,20),
    address:String(rec.address || body.address || '').slice(0,240),
    gmail:String(rec.gmail || body.gmail || body.email || '').slice(0,120),
    joined:String(rec.joined || rec.startDate || body.joined || body.startDate || '').slice(0,20),
    work_form:String(rec.workForm || rec.form || body.workForm || body.form || '').slice(0,40),
    work_time:String(rec.workTime || body.workTime || '').slice(0,60),
    contract_type:String(rec.contractType || body.contractType || '').slice(0,80),
    contract_end:String(rec.contractEnd || body.contractEnd || '').slice(0,20),
    doc:String(rec.doc || body.doc || '').slice(0,240),
    doc_due:String(rec.docDue || body.docDue || '').slice(0,20),
    base_salary:Number(rec.baseSalary != null ? rec.baseSalary : body.baseSalary) || 0 };
  const wantedId = staffSourceIdOf(rec) || staffSourceIdOf(body);
  /* Tìm dòng nguồn trước để biết tạo mới hay sửa và PIN đã có chưa.
     Chỉ đọc pin phía server để kiểm trùng/giải mã nội bộ, không trả ra. */
  let existing = [];
  if (wantedId) existing = await neonQuery(c,
    'SELECT legacy_id, row_no, pin FROM staff WHERE legacy_id=$1 AND deleted_at IS NULL AND COALESCE(status,\'\') NOT ILIKE \'%đã xóa%\'', [wantedId]);
  if (!existing.length && (origName || name)) existing = await neonQuery(c,
    'SELECT legacy_id, row_no, pin, role, phone FROM staff WHERE full_name=$1 AND dept=$2 AND deleted_at IS NULL AND COALESCE(status,\'\') NOT ILIKE \'%đã xóa%\' ORDER BY row_no, id',
    [origName || name, origName ? origDept : dept]);
  if (!wantedId && existing.length > 1) {
    const origRole = String(body.origRole || '').trim();
    const phone0 = String(body.phone || rec.phone || '').trim();
    const narrowed = existing.filter(r =>
      (!origRole || String(r.role || '') === origRole)
      && (!phone0 || String(r.phone || '') === phone0));
    if (narrowed.length) existing = narrowed;
  }
  if (!wantedId && existing.length > 1) {
    const e = new Error('Có ' + existing.length + ' dòng trùng '
      + (origName || name) + ' · ' + origDept
      + ' nhưng chưa có mã nguồn để sửa đúng dòng. Chưa sửa dòng nào.');
    e.status = 409; throw e;
  }
  const cur = existing[0] || null;
  let autoPin = '', pinAutoIssued = false;
  if (!cur || !String(cur.pin || '').trim()) {
    const all = await neonQuery(c, 'SELECT pin FROM staff');
    const used = new Set();
    for (const r of all) {
      const plain = decryptStaffPin(r.pin)
        || (/^\d{4,6}$/.test(String(r.pin || '').trim()) ? String(r.pin).trim() : '');
      if (plain) used.add(plain);
    }
    autoPin = generateStaffPin(used);
    const givenPin = /^\d{6}$/.test(String(body.__storedPin || '').trim())
      ? String(body.__storedPin).trim() : decryptStaffPin(body.__storedPin);
    if (givenPin) autoPin = givenPin;
    pinAutoIssued = true;
  }
  const storedPin = pinAutoIssued ? autoPin : null; /* lưu thẳng, không mã hóa lại */
  if (cur) {
    const profVals=[prof.dob,prof.address,prof.gmail,prof.joined,
      prof.work_form,prof.work_time,prof.contract_type,
      prof.contract_end,prof.doc,prof.doc_due,prof.base_salary];
    const rows = storedPin
      ? await neonQuery(c,
        `UPDATE staff SET full_name=$1, dept=$2, role=$3, status=$4, phone=$5, pin=$6,
           dob=$7, address=$8, gmail=$9, joined=$10, work_form=$11,
           work_time=$12, contract_type=$13, contract_end=$14,
           doc=$15, doc_due=$16, base_salary=$17
         WHERE legacy_id=$18 RETURNING legacy_id, row_no`,
        [name, dept, role, status, phone, storedPin, ...profVals, cur.legacy_id])
      : await neonQuery(c,
        `UPDATE staff SET full_name=$1, dept=$2, role=$3, status=$4, phone=$5,
           dob=$6, address=$7, gmail=$8, joined=$9, work_form=$10,
           work_time=$11, contract_type=$12, contract_end=$13,
           doc=$14, doc_due=$15, base_salary=$16
         WHERE legacy_id=$17 RETURNING legacy_id, row_no`,
        [name, dept, role, status, phone, ...profVals, cur.legacy_id]);
    const legacyId = rows[0].legacy_id;
    return { source: 'neon-nhanvien', created: false, legacyId,
      sourceId: legacyId, rowNo: Number(rows[0].row_no) || null,
      pinStatus: 'Đã đặt', pinAutoIssued };
  }
  const mx = await neonQuery(c, 'SELECT COALESCE(MAX(row_no),1) AS m FROM staff');
  const rowNo = (Number(mx[0] && mx[0].m) || 1) + 1;
  const legacyId = 'staff-r' + rowNo;
  const rows = await neonQuery(c,
    `INSERT INTO staff (row_no, legacy_id, full_name, dept, role, pin, status, phone,
       dob, address, gmail, joined, work_form, work_time,
       contract_type, contract_end, doc, doc_due, base_salary)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
     RETURNING legacy_id, row_no`,
    [rowNo, legacyId, name, dept, role, storedPin, status, phone,
     prof.dob, prof.address, prof.gmail, prof.joined, prof.work_form,
     prof.work_time, prof.contract_type, prof.contract_end, prof.doc,
     prof.doc_due, prof.base_salary]);
  return { source: 'neon-nhanvien', created: true,
    legacyId: rows[0].legacy_id, sourceId: rows[0].legacy_id,
    rowNo: Number(rows[0].row_no) || rowNo,
    pinStatus: 'Đã đặt', pinAutoIssued: true };
}
async function neonHealthOne(c, source) {
  const started = Date.now();
  const base = { id: c.id || source, name: c.name, group: neonGroupOf(c),
    source, enabled: c.enabled !== false };
  if (c.enabled === false) return { ...base, ok: false, status: 'Đã tắt' };
  try {
    const rows = await neonQuery(c, `SELECT current_database() AS database,
      current_schema() AS schema,
      count(*) FILTER (WHERE table_type='BASE TABLE')::int AS tables,
      count(*) FILTER (WHERE table_type='VIEW')::int AS views,
      count(DISTINCT table_schema)::int AS schemas,
      coalesce(bool_or(has_table_privilege(format('%I.%I',table_schema,table_name),'SELECT')),false) AS can_read,
      coalesce(bool_or(has_table_privilege(format('%I.%I',table_schema,table_name),'INSERT')),false) AS can_insert,
      coalesce(bool_or(has_table_privilege(format('%I.%I',table_schema,table_name),'UPDATE')),false) AS can_update,
      coalesce(bool_or(has_table_privilege(format('%I.%I',table_schema,table_name),'DELETE')),false) AS can_delete,
      coalesce(jsonb_agg(DISTINCT table_schema),'[]'::jsonb) AS schema_names,
      coalesce(jsonb_agg(table_name ORDER BY table_name)
        FILTER (WHERE lower(table_name) IN ('staff','nhan_vien','employees','employee')),'[]'::jsonb) AS staff_tables
      FROM information_schema.tables
      WHERE table_schema NOT IN ('pg_catalog','information_schema')`);
    const r = rows[0] || {};
    const out = { ...base, ok: true, status: 'Kết nối thành công',
      latencyMs: Date.now() - started, database: r.database || '',
      schema: r.schema || '', schemas: Number(r.schemas) || 0,
      schemaNames: r.schema_names || [], tables: Number(r.tables) || 0,
      views: Number(r.views) || 0,
      privileges: { read: !!r.can_read, insert: !!r.can_insert,
        update: !!r.can_update, delete: !!r.can_delete },
      staffTables: r.staff_tables || [] };
    const staffTable = (out.staffTables || [])[0];
    if (staffTable) {
      const cols = await neonQuery(c,
        `SELECT column_name FROM information_schema.columns
         WHERE table_schema NOT IN ('pg_catalog','information_schema')
           AND lower(table_name)=lower($1) ORDER BY ordinal_position`, [staffTable]);
      const names = cols.map(x => String(x.column_name || ''));
      const pinCol = names.find(x => /^(pin|pin_hash|password|password_hash)$/i.test(x));
      const activeCol = names.find(x => /^(active|is_active|enabled|trang_thai|status)$/i.test(x));
      out.staff = { table: staffTable, columns: names.length,
        pinColumn: pinCol || '', activeColumn: activeCol || '' };
      if (pinCol) {
        const q = quoteIdent(pinCol);
        const agg = await neonQuery(c, `SELECT count(*)::int AS total,
          count(*) FILTER (WHERE ${q} IS NULL OR btrim(${q}::text)='')::int AS missing,
          count(*) FILTER (WHERE ${q}::text LIKE 'pinenc$v1$%')::int AS encrypted,
          count(*) FILTER (WHERE ${q}::text LIKE 'scrypt$%')::int AS scrypt,
          count(*) FILTER (WHERE ${q}::text ~ '^[0-9]{4,6}$')::int AS plain,
          count(*) FILTER (WHERE ${q} IS NOT NULL AND btrim(${q}::text)<>''
            AND ${q}::text NOT LIKE 'pinenc$v1$%' AND ${q}::text NOT LIKE 'scrypt$%'
            AND ${q}::text !~ '^[0-9]{4,6}$')::int AS other
          FROM ${quoteIdent(staffTable)}`);
        out.staff.pinFormats = agg[0] || {};
      }
    }
    out.writeTest = await neonWriteTest(c);
    out.latencyMs = Date.now() - started;
    return out;
  } catch (err) {
    const msg = cleanAuthError(err.message, 'Neon chưa phản hồi.');
    return { ...base, ok: false, status: 'Lỗi kết nối',
      latencyMs: Date.now() - started, error: msg,
      writeTest: { ok:false, status:'Lỗi ghi thử', error:msg, rolledBack:true } };
  }
}
async function neonHealthReport(data) {
  const expected = ['Sale', 'Kho', 'Ship', 'Nhân viên'];
  const envTargets = [
    ['Sale','DATABASE_URL_SALE'],['Kho','DATABASE_URL_KHO'],
    ['Ship','DATABASE_URL_SHIP'],['Nhân viên','DATABASE_URL_NHAN_VIEN']
  ].filter(([,env]) => /^postgres(ql)?:\/\//i.test(cleanDbUrl(process.env[env]||'')))
   .map(([group,env]) => ({ source:'Biến môi trường máy chủ', c:{
     id:'env-'+group, name:'Neon '+group+' · env', dept:group, purpose:group,
     type:'neon', secret:cleanDbUrl(process.env[env]),
     address:cleanDbUrl(process.env[env]), enabled:true } }));
  const envSecrets = new Set(envTargets.map(t => String(t.c.secret)));
  const targets = envTargets.concat(data.connections.filter(isNeonConn)
    .filter(c => !envSecrets.has(String(c.secret || c.address || '').trim()))
    .map(c => ({ c, source: 'Cổng Admin gắn' })));
  const results = [];
  for (const t of targets) results.push(await neonHealthOne(t.c, t.source));
  return { ok: true, checkedAt: new Date().toISOString(), expected,
    groups: expected.map(group => ({ group,
      configured: results.some(r => r.group === group),
      ok: results.some(r => r.group === group && r.ok),
      connections: results.filter(r => r.group === group) })),
    other: results.filter(r => !expected.includes(r.group)),
    pinSource: 'App mới không tự kiểm PIN; app cũ kiểm PIN từ nhân sự của nó (Neon Nhân viên khi nguồn hệ thống là PostgreSQL, cầu tạm Sheets khi Neon Nhân viên lỗi/chưa migrated).',
    upstream: (() => { try { return new URL(upstreamBase()).host; } catch { return ''; } })() };
}
async function discoverSheetTabs(c) {
  const id = googleIdFrom(c.address, 'sheet');
  if (c.secret) {
    const url = `${process.env.VITOT_SHEETS_API_URL || 'https://sheets.googleapis.com'}/v4/spreadsheets/${encodeURIComponent(id)}`
      + `?fields=properties.title,sheets.properties&key=${encodeURIComponent(c.secret)}`;
    const { res, text } = await fetchLimited(url, { method: 'GET' }, 15000);
    const payload = parseMaybeJson(text);
    if (res.status < 200 || res.status >= 300 || !payload) {
      throw new Error(`Google Sheets từ chối đọc danh sách tab (HTTP ${res.status}). Kiểm tra link, API Key và quyền chia sẻ.`);
    }
    return (payload.sheets || []).map(x => ({
      id: x.properties.title, name: x.properties.title, kind: 'tab',
      detail: payload.properties && payload.properties.title || '', permission: 'ok'
    }));
  }
  const hash = String(c.address || '').split('#')[1] || '';
  const tab = new URLSearchParams(hash).get('sheet') || '';
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/gviz/tq?tqx=out:json`
    + (tab ? `&sheet=${encodeURIComponent(tab)}` : '');
  const { res } = await fetchLimited(url, { method: 'GET' }, 15000);
  if (res.status < 200 || res.status >= 400) {
    throw new Error(`Chưa đọc được Google Sheets (HTTP ${res.status}). Chia sẻ link xem công khai hoặc nhập API Key Google.`);
  }
  return [{ id: tab || '__first__', name: tab || 'Tab đầu tiên', kind: 'tab',
    detail: tab ? '' : 'Nhập API Key Google để quét đủ mọi tab', permission: 'ok' }];
}
async function discoverDriveFiles(c) {
  const folderId = googleIdFrom(c.address, 'drive');
  if (c.secret) {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
    const url = `${process.env.VITOT_DRIVE_API_URL || 'https://www.googleapis.com'}/drive/v3/files?q=${q}&pageSize=200`
      + `&fields=files(id,name,mimeType)&key=${encodeURIComponent(c.secret)}`;
    const { res, text } = await fetchLimited(url, { method: 'GET' }, 15000);
    const payload = parseMaybeJson(text);
    if (res.status < 200 || res.status >= 300 || !payload) {
      throw new Error(`Google Drive từ chối đọc thư mục (HTTP ${res.status}). Kiểm tra link thư mục, API Key và quyền chia sẻ.`);
    }
    return (payload.files || []).map(f => ({
      id: f.id, name: f.name, kind: 'file',
      detail: /folder/.test(f.mimeType || '') ? 'Thư mục con' : 'File', permission: 'ok'
    }));
  }
  return [{ id: folderId, name: 'Thư mục Drive đã dán', kind: 'file',
    detail: 'Nhập API Key Google để quét file/thư mục con', permission: 'ok' }];
}
function shopeeCreds(c) {
  let o = {};
  try { o = JSON.parse(c.secret || '{}'); } catch {}
  if (!o.partnerId || !o.partnerKey || !o.shopId || !o.accessToken) {
    throw new Error('Shopee cần đủ Partner ID, Partner Key, Shop ID và Access Token.');
  }
  return o;
}
async function shopeeShopInfo(c) {
  const o = shopeeCreds(c);
  const apiPath = '/api/v2/shop/get_shop_info';
  const ts = Math.floor(Date.now() / 1000);
  const base = `${o.partnerId}${apiPath}${ts}${o.accessToken}${o.shopId}`;
  const sign = crypto.createHmac('sha256', String(o.partnerKey)).update(base).digest('hex');
  const host = /^https?:\/\//.test(c.address || '') ? c.address.replace(/\/+$/, '')
    : 'https://partner.shopeemobile.com';
  const url = `${host}${apiPath}?partner_id=${encodeURIComponent(o.partnerId)}`
    + `&timestamp=${ts}&access_token=${encodeURIComponent(o.accessToken)}`
    + `&shop_id=${encodeURIComponent(o.shopId)}&sign=${sign}`;
  const { res, text } = await fetchLimited(url, { method: 'GET' }, 15000);
  const payload = parseMaybeJson(text);
  if (res.status < 200 || res.status >= 300 || !payload || payload.error) {
    throw new Error('Shopee từ chối kiểm tra shop'
      + (payload && (payload.message || payload.error)
        ? ': ' + String(payload.message || payload.error).slice(0, 180)
        : ` (HTTP ${res.status}). Kiểm tra Partner ID/Key, Shop ID và Access Token.`));
  }
  const info = payload.response || payload;
  return { id: String(o.shopId), name: info.shop_name || `Shopee shop ${o.shopId}`,
    kind: 'shop', detail: info.region || '', permission: 'ok' };
}
function inboxPageId(c) {
  const m = String(c.address || '').match(/\/pages\/([^/?#]+)/);
  if (!m) throw new Error('Pancake Inbox cần Page ID của trang.');
  return decodeURIComponent(m[1]);
}
async function testInbox(c) {
  const pageId = inboxPageId(c);
  if (!c.secret) throw new Error('Nhập Access Token Pancake Inbox của trang.');
  let origin = 'https://pages.fm';
  try { origin = new URL(c.address).origin; } catch {}
  const url = `${origin}/api/public_api/v1/pages/${encodeURIComponent(pageId)}`
    + `/conversations?access_token=${encodeURIComponent(c.secret)}&page_size=1`;
  const { res } = await fetchLimited(url, { method: 'GET' }, 15000);
  if (res.status === 401 || res.status === 403) {
    throw new Error(`Pancake Inbox từ chối token (HTTP ${res.status}). Kiểm tra Page ID và Access Token.`);
  }
  if (res.status < 200 || res.status >= 400) {
    throw new Error(`Chưa đọc được Pancake Inbox (HTTP ${res.status}). Kiểm tra Page ID và Access Token.`);
  }
  return pageId;
}
async function discoverScopes(c) {
  const kind = scopeKind(c);
  const started = Date.now();
  if (!kind) {
    return { supported: false, ok: false, scopes: [], ms: 0,
      message: 'Loại kết nối này không có danh sách shop/tài khoản để chọn.' };
  }
  const platformScan = {
    'pancake-pos': () => discoverPancakePosScopes(c),
    neon: () => discoverNeonTables(c),
    postgres: () => discoverNeonTables(c),
    'google-sheets': () => discoverSheetTabs(c),
    'google-drive': () => discoverDriveFiles(c),
    shopee: async () => [await shopeeShopInfo(c)],
    'pancake-inbox': async () => {
      const pageId = await testInbox(c);
      return [{ id: pageId, name: `Trang Pancake ${pageId}`, kind: 'page', detail: '', permission: 'ok' }];
    }
  }[c.type];
  if (platformScan) {
    const scopes = await platformScan();
    const word = scopeLabel(c);
    if (isNeonConn(c)) {
      const dbs = scopes.databases && scopes.databases.length ? scopes.databases : [];
      const bad = scopes.inaccessibleDatabases || [];
      return { supported: true, ok: true, scopes, ms: Date.now() - started,
        message: `Đã kết nối tất cả ${scopes.length} bảng`
          + (dbs.length ? ` ở ${dbs.length} database (${dbs.join(', ')})` : '')
          + ' — không cần tick chọn, bảng thêm sau tự nhận khi mở/làm mới.'
          + ' Quyền đọc/ghi/thêm/sửa/xóa theo đúng chuỗi kết nối Admin gắn.'
          + (bad.length ? ` Chưa vào được database: ${bad.join(', ')} (khóa chưa có quyền).` : '') };
    }
    return { supported: true, ok: true, scopes, ms: Date.now() - started,
      message: scopes.length
        ? `Quét thấy ${scopes.length} ${word}. Admin tick đúng ${word} cần kết nối; app không tự chọn tất cả.`
        : `Chưa thấy ${word} nào. Kiểm tra khóa/quyền của nền tảng.` };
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
  if (isNeonConn(conn)) {
    /* Neon kết nối tất cả: bảng mới tự vào, bảng đã xóa tự ra,
       không giữ bảng mất quyền và không cần tick lại. */
    conn.availableScopes = merged;
    conn.selectedScopeIds = merged.map(x => String(x.id));
    conn.selectedScopes = merged.map(x => ({ id: String(x.id), name: x.name || String(x.id) }));
  } else {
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
  }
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
  if (isNeonConn(conn)) {
    /* Bỏ tick bảng Neon: lựa chọn luôn là tất cả bảng quét thấy. */
    return (conn.availableScopes || []).filter(x => (x.permission || 'ok') === 'ok')
      .map(x => String(x.id));
  }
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
  /* Lưu kèm tên shop đã tick: scheduler nhận diện Shopee theo tên này
     kể cả khi danh sách quét cũ bị lệch/thiếu dòng shop. */
  conn.selectedScopes = selected.map(id => {
    const scope = (conn.availableScopes || []).find(x => String(x.id) === id);
    return { id, name: scope ? scope.name : id };
  });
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
      if (conn.enabled === false || !scopeKind(conn)) continue;
      if (!conn.secret && conn.type !== 'google-sheets' && conn.type !== 'google-drive') continue;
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
  if (isNeonConn(c)) {
    const tables = await discoverNeonTables(c);
    const dbs = tables.databases && tables.databases.length ? tables.databases : [];
    return { ok: true, ms: Date.now() - started, tables: tables.length,
      message: `Neon kết nối thành công: đã kết nối tất cả ${tables.length} bảng`
        + (dbs.length ? ` ở ${dbs.length} database (${dbs.join(', ')})` : '')
        + '; không cần tick chọn, bảng thêm sau tự nhận, quyền đọc/ghi/thêm/sửa/xóa theo chuỗi kết nối.' };
  }
  if (c.type === 'google-sheets' || c.type === 'google-drive' || c.type === 'shopee'
      || c.type === 'pancake-inbox') {
    const scan = await discoverScopes(c);
    const selected = Array.isArray(selectedOverride) ? selectedOverride : (c.selectedScopeIds || []);
    return { ok: scan.ok, ms: Date.now() - started,
      message: scan.message + (selected.length
        ? ` Đang chọn ${selected.length} ${scopeLabel(c)}.` : ` Chưa tick ${scopeLabel(c)} nào.`) };
  }
  const url = new URL(c.address);
  await assertPublicHost(url.hostname);
  if (false) {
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
/* ============================================================
   CẬP NHẬT SHOPEE (v97 June hủy kéo tự động 21/12/2026)
   Không còn lịch tự động 23:00 hay chạy bù. Chỉ nút Cập nhật
   ngay do Admin chủ động bấm mới kéo Shopee/POS; dữ liệu và
   lịch sử cũ giữ nguyên.
   Chống chạy trùng bằng cờ đang chạy (bộ nhớ + kho mã hóa)
   và mốc ngày tự chạy gần nhất. Ghi lần chạy/kết quả/lỗi vào
   lịch sử lịch + nhật ký kết nối.
   ============================================================ */
const SHOPEE_TZ = 'Asia/Bangkok';
function bangkokParts(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SHOPEE_TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(date || new Date());
  const o = {};
  for (const x of parts) o[x.type] = x.value;
  return {
    dateKey: `${o.year}-${o.month}-${o.day}`,
    minutes: Number(o.hour) * 60 + Number(o.minute),
    hour: Number(o.hour), minute: Number(o.minute)
  };
}
function shiftDateKey(dateKey, days) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}
function validScheduleTime(v) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || ''));
}
function getShopeeSchedule(data) {
  data.settings = data.settings && typeof data.settings === 'object' ? data.settings : {};
  let sch = data.settings.shopeeSchedule;
  if (!sch || typeof sch !== 'object') {
    sch = {
      enabled: false, time: '23:00', timezone: SHOPEE_TZ,
      sinceDateKey: bangkokParts().dateKey,
      lastAutoDateKey: null, lastRun: null, running: null, history: [],
      updatedAt: null, updatedBy: ''
    };
    data.settings.shopeeSchedule = sch;
    try { connSave(); } catch {}
  }
  sch.enabled = false; /* v97: khóa kéo Shopee tự động, kể cả cấu hình cũ đang bật */
  if (!validScheduleTime(sch.time)) sch.time = '23:00';
  sch.timezone = SHOPEE_TZ;
  if (!sch.sinceDateKey) sch.sinceDateKey = bangkokParts().dateKey;
  if (!Array.isArray(sch.history)) sch.history = [];
  return sch;
}
function nextShopeeRunAt(sch, now) {
  if (!sch.enabled) return null;
  const at = now || new Date();
  const parts = bangkokParts(at);
  const [hh, mm] = sch.time.split(':').map(Number);
  const schedMinutes = hh * 60 + mm;
  // Asia/Bangkok cố định UTC+7, không đổi giờ mùa.
  const dateKey = parts.minutes < schedMinutes ? parts.dateKey : shiftDateKey(parts.dateKey, 1);
  const [y, mo, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, d, hh - 7, mm)).toISOString();
}
/* Nhận diện shop Shopee mọi biến thể thật: mã số/chuỗi/có khoảng trắng,
   tên chứa Shopee (kể cả không dấu/gạch), hoặc tên đã tick lưu kèm lựa
   chọn. Mã shop Shopee của Vitot: 430292047. */
function normScopeId(v) {
  const x = String(v == null ? '' : v).trim();
  return /^\d+$/.test(x) ? x.replace(/^0+(?=\d)/, '') : x;
}
function isShopeeName(name) {
  const n = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  return /(^| )shopee( |$)/.test(n) || n.includes('shopee');
}
function selectedScopeSnapshot(conn) {
  const snap = new Map();
  for (const x of conn.selectedScopes || []) {
    if (x && x.id != null) snap.set(normScopeId(x.id), x.name || '');
  }
  return snap;
}
function selectedShopeeTargets(data) {
  const targets = [];
  for (const conn of data.connections) {
    if ((conn.type !== 'pancake-pos' && conn.type !== 'shopee')
        || conn.enabled === false || !conn.secret) continue;
    const snap = selectedScopeSnapshot(conn);
    const byId = new Map((conn.availableScopes || [])
      .map(x => [normScopeId(x.id), x]));
    const shops = [];
    for (const rawId of conn.selectedScopeIds || []) {
      const id = normScopeId(rawId);
      const scope = byId.get(id);
      const name = (scope && scope.name) || snap.get(id) || '';
      const isShopee = conn.type === 'shopee' || id === '430292047'
        || isShopeeName(name) || conn.dept === 'Shopee';
      /* Tổng quát (June chốt 17:29): MỌI shop đã tick đều tự đồng bộ +
         hiện dữ liệu, shop mới tick không cần sửa code; Shopee chỉ là
         một trường hợp, không cứng nhắc riêng mã/tên Shopee. */
      /* Shop đã tick mà danh sách quét cũ thiếu/lệch (availableScopes
         không còn dòng này) vẫn là shop Admin đã chọn: đồng bộ theo mã
         đã tick, không báo "chưa có shop Shopee". Chỉ bỏ qua khi quét
         mới nhất khẳng định mất quyền và mã không phải shop Shopee Vitot. */
      if (scope && (scope.permission || 'ok') !== 'ok' && !isShopee) continue;
      shops.push({ id, name: name || (id === '430292047' ? 'VITOT SHOPEE' : id), shopee: isShopee });
    }
    if (shops.length) {
      targets.push({ conn, ids: shops.map(x => x.id), names: shops.map(x => x.name) });
    }
  }
  return targets;
}
function allSelectedPosShops(data) {
  const out = [];
  for (const conn of data.connections) {
    if ((conn.type !== 'pancake-pos' && conn.type !== 'shopee')
        || conn.enabled === false || !conn.secret) continue;
    const snap = selectedScopeSnapshot(conn);
    const byId = new Map((conn.availableScopes || [])
      .map(x => [normScopeId(x.id), x]));
    for (const rawId of conn.selectedScopeIds || []) {
      const id = normScopeId(rawId);
      const scope = byId.get(id);
      const last = ((conn.lastSync && conn.lastSync.shops) || [])
        .find(x => normScopeId(x.id) === id) || null;
      out.push({ id, name: (scope && scope.name) || snap.get(id) || id,
        connection: conn.name,
        shopee: conn.type === 'shopee' || id === '430292047'
          || isShopeeName((scope && scope.name) || snap.get(id) || ''),
        ok: last ? !!last.ok : null,
        ordersTotal: last ? last.ordersTotal : null,
        ordersSample: last ? last.ordersSample : null,
        productsTotal: last ? last.productsTotal : null,
        productsSample: last ? last.productsSample : null,
        error: last ? (last.error || '') : '',
        syncedAt: conn.lastSync ? conn.lastSync.at : null });
    }
  }
  return out;
}
function shopeeConnectionState(data) {
  const pos = data.connections.filter(c =>
    (c.type === 'pancake-pos' || c.type === 'shopee') && c.enabled !== false && c.secret);
  if (!pos.length) return 'no-connection';
  if (!selectedShopeeTargets(data).length) {
    const anySelected = pos.some(c => (c.selectedScopeIds || []).length);
    return anySelected ? 'no-shopee-selected' : 'no-selected';
  }
  return 'ready';
}
function publicShopeeSchedule(data) {
  const sch = getShopeeSchedule(data);
  return {
    connectionState: shopeeConnectionState(data),
    enabled: sch.enabled, time: sch.time, timezone: SHOPEE_TZ,
    nextRunAt: nextShopeeRunAt(sch),
    running: sch.running || null,
    lastRun: sch.lastRun || null,
    history: sch.history.slice(0, 10),
    selectedShopeeShops: selectedShopeeTargets(data).flatMap(t =>
      t.names.map((name, i) => ({ id: t.ids[i], name, connection: t.conn.name }))),
    selectedShops: allSelectedPosShops(data),
    updatedAt: sch.updatedAt || null, updatedBy: sch.updatedBy || ''
  };
}
let shopeeRunPromise = null;
async function runShopeeUpdate(trigger, actor) {
  if (shopeeRunPromise) {
    const err = new Error('Cập nhật Shopee đang chạy, không chạy trùng. Chờ lượt hiện tại xong.');
    err.code = 'SHOPEE_RUNNING';
    throw err;
  }
  const work = (async () => {
    const data = connLoad();
    const sch = getShopeeSchedule(data);
    const startedAt = new Date().toISOString();
    const run = {
      id: crypto.randomUUID(), trigger, scheduledTime: sch.time,
      timezone: SHOPEE_TZ, startedAt, finishedAt: null,
      ok: false, status: 'running', message: 'Đang cập nhật Shopee…',
      connections: []
    };
    sch.running = { id: run.id, trigger, startedAt };
    connSave();
    try {
      let targets = selectedShopeeTargets(data);
      if (!targets.length) {
        /* Tự hồi phục: đã tick shop mà chưa khớp Shopee thì quét lại quyền
           một lượt (danh sách shop cũ có thể lệch) rồi xét lại, thay vì
           báo ngay "chưa có shop Shopee". */
        const pos = data.connections.filter(c =>
          (c.type === 'pancake-pos' || c.type === 'shopee')
          && c.enabled !== false && c.secret && (c.selectedScopeIds || []).length);
        for (const conn of pos) {
          await scanAndApply(conn, 'Hệ thống đối chiếu shop Shopee');
          /* Bổ sung tên đã tick từ danh sách vừa quét. */
          const snap = selectedScopeSnapshot(conn);
          conn.selectedScopes = (conn.selectedScopeIds || []).map(id => {
            const scope = (conn.availableScopes || [])
              .find(x => normScopeId(x.id) === normScopeId(id));
            return { id: String(id),
              name: (scope && scope.name) || snap.get(normScopeId(id)) || String(id) };
          });
        }
        if (pos.length) { connSave(); targets = selectedShopeeTargets(data); }
      }
      if (!targets.length) {
        run.status = 'skipped';
        const st = shopeeConnectionState(data);
        run.message = st === 'no-connection'
          ? 'Chưa có cổng Pancake POS trên máy chủ này — nếu đã gắn khóa trước đây, cổng có thể đã mất khi máy chủ cập nhật (kho tạm). Gắn lại API Key 1 lần ở Thêm kết nối rồi tick shop Shopee.'
          : st === 'no-shopee-selected'
            ? 'Đã tick shop (' + (allSelectedPosShops(data).map(x => x.name + ' · ID ' + x.id).join(', ') || 'chưa rõ tên')
              + ') nhưng chưa đồng bộ được shop nào — kiểm tra quyền shop ở cổng Pancake POS.'
            : 'Cổng Pancake POS đã có nhưng chưa tick shop nào — tick shop cần đồng bộ ở cổng rồi cập nhật lại.';
      } else {
        let allOk = true;
        const summaries = [];
        for (const t of targets) {
          let result;
          try { result = t.conn.type === 'shopee'
              ? await testConnection(t.conn, t.ids)
              : await syncPancakeSelectedShops(t.conn, t.ids); }
          catch (err) { result = { ok: false, shops: [], message: err.message }; }
          const at = new Date().toISOString();
          t.conn.lastShopeeSync = Object.assign({ at, trigger }, result);
          t.conn.lastSync = t.conn.lastShopeeSync;
          t.conn.lastTest = t.conn.lastShopeeSync;
          t.conn.updatedAt = at;
          if (!result.ok) allOk = false;
          summaries.push(`${t.names.join(', ')}: ${result.message}`);
          run.connections.push({
            id: t.conn.id, name: t.conn.name, ok: !!result.ok,
            message: result.message, shops: result.shops || []
          });
        }
        run.ok = allOk;
        run.status = allOk ? 'success' : 'error';
        run.message = (allOk ? 'Cập nhật shop thành công. ' : 'Cập nhật shop có lỗi. ')
          + summaries.join(' · ');
      }
    } catch (err) {
      run.status = 'error';
      run.message = 'Cập nhật Shopee lỗi: ' + String(err && err.message || err).slice(0, 240);
    } finally {
      run.finishedAt = new Date().toISOString();
      sch.running = null;
      sch.lastRun = run;
      sch.history = [run, ...sch.history].slice(0, 30);
      if (trigger === 'auto') sch.lastAutoDateKey = bangkokParts().dateKey;
      connAudit(actor || null,
        trigger === 'auto' ? 'Cập nhật Shopee tự động' : 'Cập nhật Shopee ngay',
        null, run.message);
      connSave();
      try { dataCache.clear(); } catch {}
    }
    return run;
  })();
  shopeeRunPromise = work;
  try { return await work; }
  finally { if (shopeeRunPromise === work) shopeeRunPromise = null; }
}
async function checkShopeeSchedule() {
  return; /* v97: June hủy kéo Shopee tự động; chỉ run-now thủ công */
  if (shopeeRunPromise) return;
  let data;
  try { data = connLoad(); } catch { return; }
  const sch = getShopeeSchedule(data);
  // Tiến trình cũ bị dừng giữa lượt chạy: ghi nhận gián đoạn, cho chạy lại.
  if (sch.running) {
    const interrupted = {
      id: sch.running.id || crypto.randomUUID(), trigger: sch.running.trigger || 'auto',
      scheduledTime: sch.time, timezone: SHOPEE_TZ,
      startedAt: sch.running.startedAt || null, finishedAt: new Date().toISOString(),
      ok: false, status: 'error', connections: [],
      message: 'Lượt cập nhật Shopee bị gián đoạn khi máy chủ khởi động lại.'
    };
    sch.running = null;
    sch.lastRun = interrupted;
    sch.history = [interrupted, ...sch.history].slice(0, 30);
    connAudit(null, 'Cập nhật Shopee gián đoạn', null, interrupted.message);
    connSave();
  }
  if (!sch.enabled) return;
  const parts = bangkokParts();
  const [hh, mm] = sch.time.split(':').map(Number);
  const schedMinutes = hh * 60 + mm;
  const yesterday = shiftDateKey(parts.dateKey, -1);
  const dueToday = parts.minutes >= schedMinutes && sch.lastAutoDateKey !== parts.dateKey;
  // Máy chủ ngủ qua giờ hẹn hôm qua: thức dậy hôm nay thì chạy bù một lượt,
  // tối nay vẫn chạy đúng giờ hẹn. Lịch mới tạo hôm nay không chạy bù.
  const missedYesterday = parts.minutes < schedMinutes
    && sch.sinceDateKey < parts.dateKey
    && sch.lastAutoDateKey !== yesterday
    && sch.lastAutoDateKey !== parts.dateKey;
  if (dueToday || missedYesterday) {
    await runShopeeUpdate('auto', null).catch(err => {
      if (!err || err.code !== 'SHOPEE_RUNNING') {
        console.error('[shopee-schedule]', err && err.message);
      }
    });
  }
}

/* ============================================================
   LỚP DỮ LIỆU TRUNG TÂM (v1.191226.9)
   Mỗi cổng kết nối đăng ký provider theo loại nguồn; mỗi màn
   khai báo khóa dữ liệu chuẩn (client 0388 + docs/anh-xa-du-lieu.md).
   Kết nối/tick thêm -> dữ liệu tự đổ vào mọi màn dùng khóa đó;
   bỏ tick -> rút số. Dashboard chỉ là một màn dùng khóa pos.today.
   Kỷ luật token: chỉ cửa sổ hôm nay Asia/Bangkok, lọc ngày API,
   tổng hợp phía server, đệm 3 phút, chỉ mục đã tick.
   ============================================================ */
const DATA_CACHE_MS = Math.max(30000, Number(process.env.VITOT_DATA_CACHE_MS || 900000));
const dataCache = new Map(); // key -> {at, value}
const dataForceAt = new Map(); // chống spam force/pull-refresh
function clearDataCache(){ try { dataCache.clear(); } catch {} }
/* v84: ghi qua backend chỉ bỏ đệm đúng dataset liên quan.
   Trước đây MỌI POST thành công (kể cả heartbeat loa Kho mỗi
   60 giây, đọc thông báo, chấm công) xóa toàn bộ đệm 15 phút,
   lượt tải màn kế tiếp kéo lại toàn bộ 4 Neon — truyền GB/ngày. */
function invalidateDataCacheFor(target) {
  const t = String(target || '');
  if (/heartbeat|presence|auth\/(login|logout)|pin\/reveal|pos-key\/check/.test(t)) return;
  let affected = null; /* null = không rõ, bỏ toàn bộ như cũ */
  if (/\/weigh/.test(t)) affected = ['db.kho','db.sale'];
  else if (/ship-pos|vandon|ship\//.test(t)) affected = ['db.ship'];
  else if (/\/kho\//.test(t)) affected = ['db.kho'];
  else if (/\/sale\//.test(t)) affected = ['db.sale','hr.errors'];
  else if (/messages|notif/.test(t)) affected = []; /* v85 thông báo một đường /messages */
  else if (/staff|attendance|schedule|leave|ot\b|hr\//.test(t))
    affected = ['hr.people','hr.attendance','hr.schedule','hr.leave','hr.payroll','db.nhanvien'];
  else if (/settings/.test(t)) affected = [];
  if (!affected) { clearDataCache(); return; }
  if (!affected.length) return;
  /* v39: không xóa đệm — đánh dấu stale để lượt /api/data kế
     tiếp trả đệm ngay + làm tươi nền gộp 180s (scheduleDataRefresh).
     Trước đây mỗi ghi Ship/Sale/cân xóa đệm, lượt tải kế kéo lại
     300 dòng/bảng priority của Neon đó. Màn nghiệp vụ vẫn tươi
     qua endpoint delta riêng; dataset tổng hợp chậm tối đa ~180s. */
  for (const [key, hit] of [...dataCache.entries()]) {
    const keysPart = String(key).split('|')[1] || '';
    if (affected.some(a => keysPart.split(',').includes(a)) && hit)
      hit.at = Math.min(hit.at || 0, Date.now() - DATA_CACHE_MS - 1);
  }
}
const POS_STATUS_LABELS = {0:'Mới',17:'Chờ xác nhận',11:'Chờ hàng',12:'Chờ in',13:'Đã in',20:'Đã đặt hàng',1:'Đã xác nhận',8:'Đang đóng hàng',9:'Chờ chuyển hàng',2:'Đã gửi hàng',3:'Đã nhận',16:'Đã thu tiền',4:'Đang hoàn',15:'Hoàn một phần',5:'Hoàn hàng',6:'Đã hủy',7:'Đã xóa'};
const POS_REVENUE_STATUSES = new Set([1,8,9,2,3,16]); // doanh thu chốt từ ĐÃ XÁC NHẬN
function bangkokDayWindow() {
  const dk = bangkokParts().dateKey;
  const [y,m,d] = dk.split('-').map(Number);
  const start = Math.floor(Date.UTC(y,m-1,d) / 1000) - 7*3600;
  return { dateKey: dk, start, end: start + 86400 - 1 };
}
function orderHourBangkok(v) {
  if (v == null) return null;
  let s = String(v);
  if (/^\d+$/.test(s)) { const n = Number(s); return bangkokParts(new Date(n > 1e12 ? n : n*1000)).hour; }
  if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) s = s.replace(' ','T') + 'Z';
  const t = Date.parse(s);
  return Number.isFinite(t) ? bangkokParts(new Date(t)).hour : null;
}
async function posShopToday(c, shop, win) {
  const mcp = await pancakeMcpSession(c);
  const byStatus = {}, byHour = Array.from({length:24},(_,h)=>({hour:h,orders:0,revenue:0}));
  let orders = 0, revenue = 0, cod = 0, prepaid = 0, calls = 0, truncated = false;
  for (let page = 1; page <= 20; page++) {
    const payload = await mcp.call('pos_order', {
      action:'list', shop_id:Number(shop.id), page_size:100, page_number:page,
      update_status:'inserted_at', start_date_time:win.start, end_date_time:win.end,
      option_sort:'inserted_at_asc',
      fields:['id','status','inserted_at','total_price','cod','prepaid']
    });
    calls++;
    const rows = (payload && (payload.data || payload.orders)) || [];
    for (const o of rows) {
      const st = Number(o.status);
      const money = Number(o.total_price) || ((Number(o.cod)||0) + (Number(o.prepaid)||0));
      orders++;
      byStatus[st] = (byStatus[st]||0) + 1;
      if (POS_REVENUE_STATUSES.has(st)) {
        revenue += money; cod += Number(o.cod)||0; prepaid += Number(o.prepaid)||0;
      }
      const h = orderHourBangkok(o.inserted_at);
      if (h != null) { byHour[h].orders++; if (POS_REVENUE_STATUSES.has(st)) byHour[h].revenue += money; }
    }
    const totalPages = Number(payload && payload.total_pages) || 0;
    if (!rows.length || (totalPages && page >= totalPages) || rows.length < 100) break;
    if (page === 20) truncated = true;
  }
  let productsTotal = null, productsSample = [];
  if (/shopee/i.test(String(shop.name || '')) || String(shop.id) === '430292047') {
    try {
      const products = await mcp.call('pos_product', { action:'list', shop_id:Number(shop.id), page_size:12, page_number:1 });
      calls++;
      const pc = mcpCount(products);
      productsTotal = pc.total == null ? pc.sample : pc.total;
      const rows = (products && (products.data || products.products || products.items)) || [];
      productsSample = rows.slice(0, 12).map(x => String(x.name || x.product_name || x.title || x.id || '')).filter(Boolean);
    } catch (err) { productsSample = []; }
  }
  return { id:String(shop.id), name:shop.name, ok:true, orders, revenue, cod, prepaid,
    byStatus, byHour, calls, truncated, productsTotal, productsSample };
}
/* Provider registry: loại nguồn -> khóa dữ liệu chuẩn + hàm cấp.
   Thêm nguồn mới = thêm 1 provider ở đây, màn dùng khóa tự có số. */

/* Nhân sự từ Neon sẵn có (v1.191226.13, mở rộng HCNS v20): tự nhận
   bảng/cột tương đương cho people/attendance/leave/contracts/
   payroll/schedule, chỉ chọn cột an toàn. PIN/mật khẩu/hash/token/
   secret/key thật không bao giờ được SELECT ra khỏi Neon; chỉ trạng
   thái pinStatus/keyStatus (đã đặt/chưa đặt, đã cài/chưa cài) đi qua.
   Dataset hr.* còn gộp workflow/settings ở mergeHrWorkflow sau đệm
   15 phút nên sửa HCNS hiện ngay mà không kéo Neon lại. */
const HR_DATA_KEYS = ['hr.people','hr.attendance','hr.leave','hr.contracts',
  'hr.payroll','hr.schedule','hr.notifications','hr.reminders','hr.errors'];
const HR_READ_DEPTS = ['hcns','admin','giamdoc']; // /api/data khóa hr.*
const HR_WRITE_DEPTS = ['hcns','admin']; // Giám đốc xem, không ghi HCNS
const HR_TABLE_KINDS = [
  ['people', /^(staff|staff_members?|hr_staff|employees?|personnel|people|nhan_vien|nhanvien|nhan_su|nhansu|danh_sach_nhan_vien|users?|accounts?|profiles?|workers?)$/i],
  ['leave', /^(leave|leaves|leave_requests?|nghi_phep|nghiphep|don_nghi|don_nghi_phep|time_off|absences?)$/i],
  ['contracts', /^(contracts?|hop_dong|hopdong|employment_contracts?|labor_contracts?)$/i],
  ['payroll', /^(payroll|payrolls|salaries|salary|luong|bang_luong|bangluong|pay_periods?|payroll_periods?)$/i],
  ['schedule', /^(work_schedule|schedules?|shifts?|shift_registrations?|schedule_registrations?|lich_lam_viec|lichlamviec|dang_ki_lich|dangkylich)$/i],
  ['attendance', /^(attendance|attendance_records?|cham_cong|chamcong|bang_cham_cong|checkins?|check_ins?|timekeeping)$/i],
  ['notifications', /^(notifications?|thong_bao|thongbao|announcements?)$/i],
  ['reminders', /^(reminders?|nhac_viec|nhacviec|tasks?)$/i],
  ['errors', /^(error_catalog|errors?|loi|danh_muc_loi|fault_catalog|sale_errors?|staff_errors?)$/i]
];
const HR_SAFE_STATUS_COL = /^(pin_status|has_pin|pin_set|key_status|has_key|key_set|pos_key_status|has_pos_key|pos_key_set)$/i;
const HR_SENSITIVE_COL = /(pin|password|passwd|secret|token|hash|credential|api[_-]?key|pos[_-]?key|access[_-]?key|private|cccd|cmnd|identity_card|bank|account_no|account_number|so_tai_khoan)/i;
function hrSafeCol(name) {
  return HR_SAFE_STATUS_COL.test(String(name || ''))
    || !HR_SENSITIVE_COL.test(String(name || ''));
}
function hrKindOf(table) {
  const hit = HR_TABLE_KINDS.find(([, re]) => re.test(String(table || '')));
  return hit ? hit[0] : '';
}
function hrPick(row, names) {
  for (const n of names) {
    const k = Object.keys(row || {}).find(x => x.toLowerCase() === n);
    if (k && row[k] != null && String(row[k]).trim() !== '') return row[k];
  }
  return '';
}
function hrText(v) { return v == null ? '' : String(v).slice(0, 240); }
function hrNum(v) {
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const n = Number(String(v).replace(/[^\d.,-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}
function hrDateOnly(v) {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return bangkokParts(v).dateKey;
  }
  const t = hrText(v).trim();
  const m = t.match(/^(\d{4})-(\d{2})-(\d{2})/)
    || t.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (m) return m[1].length === 4 ? `${m[1]}-${m[2]}-${m[3]}`
    : `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(t);
  if (t && !Number.isNaN(d.getTime())) {
    return bangkokParts(d).dateKey;
  }
  return t.slice(0, 10);
}
function hrDaysInclusive(from, to) {
  const a = Date.parse(hrDateOnly(from) + 'T00:00:00Z');
  const b = Date.parse(hrDateOnly(to) + 'T00:00:00Z');
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return 0;
  return Math.round((b - a) / 86400000) + 1;
}
function hrStatusText(v, yes, no) {
  if (v === true || v === 1) return yes;
  if (v === false || v === 0) return no;
  const t = hrText(v).trim();
  if (!t) return '';
  if (/^(true|1|yes|da|đã)/i.test(t)) return yes;
  if (/^(false|0|no|chua|chưa)/i.test(t)) return no;
  return t.slice(0, 40);
}
function hrLeaveState(v) {
  const t = hrText(v).trim();
  if (!t) return 'CHỜ DUYỆT';
  if (/từ chối|tu choi|reject|denied/i.test(t)) return 'TỪ CHỐI';
  if (/đã ghi nhận|da ghi nhan|auto.?record|recorded/i.test(t)) return 'ĐÃ GHI NHẬN';
  if (/đã duyệt|da duyet|approved|^approve/i.test(t)) return 'ĐÃ DUYỆT';
  if (/chờ|cho duyet|pending|waiting/i.test(t)) return 'CHỜ DUYỆT';
  return t.toUpperCase().slice(0, 40);
}
function hrNormKey(v) {
  return String(v == null ? '' : v).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '');
}
function hrSamePerson(a, b) {
  if (!a || !b) return false;
  const asid = staffSourceIdOf(a), bsid = staffSourceIdOf(b);
  if (asid && bsid) return asid === bsid;
  const aid = String(a.id || a.staffId || ''), bid = String(b.id || b.staffId || '');
  if (aid && bid && aid === bid) return true;
  const an = hrNormKey(a.name), bn = hrNormKey(b.name);
  if (!an || an !== bn) return false;
  const ad = canonicalDeptKey(a.dept || a.boPhan || '');
  const bd = canonicalDeptKey(b.dept || b.boPhan || '');
  return !ad || !bd || ad === bd;
}
function hrDatasetSummary(key, ds) {
  ds.rows = Array.isArray(ds.rows) ? ds.rows : [];
  ds.total = ds.rows.length;
  if (key === 'hr.people') {
    ds.byDept = {};
    for (const r of ds.rows) ds.byDept[r.dept || 'Chưa rõ bộ phận'] =
      (ds.byDept[r.dept || 'Chưa rõ bộ phận'] || 0) + 1;
    ds.active = ds.rows.filter(r => r.active !== false
      && !/nghỉ việc|nghi viec|đã nghỉ|da nghi|inactive|disabled|khóa tài khoản|khoa tai khoan/i.test(String(r.status || ''))).length;
  }
  if (key === 'hr.attendance' || key === 'hr.schedule') {
    ds.todayKey = bangkokParts().dateKey;
    ds.today = ds.rows.filter(r =>
      String(r.date || '').slice(0, 10) === ds.todayKey).length;
  }
  if (key === 'hr.leave') {
    ds.waiting = ds.rows.filter(r => r.state === 'CHỜ DUYỆT').length;
    ds.approved = ds.rows.filter(r => r.state === 'ĐÃ DUYỆT').length;
    ds.recorded = ds.rows.filter(r => r.state === 'ĐÃ GHI NHẬN').length;
    ds.rejected = ds.rows.filter(r => r.state === 'TỪ CHỐI').length;
  }
  if (key === 'hr.contracts') {
    const today = bangkokParts().dateKey;
    const in45 = new Date(Date.parse(today + 'T00:00:00Z') + 45 * 86400000)
      .toISOString().slice(0, 10);
    ds.expiringSoon = ds.rows.filter(r => {
      const e = hrDateOnly(r.endDate || r.contractEnd);
      return e >= today && e <= in45;
    }).length;
    ds.missingDoc = ds.rows.filter(r =>
      r.doc && !/^đủ hồ sơ$/i.test(String(r.doc).trim())).length;
  }
  if (key === 'hr.payroll') {
    ds.totalPay = ds.rows.reduce((a, r) => a + (Number(r.total) || 0), 0);
    const periods = new Map((ds.periods || []).map(x => [x.period, x]));
    for (const r of ds.rows) {
      if (!r.period) continue;
      if (!periods.has(r.period)) periods.set(r.period,
        { period:r.period, locked:false, rows:0, totalPay:0 });
      const x = periods.get(r.period);
      x.rows = ds.rows.filter(y => y.period === r.period).length;
      x.totalPay = ds.rows.filter(y => y.period === r.period)
        .reduce((a, y) => a + (Number(y.total) || 0), 0);
      if (r.locked) x.locked = true;
    }
    ds.periods = [...periods.values()]
      .sort((a, b) => String(b.period).localeCompare(String(a.period)));
    ds.lockedPeriods = ds.periods.filter(x => x.locked).map(x => x.period);
  }
  return ds;
}
/* v2.221226.40: vân tay rẻ từng bảng dataset (count + max id/seq +
   max xmin để bắt sửa tại chỗ như cân xong/báo cáo Sale sửa dòng cũ)
   trước mỗi lượt refresh. Vân tay không đổi thì dùng lại rows đã
   kéo trong RAM, không kéo lại 300 dòng/bảng từ Neon. Vân tay lỗi
   (view không có xmin, bảng chưa có) thì kéo rows như cũ. */
const neonTableRowsCache = new Map();
async function neonTableFingerprint(c, t, allCols) {
  try {
    const idCol = allCols.includes('id') ? 'id'
      : allCols.includes('seq') ? 'seq' : '';
    const mx = idCol ? `COALESCE(max(${quoteIdent(idCol)})::text, '')` : "''";
    const rows = await neonQuery(c,
      `SELECT count(*)::bigint AS n, ${mx} AS mx,
         COALESCE(max(xmin::text::bigint), 0) AS xv
       FROM ${quoteIdent(t.schema)}.${quoteIdent(t.table)}`,
      [], t.db || undefined);
    const r = rows[0] || {};
    return [r.n, r.mx, r.xv].join(':');
  } catch { return ''; }
}
function neonTableCacheGet(key, fp) {
  if (!fp) return null;
  const hit = neonTableRowsCache.get(key);
  return hit && hit.fp === fp ? hit : null;
}
function neonTableCacheSet(key, fp, rows) {
  if (!fp) return;
  neonTableRowsCache.set(key, { fp, rows:structuredClone(rows) });
  if (neonTableRowsCache.size > 300)
    neonTableRowsCache.delete(neonTableRowsCache.keys().next().value);
}
/* v105: vân tay GỘP một truy vấn cho mọi bảng của một Neon (trước:
   mỗi bảng một truy vấn vân tay mỗi lượt làm tươi — Kho 6, Ship 3,
   Nhân viên tới 9 lượt chỉ để hỏi "có đổi không"). Lỗi gộp -> rỗng,
   nơi gọi kéo rows như cũ, không kẹt dữ liệu cũ. */
async function neonTableFingerprints105(c, items) {
  const out = new Map();
  const usable = (items || []).filter(x => x && x.t && x.t.table);
  if (!usable.length) return out;
  try {
    const sql = usable.map((x, i) => {
      const allCols = x.allCols || [];
      const idCol = allCols.includes('id') ? 'id'
        : allCols.includes('seq') ? 'seq' : '';
      const mx = idCol ? `COALESCE(max(${quoteIdent(idCol)})::text, '')` : "''";
      return `SELECT ${i} AS idx, count(*)::bigint AS n, ${mx} AS mx,
        COALESCE(max(xmin::text::bigint), 0) AS xv
        FROM ${quoteIdent(x.t.schema)}.${quoteIdent(x.t.table)}`;
    }).join(' UNION ALL ');
    const rows = await neonQuery(c, sql, [], usable[0].t.db || undefined);
    for (const r of rows || []) {
      const x = usable[Number(r.idx)];
      if (x) out.set(x.fpKey, [r.n, r.mx, r.xv].join(':'));
    }
  } catch { return new Map(); }
  return out;
}
/* v105: delta theo xmin — vân tay đổi nhưng chỉ vài dòng ghi mới thì
   kéo đúng dòng đổi (xmin > mốc cũ) và gộp vào đệm, thay vì kéo lại
   300 dòng/bảng. Xóa dòng (count giảm), delta tràn trần, hoặc delta
   rỗng mà vân tay đổi (dòng rời cửa sổ lọc) -> null = kéo đầy đủ. */
function neonFpParts105(fp) {
  const a = String(fp || '').split(':');
  return { n:Number(a[0]) || 0, mx:a[1] || '', xv:Number(a[2]) || 0 };
}
function neonDeltaPlan105(hit, fp) {
  if (!hit || !hit.fp || !fp || hit.fp === fp) return null;
  const prev = neonFpParts105(hit.fp), cur = neonFpParts105(fp);
  if (!prev.xv || cur.xv <= prev.xv || cur.n < prev.n) return null;
  return { prevXv:prev.xv, prevN:prev.n, curN:cur.n };
}
function neonMergeDelta105(cachedRows, deltaRows, keyOf, limit, sortDescKey) {
  const byKey = new Map();
  const order = [];
  for (const r of cachedRows || []) { const k = keyOf(r); byKey.set(k, r); order.push(k); }
  for (const r of deltaRows || []) {
    const k = keyOf(r);
    if (!byKey.has(k)) order.unshift(k);
    byKey.set(k, r);
  }
  let rows = order.map(k => byKey.get(k));
  if (sortDescKey) rows.sort((a, b) =>
    (Number(b[sortDescKey]) || 0) - (Number(a[sortDescKey]) || 0));
  return rows.slice(0, limit || 300);
}
/* Xóa + thêm cùng lúc (count không giảm) mà delta có khóa mới:
   dòng đã xóa còn trong đệm -> bỏ delta, kéo đầy đủ. */
function neonDeltaUsable105(cachedRows, deltaRows, keyOf, plan) {
  if (!deltaRows || !deltaRows.length || deltaRows.length > 300) return false;
  if (plan.curN > plan.prevN) return true;
  const keys = new Set((cachedRows || []).map(keyOf));
  return deltaRows.every(r => keys.has(keyOf(r)));
}
function neonRowKey105(r) {
  if (r && r.id != null && r.id !== '') return 'id:' + r.id;
  if (r && r.seq != null && r.seq !== '') return 'seq:' + r.seq;
  if (r && r.legacy_id) return 'legacy:' + r.legacy_id;
  if (r && r.code) return 'code:' + r.code;
  return 'json:' + JSON.stringify(r || {});
}
async function neonHrDatasets(c, selected, wantedKeys) {
  const kinds = wantedKeys && wantedKeys.length
    ? wantedKeys.filter(k => k.startsWith('hr.')).map(k => k.slice(3)) : null;
  const wanted = selected.map(sc => ({ sc, t:parseTableId(sc.id), kind:hrKindOf(parseTableId(sc.id).table) }))
    .filter(x => x.kind && (!kinds || kinds.includes(x.kind)));
  const out = {};
  const errors = [];
  /* v105: chuẩn bị cột + khóa vân tay mọi bảng trước, hỏi vân tay
     gộp một truy vấn; vòng chính dùng lại, không hỏi từng bảng. */
  const prep105 = new Map();
  for (const { sc, t, kind } of wanted) {
    try {
      const colKey = (c.id || '') + '|' + t.schema + '.' + t.table;
      let cols = (neonSchemaColsCache.get(colKey) || {}).cols;
      if (!cols || Date.now() - neonSchemaColsCache.get(colKey).at > 86400000) {
        cols = await neonQuery(c,
          'SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=$2 ORDER BY ordinal_position',
          [t.schema, t.table], t.db || undefined);
        neonSchemaColsCache.set(colKey, { at:Date.now(), cols });
      }
      const allCols = cols.map(x => String(x.column_name));
      const safe = allCols.filter(hrSafeCol);
      const today85 = bangkokParts().dateKey;
      const shiftDay85 = n => { const d = new Date(today85 + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0,10); };
      const month85 = (y,m) => y + '-' + String(m).padStart(2,'0');
      const y85 = Number(today85.slice(0,4)), m85 = Number(today85.slice(5,7));
      const schedFrom85 = month85(m85 === 1 ? y85 - 1 : y85, m85 === 1 ? 12 : m85 - 1) + '-01';
      const schedTo85 = month85(m85 >= 11 ? y85 + 1 : y85, m85 >= 11 ? m85 - 10 : m85 + 2) + '-01';
      const dateCol85 = kind === 'attendance'
        ? safe.find(x => /^(work_date|date|shift_date)$/i.test(x))
        : kind === 'schedule' ? safe.find(x => /^(date|shift_date|work_date)$/i.test(x)) : '';
      const window85 = dateCol85 && kind === 'attendance'
        ? { from:shiftDay85(-62), to:shiftDay85(1) }
        : dateCol85 && kind === 'schedule' ? { from:schedFrom85, to:schedTo85 } : null;
      const fpKey = (c.id || '') + '|hr:' + kind + '|' + (t.db || '') + '.'
        + t.schema + '.' + t.table + '|' + safe.join(',')
        + (window85 ? '|win:' + window85.from + ':' + window85.to : '');
      prep105.set(sc, { cols, allCols, safe, window85, dateCol85, fpKey });
    } catch { /* vòng chính tự báo lỗi đúng bảng */ }
  }
  const fpMap105 = await neonTableFingerprints105(c,
    wanted.filter(x => prep105.has(x.sc)).map(x => ({
      t:x.t, allCols:prep105.get(x.sc).allCols, fpKey:prep105.get(x.sc).fpKey })));
  for (const { sc, t, kind } of wanted) {
    try {
      const colKey=(c.id||'')+'|'+t.schema+'.'+t.table;
      let cols=(prep105.get(sc) || {}).cols
        || (neonSchemaColsCache.get(colKey)||{}).cols;
      const colsHit106=neonSchemaColsCache.get(colKey);
      if(!cols||!colsHit106||Date.now()-colsHit106.at>86400000){
        cols = await neonQuery(c,
          'SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=$2 ORDER BY ordinal_position',
          [t.schema, t.table], t.db || undefined);
        neonSchemaColsCache.set(colKey,{at:Date.now(),cols});
      }
      const allCols = cols.map(x => String(x.column_name));
      const safe = allCols.filter(hrSafeCol);
      if (!safe.length) continue;
      /* v40: bảng staff cũ chỉ có cột pin gốc (không có pin_status)
         nên trước đây PIN luôn hiện Chưa đặt. Chỉ SELECT boolean
         có/không của PIN/Key POS, tuyệt đối không lấy giá trị. */
      const pinCol = allCols.find(x => /^(pin|pin_hash|pin_encrypted|pin_enc|ma_pin)$/i.test(x));
      const keyCol = allCols.find(x => /^(pos_key|pos_api_key|ship_pos_key|api_key|key_pos)$/i.test(x));
      const derived = [];
      if (kind === 'people' && pinCol && !safe.includes('pin_set'))
        derived.push(`(${quoteIdent(pinCol)} IS NOT NULL AND ${quoteIdent(pinCol)}::text <> '') AS pin_set`);
      if (kind === 'people' && keyCol && !safe.includes('key_set'))
        derived.push(`(${quoteIdent(keyCol)} IS NOT NULL AND ${quoteIdent(keyCol)}::text <> '') AS key_set`);
      if (kind === 'notifications') { /* v85 stub client cũ, không query Neon */
        out['hr.notifications'] = { rows:[], totalRows:0, stub85:true }; continue;
      }
      const orderCol = safe.find(x => /^(period|pay_period|from_date|start_date|work_date|date|due_date|created_at|at_text|updated_at|id)$/i.test(x));
      const order = orderCol ? ` ORDER BY ${quoteIdent(orderCol)} DESC` : '';
      const limit = { people:500, payroll:500, schedule:500 }[kind] || 300;
      /* v85 cửa sổ hẹp dùng chung: chấm công 62 ngày, lịch tháng
         trước -> tháng sau; đưa cửa sổ vào fpKey qua nửa đêm. */
      const today85 = bangkokParts().dateKey;
      const shiftDay85 = n => { const d = new Date(today85 + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0,10); };
      const month85 = (y,m) => y + '-' + String(m).padStart(2,'0');
      const y85 = Number(today85.slice(0,4)), m85 = Number(today85.slice(5,7));
      const schedFrom85 = month85(m85 === 1 ? y85 - 1 : y85, m85 === 1 ? 12 : m85 - 1) + '-01';
      const schedTo85 = month85(m85 >= 11 ? y85 + 1 : y85, m85 >= 11 ? m85 - 10 : m85 + 2) + '-01';
      const dateCol85 = kind === 'attendance'
        ? safe.find(x => /^(work_date|date|shift_date)$/i.test(x))
        : kind === 'schedule' ? safe.find(x => /^(date|shift_date|work_date)$/i.test(x)) : '';
      const window85 = dateCol85 && kind === 'attendance'
        ? { from:shiftDay85(-62), to:shiftDay85(1) }
        : dateCol85 && kind === 'schedule' ? { from:schedFrom85, to:schedTo85 } : null;
      const where85 = window85
        ? ` WHERE ${quoteIdent(dateCol85)}::text >= '${window85.from}' AND ${quoteIdent(dateCol85)}::text < '${window85.to}'` : '';
      const fpKey = (c.id || '') + '|hr:' + kind + '|' + (t.db || '') + '.'
        + t.schema + '.' + t.table + '|' + safe.join(',')
        + (window85 ? '|win:' + window85.from + ':' + window85.to : '');
      const fp = fpMap105.get(fpKey)
        || await neonTableFingerprint(c, t, allCols);
      const fpHit = neonTableCacheGet(fpKey, fp);
      let mapped = fpHit ? structuredClone(fpHit.rows) : null;
      /* v105 delta dòng đổi cho bảng HR (staff là chính): kéo đúng
         dòng xmin mới, map riêng rồi gộp theo khóa nghiệp vụ. */
      const deltaPlan105 = !mapped && neonDeltaPlan105(
        neonTableRowsCache.get(fpKey), fp);
      let deltaBase105 = null;
      if (deltaPlan105) {
        try {
          const dWhere = (where85 ? where85 + ' AND ' : ' WHERE ')
            + `xmin::text::bigint > ${deltaPlan105.prevXv}`;
          const dRows = await neonQuery(c,
            `SELECT ${safe.map(quoteIdent).concat(derived).join(', ')} FROM ${quoteIdent(t.schema)}.${quoteIdent(t.table)}${dWhere}${order} LIMIT 301`,
            [], t.db || undefined);
          const cached105 = neonTableRowsCache.get(fpKey).rows;
          const cachedIds105 = new Set(cached105.map(r => String(r.id || '')));
          const usable105 = dRows.length && dRows.length <= 300
            && (deltaPlan105.curN > deltaPlan105.prevN
              || dRows.every(r => cachedIds105.has(
                String(r.id != null ? r.id : (r.legacy_id || '')))));
          if (usable105)
            deltaBase105 = { rows:dRows,
              cached:structuredClone(cached105) };
        } catch { deltaBase105 = null; }
      }
      if (!mapped) {
      const rows = deltaBase105 ? deltaBase105.rows : await neonQuery(c,
        `SELECT ${safe.map(quoteIdent).concat(derived).join(', ')} FROM ${quoteIdent(t.schema)}.${quoteIdent(t.table)}${where85}${order} LIMIT ${limit}`,
        [], t.db || undefined);
      mapped = [];
      if (kind === 'people') mapped = rows.map(r => {
        const startDate = hrDateOnly(hrPick(r,['start_date','joined','join_date','hire_date','ngay_vao_lam','employment_start']));
        const form = hrText(hrPick(r,['work_form','form','default_mode','work_mode','mode','hinh_thuc','hinh_thuc_lam_viec']));
        return {
        id:hrText(hrPick(r,['legacy_id','staff_id','employee_id','id','code'])),
        employeeCode:hrText(hrPick(r,['employee_code','ma_nv','employee_id'])),
        attendanceCode:hrText(hrPick(r,['attendance_code','ma_cham_cong'])),
        boPhan:hrText(hrPick(r,['dept','department','bo_phan','bophan','team'])),
        active:(()=>{const v=hrPick(r,['employment_status','status','state','trang_thai','active']);
          if(v===true||v===1)return true; if(v===false||v===0)return false;
          const s=hrText(v).toLowerCase();
          if(/nghỉ phép|nghi phep|nghỉ đột xuất|nghi dot xuat/.test(s))return true;
          return !/nghỉ việc|nghi viec|đã nghỉ|da nghi|^nghỉ$|^nghi$|inactive|disabled|vô hiệu|vo hieu|khóa tài khoản|khoa tai khoan|đã xóa|da xoa|deleted/.test(s);})(),
        sourceId:staffSourceIdOf({legacy_id:hrPick(r,['legacy_id']),staff_id:hrPick(r,['staff_id']),id:hrPick(r,['id'])}),
        legacyId:hrText(hrPick(r,['legacy_id'])),
        name:hrText(hrPick(r,['full_name','name','staff_name','employee_name','display_name','username','ten','ho_ten','ho_va_ten','ten_nhan_vien'])),
        dept:hrText(hrPick(r,['dept','department','bo_phan','bophan','team'])),
        role:hrText(hrPick(r,['role','position','title','chuc_vu','job_title'])),
        status:(()=>{const v=hrPick(r,['employment_status','status','state','trang_thai','active']);return v===true||v===1?'Đang làm':v===false||v===0?'Nghỉ việc':hrText(v);})(),
        phone:hrText(hrPick(r,['phone','phone_number','mobile','sdt','so_dien_thoai'])),
        dob:hrDateOnly(hrPick(r,['dob','date_of_birth','birth_date','ngay_sinh'])),
        address:hrText(hrPick(r,['address','home_address','dia_chi'])),
        gmail:hrText(hrPick(r,['gmail','work_email','email'])),
        startDate, joined:startDate, form, workForm:form,
        workTime:hrText(hrPick(r,['work_time','work_hours','shift_time','fixed_shift','gio_lam','thoi_gian_lam_viec'])),
        baseSalary:hrNum(hrPick(r,['base_salary','salary_base','base_pay','luong_co_ban'])),
        contractType:hrText(hrPick(r,['contract_type','loai_hop_dong'])),
        contractEnd:hrDateOnly(hrPick(r,['contract_end','contract_end_date','hop_dong_het_han','end_date'])),
        doc:hrText(hrPick(r,['doc_status','doc','document_status','documents','ho_so'])),
        docDue:hrDateOnly(hrPick(r,['doc_due','doc_due_date','han_bo_sung_ho_so'])),
        pinStatus:hrStatusText(hrPick(r,['pin_status','has_pin','pin_set']),'Đã đặt','Chưa đặt'),
        keyStatus:hrStatusText(hrPick(r,['key_status','has_key','key_set','pos_key_status','has_pos_key','pos_key_set']),'Đã cài','Chưa cài'),
        source:'neon', connId:c.id, connName:c.name || 'Neon'
        };
      }).filter(x => x.name || x.id);
      else if (kind === 'attendance') mapped = rows.map(r => ({
        staffId:hrText(hrPick(r,['staff_id','employee_id','legacy_id','id'])),
        employeeCode:hrText(hrPick(r,['employee_code','ma_nv'])),
        name:hrText(hrPick(r,['staff_name','full_name','name','employee_name'])),
        dept:hrText(hrPick(r,['dept','bo_phan','department'])),
        date:hrDateOnly(hrPick(r,['work_date','date','ngay','shift_date'])),
        checkIn:hrText(hrPick(r,['check_in','check_in_at','in','vao_ca','start_time'])),
        checkOut:hrText(hrPick(r,['check_out','check_out_at','out','ra_ca','end_time'])),
        status:hrText(hrPick(r,['status','state','trang_thai','shift','ca'])),
        source:'neon', connId:c.id, connName:c.name || 'Neon'
      })).filter(x => x.name || x.staffId || x.date);
      else if (kind === 'notifications') mapped = rows.map(r => ({
        at:hrText(hrPick(r,['at_text','created_at','at','time'])),
        sender:hrText(hrPick(r,['sender','created_by_name','from'])),
        recipient:hrText(hrPick(r,['recipient','assignee_name','to'])),
        content:hrText(hrPick(r,['content','title','message','note'])),
        read:!!hrPick(r,['read','is_read','done_at']),
        source:'neon', connId:c.id, connName:c.name || 'Neon'
      })).filter(x => x.content);
      else if (kind === 'reminders') mapped = rows.map(r => ({
        title:hrText(hrPick(r,['title','name','content','note'])),
        due:hrText([hrPick(r,['due_date','date']),hrPick(r,['due_time','time'])].filter(Boolean).join(' ')),
        assignee:hrText(hrPick(r,['assignee_name','recipient','staff_name'])),
        done:!!hrPick(r,['done_at','completed_at','done']),
        source:'neon', connId:c.id, connName:c.name || 'Neon'
      })).filter(x => x.title);
      else if (kind === 'errors') mapped = rows.map(r => ({
        code:hrText(hrPick(r,['code','id'])), name:hrText(hrPick(r,['name','title','content'])),
        group:hrText(hrPick(r,['group_name','group','dept_scope'])),
        fine:Number(hrPick(r,['fine_amount','amount'])) || 0,
        source:'neon', connId:c.id, connName:c.name || 'Neon'
      })).filter(x => x.name || x.code);
      else if (kind === 'leave') mapped = rows.map(r => {
        const from = hrDateOnly(hrPick(r,['from_date','start_date','date_from','from','ngay_bat_dau','leave_from']));
        const to = hrDateOnly(hrPick(r,['to_date','end_date','date_to','to','ngay_ket_thuc','leave_to'])) || from;
        const state = hrLeaveState(hrPick(r,['status','state','trang_thai']));
        return {
        id:hrText(hrPick(r,['id','leave_id','code'])),
        staffId:hrText(hrPick(r,['staff_id','employee_id','legacy_id'])),
        employeeCode:hrText(hrPick(r,['employee_code','ma_nv'])),
        name:hrText(hrPick(r,['staff_name','full_name','name','employee_name'])),
        dept:hrText(hrPick(r,['dept','bo_phan','department'])),
        from, to,
        days:hrNum(hrPick(r,['days','so_ngay','duration_days','leave_days'])) || hrDaysInclusive(from,to),
        reason:hrText(hrPick(r,['reason','ly_do','note','detail','title'])),
        state, status:state,
        st:state === 'CHỜ DUYỆT' ? 'Chờ duyệt' : state === 'ĐÃ DUYỆT' ? 'Đã duyệt' : state === 'ĐÃ GHI NHẬN' ? 'Đã ghi nhận' : state === 'TỪ CHỐI' ? 'Từ chối' : state,
        decidedBy:hrText(hrPick(r,['decided_by','approver','approved_by','by'])),
        by:hrText(hrPick(r,['decided_by','approver','approved_by','by'])),
        decidedAt:hrText(hrPick(r,['decided_at','approved_at'])),
        decisionReason:hrText(hrPick(r,['decision_reason','reject_reason','approve_reason'])),
        createdBy:hrText(hrPick(r,['created_by','created_by_name'])),
        createdAt:hrText(hrPick(r,['created_at','at_text'])),
        source:'neon', connId:c.id, connName:c.name || 'Neon'
        };
      }).filter(x => x.name || x.staffId || x.from);
      else if (kind === 'contracts') mapped = rows.map(r => {
        const endDate = hrDateOnly(hrPick(r,['end_date','contract_end','contract_end_date','het_han','expiry_date']));
        const contractType = hrText(hrPick(r,['contract_type','type','loai_hop_dong']));
        return {
        id:hrText(hrPick(r,['id','contract_id','code'])),
        staffId:hrText(hrPick(r,['staff_id','employee_id','legacy_id'])),
        employeeCode:hrText(hrPick(r,['employee_code','ma_nv'])),
        name:hrText(hrPick(r,['staff_name','full_name','name','employee_name'])),
        dept:hrText(hrPick(r,['dept','bo_phan','department'])),
        role:hrText(hrPick(r,['role','position','chuc_vu'])),
        contractType, type:contractType,
        startDate:hrDateOnly(hrPick(r,['start_date','effective_date','ngay_bat_dau','signed_date'])),
        endDate, contractEnd:endDate,
        baseSalary:hrNum(hrPick(r,['base_salary','salary_base','luong_co_ban'])),
        doc:hrText(hrPick(r,['doc_status','doc','document_status','ho_so'])),
        status:hrText(hrPick(r,['status','state','trang_thai'])),
        note:hrText(hrPick(r,['note','ghi_chu'])),
        source:'neon', connId:c.id, connName:c.name || 'Neon'
        };
      }).filter(x => x.name || x.staffId || x.id);
      else if (kind === 'payroll') mapped = rows.map(r => {
        const base = hrNum(hrPick(r,['base','base_salary','salary_base','luong_co_ban']));
        const kpi = hrNum(hrPick(r,['kpi','bonus','kpi_bonus','thuong_kpi']));
        const totalRaw = hrPick(r,['total','total_pay','net','net_pay','tong','tong_luong','thuc_linh']);
        const status = hrText(hrPick(r,['status','state','trang_thai']));
        return {
        id:hrText(hrPick(r,['id','payroll_id','code'])),
        period:hrText(hrPick(r,['period','pay_period','period_key','ky','month'])).slice(0,7),
        staffId:hrText(hrPick(r,['staff_id','employee_id','legacy_id'])),
        employeeCode:hrText(hrPick(r,['employee_code','ma_nv'])),
        name:hrText(hrPick(r,['staff_name','full_name','name','employee_name'])),
        dept:hrText(hrPick(r,['dept','bo_phan','department'])),
        role:hrText(hrPick(r,['role','position','chuc_vu'])),
        base, baseSalary:base,
        days:hrNum(hrPick(r,['days','work_days','ngay_cong'])),
        hours:hrNum(hrPick(r,['hours','work_hours','tong_gio'])),
        ot:hrNum(hrPick(r,['ot','ot_hours','gio_ot'])),
        leave:hrNum(hrPick(r,['leave','leave_days','ngay_nghi'])),
        missing:hrNum(hrPick(r,['missing','missing_count','thieu_cham'])),
        lunchH:hrNum(hrPick(r,['lunch_h','lunch_hours','gio_truc_trua'])),
        kpi, bonus:kpi,
        mgr:hrNum(hrPick(r,['mgr','manager_bonus','danh_gia_quan_li'])),
        allow:hrNum(hrPick(r,['allow','allowance','phu_cap'])),
        advance:hrNum(hrPick(r,['advance','tam_ung'])),
        bhxh:hrNum(hrPick(r,['bhxh','insurance','bao_hiem'])),
        fine:hrNum(hrPick(r,['fine','fine_amount','phat'])),
        total:totalRaw === '' ? null : hrNum(totalRaw),
        status, state:status,
        locked:/chốt|chot|locked|closed/i.test(status),
        editedBy:hrText(hrPick(r,['edited_by','updated_by','created_by_name'])),
        editedAt:hrText(hrPick(r,['edited_at','updated_at','created_at'])),
        source:'neon', connId:c.id, connName:c.name || 'Neon'
        };
      }).filter(x => x.name || x.staffId || x.id);
      else if (kind === 'schedule') mapped = rows.map(r => {
        const form = hrText(hrPick(r,['form','work_form','mode','hinh_thuc']));
        return {
        id:hrText(hrPick(r,['id','schedule_id','code'])),
        staffId:hrText(hrPick(r,['staff_id','employee_id','legacy_id'])),
        employeeCode:hrText(hrPick(r,['employee_code','ma_nv'])),
        name:hrText(hrPick(r,['staff_name','full_name','name','employee_name'])),
        dept:hrText(hrPick(r,['dept','bo_phan','department'])),
        date:hrDateOnly(hrPick(r,['work_date','date','shift_date','ngay'])),
        shift:hrText(hrPick(r,['shift','ca','shift_name'])),
        form, mode:form,
        workTime:hrText(hrPick(r,['work_time','work_hours','gio_lam','thoi_gian'])),
        status:hrText(hrPick(r,['status','state','trang_thai'])),
        note:hrText(hrPick(r,['note','ghi_chu'])),
        source:'neon', connId:c.id, connName:c.name || 'Neon'
        };
      }).filter(x => x.name || x.staffId || x.date);
      if (deltaBase105) {
        const sig105 = r => kind === 'people' ? (r.id || (r.name + '|' + r.dept))
          : kind === 'attendance' ? ((r.staffId || r.name) + '|' + r.date + '|' + r.checkIn)
          : kind === 'leave' ? (r.id || ((r.staffId || r.name) + '|' + r.from + '|' + r.to))
          : kind === 'contracts' ? (r.id || ((r.staffId || r.name) + '|' + r.startDate + '|' + r.endDate))
          : kind === 'payroll' ? (r.id || (r.period + '|' + (r.staffId || r.name) + '|' + r.dept))
          : kind === 'schedule' ? (r.id || ((r.staffId || r.name) + '|' + r.date + '|' + r.shift))
          : JSON.stringify(r);
        mapped = neonMergeDelta105(deltaBase105.cached, mapped, sig105, limit);
      }
      neonTableCacheSet(fpKey, fp, mapped);
      }
      const key = 'hr.' + kind;
      if (!out[key]) out[key] = { rows:[], errors:[] };
      out[key].rows.push(...mapped);
      
    } catch (err) {
      errors.push({ table:String(sc.id), kind, connId:c.id, connName:c.name || 'Neon', error:String(err && err.message || err).slice(0,240) });
    }
  }
  for (const [key, v] of Object.entries(out)) {
    const seen = new Set();
    v.rows = v.rows.filter(r => {
      const sig = key === 'hr.people' ? (r.id || (r.name+'|'+r.dept))
        : key === 'hr.attendance' ? ((r.staffId||r.name)+'|'+r.date+'|'+r.checkIn)
        : key === 'hr.leave' ? (r.id || ((r.staffId||r.name)+'|'+r.from+'|'+r.to))
        : key === 'hr.contracts' ? (r.id || ((r.staffId||r.name)+'|'+r.startDate+'|'+r.endDate))
        : key === 'hr.payroll' ? (r.id || (r.period+'|'+(r.staffId||r.name)+'|'+r.dept))
        : key === 'hr.schedule' ? (r.id || ((r.staffId||r.name)+'|'+r.date+'|'+r.shift))
        : JSON.stringify(r);
      if (seen.has(sig)) return false; seen.add(sig); return true;
    });
    v.errors = errors.filter(e => 'hr.'+e.kind === key);
    hrDatasetSummary(key, v);
  }
  /* v21: lỗi từng loại luôn gắn đúng dataset, không nuốt mất
     khi loại khác thành công (HCNS trắng không rõ nguyên nhân). */
  for (const e of errors) {
    const key = 'hr.' + e.kind;
    if (!out[key]) out[key] = { rows:[], errors:[] };
    if (!out[key].errors.some(x => x.table === e.table && x.error === e.error))
      out[key].errors.push(e);
    hrDatasetSummary(key, out[key]);
  }
  if (kinds && kinds.includes('notifications'))
    out['hr.notifications'] = { rows:[], totalRows:0, stub85:true };
  if (kinds && kinds.length) {
    for (const kind of kinds) {
      const key = 'hr.' + kind;
      if (!out[key]) out[key] = hrDatasetSummary(key, { rows:[],
        errors:[{ table:'', kind, connId:c.id, connName:c.name || 'Neon',
          error:'Chưa nhận diện được bảng dữ liệu cho mục này trong cổng đã kết nối.' }] });
    }
  }
  return out;
}
/* Nhiều cổng Neon cùng lúc (v1.191226.14): phân loại cổng theo
   tên cổng/bộ phận Sale/Kho/Ship/Nhân viên, dữ liệu đổ đúng màn
   bộ phận, gắn connId+connName để không trùng/lẫn cổng. */
function neonDeptOf(c) {
  const raw = `${c.name || ''} ${c.dept || ''} ${c.purpose || ''}`.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .replace(/[-_/]+/g, ' ');
  if (/nhan\s*su|nhan\s*vien|hcns|\bhr\b/.test(raw)) return 'nhanvien';
  if (/\bkho\b|warehouse/.test(raw)) return 'kho';
  if (/ship|van\s*don|giaohang|giao\s*hang/.test(raw)) return 'ship';
  if (/\bsale\b|ban\s*hang/.test(raw)) return 'sale';
  return '';
}
const NEON_DEPT_TABLE_RE = {
  sale: /sale|lead|report|kpi|customer|khach|order|don_hang|weigh|can_hang/i,
  kho: /kho|stock|inventory|ton|nhap|xuat|weigh|can|che_bien|product|san_pham|slip|phieu/i,
  ship: /ship|delivery|giao|cod|claim|hold|partner|fee|bill|order|don/i,
  nhanvien: /staff|employee|attendance|cham_cong|schedule|shift|leave|nghi_phep|contract|hop_dong|payroll|salary|luong|notification|reminder|error/i
};
function isSystemTable(t) {
  return t.schema === 'neon' || /^neon_/i.test(t.table) || t.table === 'migration_id';
}
/* Đếm dòng tất cả bảng: 1 truy vấn cho mỗi database (UNION ALL)
   thay vì 1 lượt gọi cho mỗi bảng — 4 cổng x ~28 bảng trước đây
   là hơn 100 lượt gọi mỗi lần lấy dữ liệu. Lỗi cả lô thì đếm
   riêng từng bảng để nêu đích danh bảng lỗi. */
async function neonTableCounts(c, selected) {
  const byDb = new Map();
  for (const sc of selected) {
    const t = parseTableId(sc.id);
    if (!byDb.has(t.db)) byDb.set(t.db, []);
    byDb.get(t.db).push({ sc, t });
  }
  const out = [];
  for (const [db, items] of byDb) {
    try {
      const sql = items.map(({ sc, t }) =>
        `SELECT '${String(sc.id).replace(/'/g, "''")}' AS id, count(*)::bigint AS n FROM ${quoteIdent(t.schema)}.${quoteIdent(t.table)}`
      ).join(' UNION ALL ');
      const rows = await neonQuery(c, sql, [], db || undefined);
      const byId = new Map(rows.map(r => [String(r.id), Number(r.n) || 0]));
      for (const { sc, t } of items) out.push({ id:String(sc.id), name:sc.name, db:t.db || '',
        schema:t.schema, ok:true, rows:byId.get(String(sc.id)) || 0,
        connId:c.id, connName:c.name || 'Neon' });
    } catch {
      for (const { sc, t } of items) {
        try {
          const rows = await neonQuery(c,
            `SELECT count(*)::bigint AS n FROM ${quoteIdent(t.schema)}.${quoteIdent(t.table)}`,
            [], db || undefined);
          out.push({ id:String(sc.id), name:sc.name, db:t.db || '', schema:t.schema,
            ok:true, rows:Number(rows[0] && rows[0].n) || 0, connId:c.id, connName:c.name || 'Neon' });
        } catch (err) {
          out.push({ id:String(sc.id), name:sc.name, db:t.db || '', schema:t.schema,
            ok:false, error:String(err && err.message || err).slice(0,200),
            connId:c.id, connName:c.name || 'Neon' });
        }
      }
    }
  }
  return out;
}
/* v84: db.* chỉ kéo đúng bảng màn hình thật sự đọc (dbTable ở
   client 0394). Trước đây mỗi lượt kéo 12 bảng x 300 dòng/Neon,
   gồm bảng không màn nào dùng, là nguồn truyền chính. */
const NEON_DEPT_PRIORITY = {
  sale:['sale_reports','sale_programs','sale_promos'],
  kho:['kho_slips','kho_slip_lines','pos_stock_snapshot','kho_proposals','weigh_requests','weigh_lines'],
  ship:['ship_claims','orders','pos_received_orders'],
  nhanvien:['staff']
};
const NEON_SENSITIVE_COL = /(^|_)(pin|password|passwd|secret|token|hash|api[_-]?key|credential|session|photo|image|avatar|data_url|raw|payload|cells)($|_)/i;
function neonSafeRow(row, table) {
  const out = { _table: table };
  for (const [k,v] of Object.entries(row || {})) {
    if (NEON_SENSITIVE_COL.test(k)) continue;
    if (v == null || ['string','number','boolean'].includes(typeof v)) {
      out[k] = typeof v === 'string' && v.length > 500 ? v.slice(0,500) : v;
    } else if (v instanceof Date) out[k] = v.toISOString();
    else if (typeof v === 'object') {
      try { const t = JSON.stringify(v); if (t.length <= 2000) out[k] = v; } catch {}
    }
  }
  return out;
}
const neonSchemaColsCache=new Map();
async function neonDeptRows(c, items, dept) {
  const priority = NEON_DEPT_PRIORITY[dept] || [];
  const ranked = items.slice()
    .filter(a => priority.includes(parseTableId(a.id).table))
    .sort((a,b) => priority.indexOf(parseTableId(a.id).table)
      - priority.indexOf(parseTableId(b.id).table));
  const rowsByTable = {}, rows = [], errors = [];
  /* v105: cột + vân tay gộp một truy vấn cho mọi bảng bộ phận. */
  const prep105 = new Map();
  for (const sc of ranked) {
    const t = parseTableId(sc.id);
    if (/^(sessions|account_devices|settings|vitot_vn_connection_store)$/i.test(t.table)) continue;
    try {
      const colsKey = c.id + '|' + (t.db || '') + '|' + t.schema + '.' + t.table;
      const colsHit = neonSchemaColsCache.get(colsKey);
      let cols;
      if (colsHit && Date.now() - colsHit.at <= 86400000) cols = colsHit.cols;
      else {
        cols = await neonQuery(c,
          'SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=$2 ORDER BY ordinal_position',
          [t.schema, t.table], t.db || undefined);
        neonSchemaColsCache.set(colsKey, { at:Date.now(), cols });
      }
      const safeCols = cols.map(r => String(r.column_name || ''))
        .filter(x => x && !NEON_SENSITIVE_COL.test(x)).slice(0, 40);
      const fpKey = c.id + '|db:' + dept + '|' + (t.db || '') + '.'
        + t.schema + '.' + t.table + '|' + safeCols.join(',');
      prep105.set(sc, { cols, safeCols, fpKey,
        allCols:cols.map(r => String(r.column_name || '')) });
    } catch { /* vòng chính báo lỗi đúng bảng */ }
  }
  const fpMap105 = await neonTableFingerprints105(c,
    ranked.filter(sc => prep105.has(sc)).map(sc => ({
      t:parseTableId(sc.id), allCols:prep105.get(sc).allCols,
      fpKey:prep105.get(sc).fpKey })));
  await Promise.all(ranked.map(async sc => {
    const t = parseTableId(sc.id);
    if (/^(sessions|account_devices|settings|vitot_vn_connection_store)$/i.test(t.table)) return;
    try {
      /* v2.201226.13: cot bang dem theo cong+bang trong han dem du
         lieu; truoc day moi luot lam moi deu hoi information_schema
         tung bang (12 truy van Neon thua moi Neon). */
      const colsKey = c.id + '|' + (t.db || '') + '|' + t.schema + '.' + t.table;
      const colsHit = neonSchemaColsCache.get(colsKey);
      let cols = (prep105.get(sc) || {}).cols;
      if (!cols && colsHit && Date.now() - colsHit.at <= 86400000) cols = colsHit.cols;
      else if (!cols) { /* v106: có cột đệm prep105 thì dùng luôn, không hỏi information_schema lại mỗi lượt */
        cols = await neonQuery(c,
          'SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND table_name=$2 ORDER BY ordinal_position',
          [t.schema, t.table], t.db || undefined);
        neonSchemaColsCache.set(colsKey, { at:Date.now(), cols });
      }
      const safeCols = cols.map(r => String(r.column_name || ''))
        .filter(x => x && !NEON_SENSITIVE_COL.test(x)).slice(0, 40);
      if (!safeCols.length) return;
      const orderCol = safeCols.includes('id') ? 'id' : safeCols.includes('seq') ? 'seq' : '';
      const sql = `SELECT ${safeCols.map(quoteIdent).join(', ')} FROM ${quoteIdent(t.schema)}.${quoteIdent(t.table)}`
        + (orderCol ? ` ORDER BY ${quoteIdent(orderCol)} DESC` : '') + ' LIMIT 300';
      const fpKey = c.id + '|db:' + dept + '|' + (t.db || '') + '.'
        + t.schema + '.' + t.table + '|' + safeCols.join(',');
      const fp = fpMap105.get(fpKey)
        || await neonTableFingerprint(c, t, cols.map(r => String(r.column_name || '')));
      const fpHit = neonTableCacheGet(fpKey, fp);
      let clean;
      if (fpHit) clean = structuredClone(fpHit.rows);
      else {
        /* v105 delta xmin: chỉ kéo dòng đổi, gộp vào cửa sổ 300. */
        const deltaPlan105 = neonDeltaPlan105(neonTableRowsCache.get(fpKey), fp);
        let delta105 = null;
        if (deltaPlan105) {
          try {
            const dSql = `SELECT ${safeCols.map(quoteIdent).join(', ')} FROM ${quoteIdent(t.schema)}.${quoteIdent(t.table)}`
              + ` WHERE xmin::text::bigint > ${deltaPlan105.prevXv}`
              + (orderCol ? ` ORDER BY ${quoteIdent(orderCol)} DESC` : '') + ' LIMIT 301';
            const dGot = await neonQuery(c, dSql, [], t.db || undefined);
            if (dGot.length && dGot.length <= 300) delta105 = dGot;
          } catch { delta105 = null; }
        }
        const deltaClean105 = delta105
          ? delta105.map(r => neonSafeRow(r, t.table)) : null;
        if (deltaClean105 && neonDeltaUsable105(
            neonTableRowsCache.get(fpKey).rows, deltaClean105,
            neonRowKey105, deltaPlan105)) {
          clean = neonMergeDelta105(
            structuredClone(neonTableRowsCache.get(fpKey).rows),
            deltaClean105, neonRowKey105, 300, orderCol || '');
        } else {
          const got = await neonQuery(c, sql, [], t.db || undefined);
          clean = got.map(r => neonSafeRow(r, t.table));
        }
        neonTableCacheSet(fpKey, fp, clean);
      }
      rowsByTable[t.table] = clean;
      rows.push(...clean);
    } catch (err) {
      errors.push({ table:t.table, connId:c.id, connName:c.name || 'Neon',
        error:String(err && err.message || err).slice(0,200) });
    }
  }));
  return { rows, rowsByTable, errors };
}
async function neonDeptDataset(c, selected, dept, preCounts) {
  const re = NEON_DEPT_TABLE_RE[dept];
  const gateDept = neonDeptOf(c);
  const items = selected.filter(sc => {
    const t = parseTableId(sc.id);
    if (isSystemTable(t)) return false;
    return gateDept === dept || (!gateDept && re.test(t.table));
  });
  /* v2.201226.13: chi dem count(*) khi man xin db.tables (preCounts
     dung chung). Man Sale/Kho/Ship truoc day van dem moi bang moi
     luot lam moi chi de lay totalRows hien thi. */
  const tables = preCounts
    ? preCounts.filter(x => items.some(sc => String(sc.id) === String(x.id)))
    : null;
  const data = await neonDeptRows(c, items, dept);
  return { connId:c.id, connName:c.name || 'Neon', dept,
    tableCount:tables ? tables.filter(x => x.ok).length
      : Object.keys(data.rowsByTable).length,
    errorCount:(tables ? tables.filter(x => !x.ok).length : 0) + data.errors.length,
    totalRows:tables ? tables.filter(x => x.ok).reduce((a,x) => a + x.rows, 0)
      : data.rows.length,
    rows:data.rows, rowsByTable:data.rowsByTable, errors:data.errors };
}
const DATA_PROVIDERS = {
  'pancake-pos': { keys:['pos.today','pos.byStatus','pos.byHour','pos.byShop','pos.shopee'],
    async provide(c, selected, wantedKeys) {
      const win = bangkokDayWindow();
      const onlyShopee = wantedKeys && wantedKeys.length && !wantedKeys.includes('pos.today');
      const scope = onlyShopee
        ? selected.filter(s => /shopee/i.test(String(s.name || '')) || String(s.id) === '430292047')
        : selected;
      const shops = [];
      for (const s of scope) {
        try { shops.push(await posShopToday(c, s, win)); }
        catch (err) { shops.push({ id:String(s.id), name:s.name, ok:false,
          error:String(err && err.message || err).slice(0,240), orders:0, revenue:0, byStatus:{}, byHour:[] }); }
      }
      const okShops = shops.filter(x=>x.ok);
      const byStatus = {}, byHour = Array.from({length:24},(_,h)=>({hour:h,orders:0,revenue:0}));
      for (const s of okShops) {
        for (const [k,v] of Object.entries(s.byStatus)) byStatus[k]=(byStatus[k]||0)+v;
        s.byHour.forEach((x,h)=>{ byHour[h].orders+=x.orders; byHour[h].revenue+=x.revenue; });
      }
      const shopeeShops = shops.filter(x => /shopee/i.test(String(x.name || '')) || String(x.id) === '430292047');
      const shopeeOk = shopeeShops.filter(x => x.ok);
      const shopeeByStatus = {};
      for (const x of shopeeOk) for (const [k,v] of Object.entries(x.byStatus || {})) shopeeByStatus[k]=(shopeeByStatus[k]||0)+v;
      return { 'pos.shopee': {
        dateKey:win.dateKey, moneyField:'total_price (Doanh thu POS; thiếu thì cod + prepaid)',
        revenue:shopeeOk.reduce((a,x)=>a+x.revenue,0), orders:shopeeOk.reduce((a,x)=>a+x.orders,0),
        cod:shopeeOk.reduce((a,x)=>a+(x.cod||0),0), prepaid:shopeeOk.reduce((a,x)=>a+(x.prepaid||0),0),
        productsTotal:shopeeOk.reduce((a,x)=>a+(Number(x.productsTotal)||0),0),
        productsSample:shopeeOk.flatMap(x=>x.productsSample||[]).slice(0,12),
        byStatus:shopeeByStatus, statusLabels:POS_STATUS_LABELS,
        shops:shopeeShops.map(({byHour:_h,...rest})=>rest)
      }, 'pos.today': {
        dateKey:win.dateKey, moneyField:'total_price (Doanh thu POS; thiếu thì cod + prepaid)',
        revenue:okShops.reduce((a,x)=>a+x.revenue,0),
        orders:okShops.reduce((a,x)=>a+x.orders,0),
        cod:okShops.reduce((a,x)=>a+x.cod,0), prepaid:okShops.reduce((a,x)=>a+x.prepaid,0),
        byStatus, statusLabels:POS_STATUS_LABELS, byHour,
        byShop:shops.map(({byHour:_h,...rest})=>rest),
        calls:shops.reduce((a,x)=>a+(x.calls||0),0),
        truncated:shops.some(x=>x.truncated)
      }};
    } },
  neon: { keys:['db.tables','db.sale','db.kho','db.ship','db.nhanvien',...HR_DATA_KEYS],
    async provide(c, selected, wantedKeys, userDept) {
      /* Chỉ kéo khóa màn đang mở cần (trước đây mọi màn đều đếm
         tất cả bảng + kéo cả HR). HR chỉ từ cổng Nhân viên hoặc
         cổng chưa rõ bộ phận, tránh lẫn thông báo Sale/Kho/Ship
         vào màn nhân sự. */
      const want = k => !!wantedKeys && wantedKeys.includes(k);
      const out = {};
      const dept = neonDeptOf(c);
      const jobs = [];
      const deptWanted = ['sale','kho','ship','nhanvien']
        .filter(d => want('db.' + d) && (dept === d || !dept));
      if (want('db.tables') || deptWanted.length) {
        jobs.push((async () => {
          /* Đếm một lần, dùng chung cho db.tables + khóa bộ phận. */
          const allCounts = want('db.tables') ? await neonTableCounts(c, selected) : null;
          if (allCounts) out['db.tables'] = { connId:c.id,
            connName:c.name || 'Neon', allTables:true,
            tableCount:allCounts.filter(x=>x.ok).length,
            errorCount:allCounts.filter(x=>!x.ok).length,
            totalRows:allCounts.filter(x=>x.ok).reduce((a,x)=>a+x.rows,0) };
          for (const d of deptWanted) {
            out['db.' + d] = await neonDeptDataset(c, selected, d, allCounts);
          }
        })());
      }
      /* v21: khóa chung (chấm công/lịch/thông báo/nhắc việc/lỗi)
         lấy từ mọi cổng Neon của bộ phận; khóa nhạy cảm
         (nhân sự/nghỉ phép/hợp đồng/lương) chỉ cổng Nhân Viên
         hoặc cổng chưa rõ bộ phận. Trước đây Sale/Kho/Ship xin
         hr.notifications mà cổng của chính bộ phận bị bỏ qua,
         server ACL lại cắt hr.* -> màn trắng oan toàn hệ thống. */
      const HR_COMMON = ['hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'];
      const HR_SENS = ['hr.people','hr.leave','hr.contracts','hr.payroll'];
      const wantsSensitive = (wantedKeys || []).some(k => HR_SENS.includes(k));
      /* Màn HCNS xin khóa nhạy cảm: chỉ cổng Nhân Viên/chưa rõ cấp
         cả common, tránh Sale/Kho/Ship đổ thông báo/chấm công lẫn
         vào màn nhân sự và tốn lượt gọi. Màn bộ phận thường xin
         common: cổng của chính bộ phận cấp được. */
      /* v84: khóa chung chỉ lấy từ Neon Nhân viên (nguồn chuẩn
         chấm công/lịch/thông báo) và Neon của chính bộ phận người
         xem (vd lỗi Sale), không hỏi cả 4 Neon mỗi lượt tải. */
      const ownNeonDept = { sale:'sale', kho:'kho', ship:'ship',
        vandon:'ship', thungan:'ship', hcns:'nhanvien',
        ketoan:'kho', 'ketoan-th':'kho' }[userDept] || '';
      const hrWanted = (wantedKeys && wantedKeys.length ? wantedKeys : HR_DATA_KEYS)
        .filter(k => (!dept || dept === 'nhanvien' || dept === ownNeonDept)
          && ((!dept || dept === 'nhanvien')
            || (!wantsSensitive && HR_COMMON.includes(k))));
      if (hrWanted.some(want)) {
        jobs.push(neonHrDatasets(c, selected, hrWanted).then(hr => Object.assign(out, hr)));
      }
      await Promise.all(jobs);
      return out;
    } },
  postgres: null, // gán = neon bên dưới
  'google-sheets': { keys:['sheets.tabs'], async provide(c, selected) {
      const tabs = [];
      for (const s of selected) {
        let rows = null;
        if (c.secret) {
          try {
            const id = googleIdFrom(c.address,'sheet');
            const range = encodeURIComponent(`'${String(s.id).replace(/'/g,"''")}'!A1:A10000`);
            const url = `${process.env.VITOT_SHEETS_API_URL || 'https://sheets.googleapis.com'}/v4/spreadsheets/${encodeURIComponent(id)}/values/${range}?key=${encodeURIComponent(c.secret)}`;
            const { res, text } = await fetchLimited(url,{method:'GET'},15000);
            const payload = parseMaybeJson(text);
            if (res.status>=200 && res.status<300 && payload && Array.isArray(payload.values)) rows = payload.values.length;
          } catch {}
        }
        tabs.push({ id:String(s.id), name:s.name, ok:true, rows });
      }
      return { 'sheets.tabs': { tabs } };
    } },
  'google-drive': { keys:['drive.files'], async provide(c, selected) {
      return { 'drive.files': { files:selected.map(s=>({id:String(s.id),name:s.name})) } };
    } },
  'pancake-inbox': { keys:['inbox.pages'], async provide(c, selected) {
      return { 'inbox.pages': { pages:selected.map(s=>({id:String(s.id),name:s.name})) } };
    } },
  shopee: { keys:['shopee.shop'], async provide(c, selected) {
      return { 'shopee.shop': { shops:selected.map(s=>({id:String(s.id),name:s.name})) } };
    } },
  khac: { keys:['generic.scopes'], async provide(c, selected) {
      return { 'generic.scopes': { scopes:selected.map(s=>({id:String(s.id),name:s.name})) } };
    } },
  api: { keys:['generic.scopes'], async provide(c, selected) {
      return { 'generic.scopes': { scopes:selected.map(s=>({id:String(s.id),name:s.name})) } };
    } },
  webhook: { keys:['generic.scopes'], async provide(c, selected) {
      return { 'generic.scopes': { scopes:selected.map(s=>({id:String(s.id),name:s.name})) } };
    } }
};
DATA_PROVIDERS.postgres = DATA_PROVIDERS.neon;
function selectedScopesOf(c) {
  if (isNeonConn(c)) {
    return (c.availableScopes || []).filter(x => (x.permission || 'ok') === 'ok')
      .map(x => ({ id: String(x.id), name: x.name || String(x.id) }));
  }
  const snap = selectedScopeSnapshot(c);
  const avail = new Map((c.availableScopes||[]).map(x=>[String(x.id),x]));
  return (c.selectedScopeIds||[]).map(String)
    .filter(id => { const a = avail.get(id); return !a || (a.permission||'ok')==='ok'; })
    .map(id => ({ id, name:(avail.get(id)&&avail.get(id).name) || snap.get(id) || id }));
}
const collectInflight = new Map();
const dataRefreshInflight = new Map();
/* v2.201226.43 stale-while-revalidate: có đệm là trả ngay để màn
   hình luôn có dữ liệu, lượt kéo mới chạy nền một lần dùng chung.
   Chỉ lượt đầu chưa từng có đệm mới phải chờ nguồn. */
const dataRefreshLastAt = new Map();
const dataForceGate105 = new Map(); /* v105 cổng force theo Neon */
const dataRefreshPending106 = new Map(); /* v106 gộp khóa chờ cổng */
function scheduleDataRefresh(c, wantedKeys, userDept) {
  /* v2.221226.40: làm tươi nền chỉ trong khung vận hành 08:00–21:00.
     Timer hẹn trước 21:00 mà cháy sau 21:00 cũng dừng tại đây;
     người dùng chủ động tải/force ngoài khung vẫn đi đường trực tiếp. */
  if (!vitotInOperatingWindow()) return;
  /* v105: cổng làm tươi theo Neon, không theo cụm khóa — trước đây
     mỗi cụm khóa màn hình tự làm tươi 180s/lượt, cộng dồn thành
     kéo lặp cùng bảng. Dataset tổng hợp chậm tối đa một nhịp cổng;
     endpoint vận hành realtime không đi đường này. */
  const k = c.id;
  const pend106 = dataRefreshPending106.get(k)
    || { keys:new Set(), userDept };
  (wantedKeys || []).forEach(x => pend106.keys.add(x));
  pend106.userDept = userDept;
  dataRefreshPending106.set(k, pend106);
  if (dataRefreshInflight.has(k)) return;
  /* v39: gộp làm tươi nền tối thiểu 90s/cổng+cụm khóa. */
  const wait39 = 180000 - (Date.now() - (dataRefreshLastAt.get(k) || 0)); /* v39 gộp 180s */
  if (wait39 > 0) {
    if (!dataRefreshInflight.has(k + '|timer')) {
      const timer = setTimeout(() => {
        dataRefreshInflight.delete(k + '|timer');
        const pend = dataRefreshPending106.get(k);
        scheduleDataRefresh(c, pend ? [...pend.keys] : wantedKeys,
          pend ? pend.userDept : userDept);
      }, wait39);
      if (timer.unref) timer.unref();
      dataRefreshInflight.set(k + '|timer', timer);
    }
    return;
  }
  dataRefreshLastAt.set(k, Date.now());
  const keys106 = [...(dataRefreshPending106.get(k) || {keys:new Set(wantedKeys)}).keys];
  dataRefreshPending106.delete(k);
  const p = Promise.resolve()
    .then(() => collectOneConnectionInner(c, keys106, true, userDept))
    .catch(() => null)
    .finally(() => { if (dataRefreshInflight.get(k) === p) dataRefreshInflight.delete(k); });
  dataRefreshInflight.set(k, p);
}
/* v84: một đệm chuẩn cho mỗi Neon theo bộ phận. v2.221226.40: bỏ
   tự mở rộng khóa chung HR/nhân sự khi request không xin khóa đó —
   trước đây màn chỉ xin db.sale cũng kéo thêm 5 khóa HR common từ
   Neon Sale, màn Nhân viên xin 1 khóa cũng kéo cả 9 khóa HR.
   Nay chỉ giữ đúng khóa đã xin mà cổng bộ phận này cấp được;
   vân tay từng bảng (neonTableFingerprint) lo phần không kéo lại
   rows khi dữ liệu không đổi. */
function canonicalNeonKeys(c, wantedKeys) {
  if (!isNeonConn(c)) return wantedKeys;
  const dept = neonDeptOf(c);
  /* v44 June chốt bộ phận nào Neon đó: hr.* (lịch/chấm công/
     thông báo/HCNS) CHỈ Neon Nhân viên cấp; Sale/Kho/Ship
     không còn cấp khóa HR chung -> không quét/chạm chéo. */
  const allow = {
    sale:['db.sale'],
    kho:['db.kho'],
    ship:['db.ship'],
    nhanvien:['db.nhanvien', ...HR_DATA_KEYS]
  }[dept];
  if (!allow) return wantedKeys;
  return wantedKeys.filter(k => allow.includes(k));
}
function collectOneConnection(c, wantedKeys, force, userDept) {
  /* v2.201226.13: nhieu nguoi/mo man dong thoi cung cum khoa chi
     keo Neon/POS mot luot dung chung, khong keo trung tung nguoi. */
  const k = c.id + '|' + canonicalNeonKeys(c, wantedKeys).slice().sort().join(',')
    + '|' + (c.updatedAt || '') + '|' + bangkokParts().dateKey; /* v106 khóa chuẩn hóa */
  const flying = collectInflight.get(k);
  if (flying) return flying;
  const p = collectOneConnectionInner(c, wantedKeys, force, userDept)
    .finally(() => { if (collectInflight.get(k) === p) collectInflight.delete(k); });
  collectInflight.set(k, p);
  return p;
}
async function collectOneConnectionInner(c, wantedKeys, force, userDept) {
  const provider = DATA_PROVIDERS[c.type];
  const canonWanted = canonicalNeonKeys(c, wantedKeys);
  const keys = provider.keys.filter(k => canonWanted.includes(k)
    || (k==='pos.today' && wantedKeys.some(w=>w.startsWith('pos.'))));
  if (!keys.length) return null;
  if (isNeonConn(c)) {
    const dept = neonDeptOf(c);
    if (dept && !keys.some(k => k === 'db.tables' || k === 'db.' + dept
        || k.startsWith('hr.'))) return null;
  }
  const stats = { apiCalls:0, responseBytes:0, requestBytes:0, cacheHits:0 };
  const t0 = Date.now();
  const base = { connId:c.id, type:c.type, name:c.name || CONN_TYPES[c.type] || c.type,
    dept:isNeonConn(c) ? neonDeptOf(c) : '', keys };
  const feature = keys.some(k=>k.startsWith('db.kho')) ? 'Kho'
    : keys.some(k=>k.startsWith('db.sale')) ? 'Sale'
    : keys.some(k=>k.startsWith('db.ship')) ? 'Ship / Vận đơn'
    : keys.some(k=>k.startsWith('hr.')) ? 'Nhân sự / Lịch'
    : 'Tải dữ liệu màn';
  return neonFeatureCtx.run(feature, () => dataMetrics.run(stats, async () => {
    let selected = selectedScopesOf(c);
    const cacheKeyOf = sel => c.id + '|' + keys.slice().sort().join(',')
      + '|' + sel.map(x=>x.id).join(',') + '|' + bangkokParts().dateKey;
    let hit = dataCache.get(cacheKeyOf(selected));
    const resultFromHit = (cached, stale) => {
      const gotKeys = Object.keys(hit.value || {});
      const datasetCounts = {};
      for (const [k,v] of Object.entries(hit.value || {}))
        datasetCounts[k] = Array.isArray(v && v.rows) ? v.rows.length
          : Number(v && v.totalRows) || 0;
      return { source:{ ...base, datasetCounts,
        scopes:isNeonConn(c) ? [`tất cả ${selected.length} bảng`] : selected.map(x=>x.name),
        ok:gotKeys.length > 0, stale:!!stale,
        error:gotKeys.length ? undefined : 'Cổng chưa cấp dữ liệu cho khóa màn này.',
        at:new Date(hit.at).toISOString(), cached,
        ms:Date.now()-t0, apiCalls:stats.apiCalls, responseBytes:stats.responseBytes, requestBytes:stats.requestBytes||0, cacheHits:stats.cacheHits||0 },
        value:hit.value };
    };
    if (hit && hit.value && !force) {
      const stale = Date.now() - hit.at > DATA_CACHE_MS;
      if (stale) scheduleDataRefresh(c, wantedKeys, userDept);
      return resultFromHit(true, stale);
    }
    /* v105: force tay cũng gộp theo Neon 60 giây — nhiều người kéo
       làm mới cùng lúc chỉ một lượt chạm Neon, còn lại nhận đệm. */
    if (force && hit && hit.value
        && Date.now() - (dataForceGate105.get(c.id) || 0) < 60000)
      return resultFromHit(true, Date.now() - hit.at > DATA_CACHE_MS);
    if (force) dataForceGate105.set(c.id, Date.now());
    const scanAge = c.scopeScan && c.scopeScan.at ? Date.now() - Date.parse(c.scopeScan.at) : Infinity;
    if (isNeonConn(c) && (!selected.length || scanAge > 6 * 3600000)) { /* v105 quét bảng 6 giờ/lượt, Admin mở Kết nối vẫn quét ngay */
      /* Quét lại khi làm mới/đệm hết hạn: bảng thêm sau tự nhận,
         nhưng mở màn trong hạn đệm không quét lại (điểm nghẽn cũ:
         quét + đếm mọi bảng ở mọi lượt mở màn). */
      const beforeIds = (c.availableScopes || []).map(x => String(x.id)).join(',');
      const scan = await scanAndApply(c, 'Hệ thống quét bảng Neon');
      if (!scan.ok) {
        /* v49: quét lỗi thoáng qua không vứt cache tốt đang có. */
        const stale = dataCache.get(cacheKeyOf(selected));
        if (stale && stale.value) {
          const dc = {};
          for (const [k,v] of Object.entries(stale.value))
            dc[k] = Array.isArray(v && v.rows) ? v.rows.length : Number(v && v.totalRows) || 0;
          return { source:{ ...base, datasetCounts:dc, scopes:['tất cả bảng'], ok:true,
            stale:true, error:'Quét Neon lỗi, đang hiện dữ liệu đệm gần nhất.',
            at:new Date(stale.at).toISOString(), cached:true,
            ms:Date.now()-t0, apiCalls:stats.apiCalls, responseBytes:stats.responseBytes, requestBytes:stats.requestBytes||0, cacheHits:stats.cacheHits||0 },
            value:stale.value };
        }
        return { source:{ ...base, scopes:['tất cả bảng'], ok:false,
          error:String(scan.message || 'Chưa quét được bảng Neon.').slice(0,240),
          ms:Date.now()-t0, apiCalls:stats.apiCalls, responseBytes:stats.responseBytes, requestBytes:stats.requestBytes||0, cacheHits:stats.cacheHits||0, cached:false },
          value:null };
      }
      const afterIds = (c.availableScopes || []).map(x => String(x.id)).join(',');
      if (beforeIds !== afterIds && !c.envSource) { c.updatedAt = new Date().toISOString(); connSave(); }
      selected = selectedScopesOf(c);
      hit = dataCache.get(cacheKeyOf(selected));
    }
    if (!selected.length && !isNeonConn(c)) return null;
    const cacheKey = cacheKeyOf(selected);
    let cached = false;
    if (!force && hit && Date.now() - hit.at <= DATA_CACHE_MS) cached = true;
    else {
      const prevHit = hit && hit.value ? hit : null;
      try {
        const value = await provider.provide(c, selected, keys, userDept);
        hit = { at:Date.now(), value };
        /* v21: không đệm kết quả rỗng/toàn lỗi 15 phút (cache độc:
           nối lại nguồn xong màn vẫn trắng). Chỉ đệm khi có ít
           nhất một dataset có dữ liệu hoặc đếm được. */
        const vals = Object.values(value || {});
        /* v49: Neon mà khóa chính rỗng (hr.people/db.*) thì không
           đệm 15 phút dù bảng khác có dữ liệu. */
        const neonUseful = !isNeonConn(c) || keys.every(k => {
          const v = (value || {})[k];
          return v && ((Array.isArray(v.rows) && v.rows.length)
            || Number(v.totalRows) > 0);
        });
        const useful = neonUseful && vals.some(v => v && (
          (Array.isArray(v.rows) && v.rows.length)
          || (Array.isArray(v.tabs) && v.tabs.length)
          || (Array.isArray(v.files) && v.files.length)
          || (Array.isArray(v.pages) && v.pages.length)
          || (Array.isArray(v.shops) && v.shops.length)
          || (Array.isArray(v.scopes) && v.scopes.length)
          || Number(v.orders) > 0 || Number(v.tableCount) > 0
          || Number(v.totalRows) > 0));
        if (useful) dataCache.set(cacheKey, hit);
        else if (prevHit) hit = prevHit; /* nguồn trả rỗng thoáng qua không xóa dữ liệu đang hiện */
        else dataCache.delete(cacheKey);
      } catch (err) {
        if (prevHit) { hit = prevHit; return resultFromHit(true, true); }
        return { source:{ ...base, scopes:selected.map(x=>x.name), ok:false,
          error:String(err && err.message || err).slice(0,240),
          ms:Date.now()-t0, apiCalls:stats.apiCalls, responseBytes:stats.responseBytes, requestBytes:stats.requestBytes||0, cacheHits:stats.cacheHits||0, cached:false },
          value:null };
      }
    }
    return resultFromHit(cached, false);
  }));
}
const envNeonConnCache = new Map();
async function collectDatasets(data, wantedKeys, force, userDept) {
  const t0 = Date.now();
  /* v21: wanted rỗng sau ACL = không cấp gì. Trước đây hiểu là
     lấy mọi khóa mọi provider -> rò hr.* chéo bộ phận. */
  if (!wantedKeys || !wantedKeys.length)
    return { datasets:{}, sources:[], metrics:{ ms:0, apiCalls:0,
      responseBytes:0, cachedSources:0, sources:0 } };
  let conns = data.connections.filter(c => c.enabled !== false
    && DATA_PROVIDERS[c.type]
    && (c.secret || c.address || ['google-sheets','google-drive'].includes(c.type)));
  /* Env 4 Neon của backend cũ cũng là nguồn dữ liệu thật: June đã
     cấu hình env thì màn phải có dữ liệu, không bắt gắn lại cổng.
     Bỏ qua env trùng chuỗi với cổng Admin đã lưu để không kéo đôi. */
  const envNeon = [
    ['sale','DATABASE_URL_SALE','Neon Sale · env'],
    ['kho','DATABASE_URL_KHO','Neon Kho · env'],
    ['ship','DATABASE_URL_SHIP','Neon Ship · env'],
    ['nhanvien','DATABASE_URL_NHAN_VIEN','Neon Nhân viên · env']
  ];
  for (const [dept,envName,label] of envNeon) {
    const secret = cleanDbUrl(process.env[envName] || '');
    if (!/^postgres(ql)?:\/\//i.test(secret)) continue;
    /* v41: env 4 Neon là nguồn chuẩn phân loại. Cổng Admin lưu trùng
       chuỗi nhưng tên/mục đích lệch (vd cả 4 cổng đều 'Neon') trước
       đây chặn mất env đúng bộ phận -> màn bộ phận rỗng. Bỏ cổng
       trùng chuỗi, giữ env đúng nhãn Sale/Kho/Ship/Nhân viên. */
    conns = conns.filter(c => !(isNeonConn(c) && neonConnStr(c) === secret));
    /* v49: giữ env conn trong Map để scopeScan/availableScopes
       sống qua các lượt /api/data — trước đây tạo mới mỗi lượt
       nên quét lại toàn bộ database/bảng mỗi lần mở màn. */
    let envConn = envNeonConnCache.get(dept);
    if (!envConn || envConn.secret !== secret) {
      envConn = { id:'env-'+dept, name:label, dept, purpose:dept,
        type:'neon', secret, address:secret, enabled:true, envSource:envName,
        availableScopes:[], selectedScopeIds:[], scopeScan:null };
      envNeonConnCache.set(dept, envConn);
    }
    conns.push(envConn);
  }
  /* Các cổng chạy song song (trước đây tuần tự: 4 cổng Neon cộng
     dồn thời gian chờ), gộp kết quả theo đúng thứ tự cổng. */
  /* v44: chỉ gọi cổng Neon của đúng bộ phận có khóa được xin;
     cổng bộ phận khác không bị quét/chạm. Cổng không rõ bộ
     phận không cấp db/hr (chỉ Admin quản lí ở màn kết nối). */
  const keyDept44 = k => k === 'db.sale' ? 'sale' : k === 'db.kho' ? 'kho'
    : k === 'db.ship' ? 'ship'
    : (k === 'db.nhanvien' || k.startsWith('hr.')) ? 'nhanvien' : '';
  const wantedDepts44 = new Set(wantedKeys.map(keyDept44).filter(Boolean));
  conns = conns.filter(c => !isNeonConn(c)
    || wantedDepts44.has(neonDeptOf(c)));
  const results = await Promise.all(conns.map(c => collectOneConnection(c, wantedKeys, force, userDept)));
  const datasets = {}, sources = [];
  for (const r of results) {
    if (!r) continue;
    sources.push(r.source);
    if (!r.value) continue;
    for (const [k,v] of Object.entries(r.value)) {
      if (!wantedKeys.includes(k)) continue; /* chỉ khóa đã xin + ACL */
      if (k==='pos.today' && datasets[k]) {
        const a = datasets[k], b = v;
        a.revenue+=b.revenue; a.orders+=b.orders; a.cod+=b.cod; a.prepaid+=b.prepaid;
        a.calls=(a.calls||0)+(b.calls||0); a.truncated=a.truncated||b.truncated;
        for (const [sk,sv] of Object.entries(b.byStatus)) a.byStatus[sk]=(a.byStatus[sk]||0)+sv;
        b.byHour.forEach((x,h)=>{ a.byHour[h].orders+=x.orders; a.byHour[h].revenue+=x.revenue; });
        a.byShop=a.byShop.concat(b.byShop);
      } else if (k === 'pos.shopee' && datasets[k]) {
        const a=datasets[k], b=v;
        a.revenue+=b.revenue; a.orders+=b.orders; a.cod+=b.cod; a.prepaid+=b.prepaid;
        a.productsTotal=(a.productsTotal||0)+(b.productsTotal||0);
        a.productsSample=(a.productsSample||[]).concat(b.productsSample||[]).slice(0,12);
        a.shops=(a.shops||[]).concat(b.shops||[]);
        for (const [sk,sv] of Object.entries(b.byStatus||{})) a.byStatus[sk]=(a.byStatus[sk]||0)+sv;
      } else if (k.startsWith('hr.') && datasets[k] && Array.isArray(v.rows)) {
        const a=datasets[k];
        const seen=new Set(a.rows.map(r=>(r.connId||'')+'|'+JSON.stringify(r)));
        for (const r of v.rows) {
          const sig=(r.connId||'')+'|'+JSON.stringify(r);
          if(!seen.has(sig)){ seen.add(sig); a.rows.push(r); }
        }
        a.errors=(a.errors||[]).concat(v.errors||[]);
        if (v.periods) a.periods=(a.periods||[]).concat(v.periods);
        hrDatasetSummary(k, a);
      } else if (datasets[k] && k.startsWith('db.')) {
        datasets[k].totalRows=(datasets[k].totalRows||0)+(v.totalRows||0);
        datasets[k].tableCount=(datasets[k].tableCount||0)+(v.tableCount||0);
        datasets[k].errorCount=(datasets[k].errorCount||0)+(v.errorCount||0);
        datasets[k].rows=(datasets[k].rows||[]).concat(v.rows||[]);
        datasets[k].rowsByTable=Object.assign({},datasets[k].rowsByTable||{},v.rowsByTable||{});
        datasets[k].errors=(datasets[k].errors||[]).concat(v.errors||[]);
        datasets[k].connName=[datasets[k].connName,v.connName].filter(Boolean).join(', ');
      } else if (!datasets[k]) datasets[k] = JSON.parse(JSON.stringify(v));
      else { const arrKey = Object.keys(v).find(x=>Array.isArray(v[x]));
        if (arrKey && Array.isArray(datasets[k][arrKey])) datasets[k][arrKey]=datasets[k][arrKey].concat(v[arrKey]); }
    }
  }
  /* v21: khóa đã xin luôn có dataset (rỗng + lỗi đích danh) để
     client hiện khung form mẫu + trạng thái rõ, không trắng im lặng. */
  for (const k of wantedKeys || []) {
    if (!datasets[k]) datasets[k] = { rows:[], total:0, missing:true,
      errors:sources.filter(x=>!x.ok).map(x=>({ connName:x.name, error:x.error || 'Lỗi kết nối' })) };
  }
  const metrics = { ms:Date.now()-t0,
    apiCalls:sources.reduce((a,x)=>a+(x.apiCalls||0),0),
    responseBytes:sources.reduce((a,x)=>a+(x.responseBytes||0),0),
    cachedSources:sources.filter(x=>x.cached).length,
    staleSources:sources.filter(x=>x.stale).length,
    sources:sources.length };
  return { datasets, sources, metrics };
}
/* ============================================================
   WORKFLOW LIÊN BỘ PHẬN + HÀNH ĐỘNG THẬT (v1.191226.16)
   Chuỗi đầu-cuối dùng chung một kho bền (hộp mã hóa Neon như
   cổng kết nối): Sale -> Kho -> Vận đơn -> Ship -> Thu ngân
   -> Kế toán -> Giám đốc; cân Sale->Kho; lịch/chấm công ->
   HCNS/lương; đề xuất/đơn từ -> phê duyệt. Mọi nút chức năng
   ghi qua /api/actions hoặc /api/workflow, có nhật ký, trạng
   thái chuyển đúng máy trạng thái, màn sau đọc cùng kho nên
   thấy ngay (client tự làm mới panel, không tải lại thủ công).
   ============================================================ */
const WF_ORDER_STATES = ['MỚI','ĐÃ XÁC NHẬN','ĐANG ĐÓNG HÀNG','CHỜ CHUYỂN HÀNG','ĐÃ GỬI HÀNG','ĐÃ NHẬN','ĐÃ THU TIỀN','ĐÃ HỦY','HOÀN'];
const WF_ORDER_NEXT = {
  'MỚI':[{to:'ĐÃ XÁC NHẬN',depts:['sale','admin','giamdoc'],label:'Xác nhận đơn'},{to:'ĐÃ HỦY',depts:['sale','admin','giamdoc'],label:'Hủy đơn',reason:true}],
  'ĐÃ XÁC NHẬN':[{to:'ĐANG ĐÓNG HÀNG',depts:['kho','admin'],label:'Kho nhận đóng hàng'}],
  'ĐANG ĐÓNG HÀNG':[{to:'CHỜ CHUYỂN HÀNG',depts:['kho','admin'],label:'Đóng xong, chờ chuyển'}],
  'CHỜ CHUYỂN HÀNG':[{to:'ĐÃ GỬI HÀNG',depts:['vandon','ship','admin'],label:'Giao ship / đã gửi'}],
  'ĐÃ GỬI HÀNG':[{to:'ĐÃ NHẬN',depts:['ship','admin'],label:'Khách đã nhận'},{to:'HOÀN',depts:['ship','admin'],label:'Hoàn hàng',reason:true},{to:'ĐÃ HỦY',depts:['ship','admin'],label:'Hủy giao',reason:true}],
  'ĐÃ NHẬN':[{to:'ĐÃ THU TIỀN',depts:['thungan','ketoan','ketoan-th','admin'],label:'Thu ngân nhận COD'}],
  'ĐÃ THU TIỀN':[],'ĐÃ HỦY':[],'HOÀN':[]
};
function wfState(data){
  if(!data.workflow || typeof data.workflow!=='object'){
    data.workflow={seq:{order:0,weigh:0,proposal:0,leave:0,staff:0,contract:0,payroll:0,record:0,improvement:0},
      orders:[],weigh:[],schedule:[],attendance:[],proposals:[],leaves:[],actions:[],improvements:[],
      staff:[],contracts:[],payroll:[],payrollPeriods:{},records:[]};
  }
  const w=data.workflow;
  for(const k of ['orders','weigh','schedule','attendance','proposals','leaves','actions','improvements',
      'staff','contracts','payroll','records'])
    if(!Array.isArray(w[k]))w[k]=[];
  if(!w.payrollPeriods || typeof w.payrollPeriods!=='object' || Array.isArray(w.payrollPeriods))
    w.payrollPeriods={};
  if(!w.seq)w.seq={};
  for(const k of ['order','weigh','proposal','leave','staff','contract','payroll','record','improvement'])
    if(!(Number(w.seq[k])>=0))w.seq[k]=0;
  return w;
}
/* Hình thức làm việc mặc định từng nhân sự (default-mode-set) lưu ở
   settings trong cùng hộp bền; hr.schedule + hr.people.form đọc lại. */
function hrDefaultModes(data){
  if(!data.settings || typeof data.settings!=='object')data.settings={};
  if(!data.settings.hrDefaultModes || typeof data.settings.hrDefaultModes!=='object'
      || Array.isArray(data.settings.hrDefaultModes))
    data.settings.hrDefaultModes={};
  return data.settings.hrDefaultModes;
}
function hrLeavePublic(rec){
  const state=rec.state||'CHỜ DUYỆT';
  return {...rec,
    staffId:rec.staffId||'', name:rec.name||rec.createdBy||'',
    dept:rec.dept||'', from:rec.from||'', to:rec.to||rec.from||'',
    days:Number(rec.days)||0,
    reason:rec.reason||rec.detail||rec.title||'',
    state, status:state,
    st:state==='CHỜ DUYỆT'?'Chờ duyệt':state==='ĐÃ DUYỆT'?'Đã duyệt'
      :state==='ĐÃ GHI NHẬN'?'Đã ghi nhận'
      :state==='TỪ CHỐI'?'Từ chối':state,
    by:rec.decidedBy||'', type:rec.type||'phep',
    applied:Array.isArray(rec.applied)?rec.applied:[],
    source:rec.source||'workflow'};
}
/* v2.201226.31 (June 20/12/2026): nghỉ 1 ngày/tuần (Thứ 2–Chủ nhật)
   không cần duyệt, tự ghi nhận; ngày nghỉ thứ hai trong tuần mới
   xin phép chờ duyệt. Đơn hiện tại đủ luật được chuyển trạng thái
   tại chỗ, giữ nguyên bản ghi/lịch sử, không xóa dữ liệu thật. */
function leaveMonday(iso){
  const d=new Date(String(iso||'')+'T12:00:00Z');
  if(isNaN(d))return '';
  d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
  return d.toISOString().slice(0,10);
}
function leaveAddDays(iso,n){
  const d=new Date(String(iso||'')+'T12:00:00Z');
  d.setUTCDate(d.getUTCDate()+n);
  return d.toISOString().slice(0,10);
}
function leaveIsRestSchedule(x){
  return !!x&&!x.deleted&&(x.modeKey==='off'
    ||['P','Đ','OFF','NGHI'].includes(String(x.code||'').toUpperCase())
    ||/^(off|nghỉ|nghi)/i.test(String(x.shift||'')));
}
function leaveDatesOf(rec){
  const from=hrDateOnly(rec&&rec.from),to=hrDateOnly(rec&&(rec.to||rec.from));
  const n=hrDaysInclusive(from,to),out=[];
  if(!from||!n||n>366)return out;
  for(let i=0;i<n;i++)out.push(leaveAddDays(from,i));
  return out;
}
function leaveAutoEligible(w,rec,earlierPending){
  const from=hrDateOnly(rec&&rec.from),to=hrDateOnly(rec&&(rec.to||rec.from));
  if(!rec||rec.deleted||rec.state!=='CHỜ DUYỆT'||!from||from!==to)return false;
  const mon=leaveMonday(from),sun=leaveAddDays(mon,6);
  const pendingCover=date=>(w.leaves||[]).some(x=>x&&!x.deleted
    &&x.state==='CHỜ DUYỆT'&&hrSamePerson(x,rec)
    &&String(x.from||'')<=date&&date<=String(x.to||x.from||''));
  for(const x of (w.leaves||[])){
    if(!x||x===rec||x.deleted||!hrSamePerson(x,rec))continue;
    if(!['ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(x.state))continue;
    /* Trùng đúng ngày đã ghi nhận/duyệt: giữ chờ xử lí trùng,
       không tự cộng lịch/lương lần hai và không xóa bản ghi. */
    if(leaveDatesOf(x).some(d=>d>=mon&&d<=sun))return false;
  }
  for(const x of (w.schedule||[])){
    if(!leaveIsRestSchedule(x)||!hrSamePerson(x,rec))continue;
    const date=String(x.date||'').slice(0,10);
    if(date<mon||date>sun||date===from)continue;
    /* Lịch tạm của chính một đơn đang chờ không phải ngày nghỉ
       đã ghi nhận; thứ tự gửi đơn ở earlierPending quyết định. */
    if(pendingCover(date))continue;
    return false;
  }
  for(const x of (earlierPending||[])){
    if(!x||x===rec||x.deleted||x.state!=='CHỜ DUYỆT'
        ||!hrSamePerson(x,rec))continue;
    if(leaveDatesOf(x).some(d=>d>=mon&&d<=sun))return false;
  }
  return true;
}
function applyLeaveRecord(w,rec,actorName,now,label){
  const days=hrDaysInclusive(rec.from,rec.to||rec.from)||Number(rec.days)||0;
  rec.days=days;
  if(!rec.type)rec.type='phep';
  const code=rec.type==='dotxuat'?'Đ':'P';
  const shift=rec.type==='dotxuat'?'Nghỉ đột xuất':'Nghỉ phép';
  const dates=leaveDatesOf(rec);
  if(!Array.isArray(rec.appliedSchedule)){
    rec.appliedSchedule=dates.map(date=>{
      const old=w.schedule.find(x=>x.name===rec.name
        &&x.date===date&&(!x.dept||canonicalDeptKey(x.dept)
          ===canonicalDeptKey(rec.dept)));
      return {date,prior:old?{...old}:null};
    });
  }
  for(const date of dates){
    w.schedule=w.schedule.filter(x=>!(x.name===rec.name
      &&x.date===date&&(!x.dept||canonicalDeptKey(x.dept)
        ===canonicalDeptKey(rec.dept))));
    w.schedule.unshift({id:'leave-sched:'+rec.id+':'+date,
      name:rec.name,dept:rec.dept,date,shift,code,
      modeKey:'off',form:'Offline',mode:'Offline',hours:'',
      status:shift+' '+(label==='Đã ghi nhận'?'đã ghi nhận':'đã duyệt'),
      leaveId:rec.id,at:now,updatedBy:actorName,
      source:label==='Đã ghi nhận'?'leave-auto':'leave-decide'});
  }
  w.schedule=w.schedule.slice(0,5000);
  if(!rec.appliedPayroll){
    const byPeriod={};
    for(const date of dates)
      byPeriod[date.slice(0,7)]=(byPeriod[date.slice(0,7)]||0)+1;
    for(const [period,n] of Object.entries(byPeriod)){
      let pay=w.payroll.find(x=>!x.deleted
        &&x.period===period&&hrSamePerson(x,rec));
      if(!pay){
        pay={id:'leave-pay:'+rec.id+':'+period,
          staffId:rec.staffId||'',name:rec.name,dept:rec.dept,
          role:'',period,leave:0,
          source:label==='Đã ghi nhận'?'leave-auto':'leave-decide',
          deleted:false,history:[]};
        w.payroll.unshift(pay);
      }
      pay.leave=(Number(pay.leave)||0)+n;
      pay.updatedBy=actorName;pay.updatedAt=now;
    }
    rec.appliedPayroll=true;
  }
  rec.applied=[
    'Lịch làm việc '+rec.from+(rec.to!==rec.from?' – '+rec.to:'')
      +': '+code+' '+shift,
    'Chấm công: '+shift+' '+label.toLowerCase(),
    'Lương: +'+days+' ngày nghỉ '+label.toLowerCase()];
  return rec;
}
function autoRecordLeave(w,rec,now){
  rec.state='ĐÃ GHI NHẬN';
  rec.autoRecorded=true;
  rec.decidedBy='Tự ghi nhận';
  rec.decidedAt=now;
  rec.decisionReason='Nghỉ 1 ngày/tuần không cần duyệt';
  rec.reason=rec.reason||rec.detail||'';
  applyLeaveRecord(w,rec,'Tự ghi nhận',now,'Đã ghi nhận');
  if(!Array.isArray(rec.history))rec.history=[];
  rec.history.push({at:now,actor:'Tự ghi nhận',action:'leave-auto',
    detail:'Nghỉ 1 ngày/tuần không cần duyệt · lịch/chấm công/lương đã ghi nhận'});
  wfLog(w,{name:'Tự ghi nhận',dept:rec.dept||''},'leave-auto',
    'Tự ghi nhận nghỉ '+rec.id,
    (rec.name||'')+' · '+rec.from+' · 1 ngày/tuần không cần duyệt');
  return rec;
}
function leaveOrderKey(x){
  return String(x.createdAt||'9999')+'|'+String(x.from||'')+'|'+String(x.id||'');
}
function normalizeCurrentLeaves(w,now){
  now=now||new Date().toISOString();
  const pending=(w.leaves||[]).filter(x=>x&&!x.deleted
    &&x.state==='CHỜ DUYỆT');
  const candidates=pending.filter(x=>{
    const from=hrDateOnly(x.from),to=hrDateOnly(x.to||x.from);
    return from&&from===to;
  }).slice().sort((a,b)=>leaveOrderKey(a).localeCompare(leaveOrderKey(b)));
  let changed=0;
  for(const rec of candidates){
    if(rec.state!=='CHỜ DUYỆT')continue;
    const earlier=pending.filter(x=>x!==rec&&x.state==='CHỜ DUYỆT'
      &&leaveOrderKey(x)<leaveOrderKey(rec));
    /* Đơn gửi trước trong cùng tuần giữ quyền ngày đầu; đơn sau
       là ngày thứ hai nên ở lại chờ xin phép, không bị xóa. */
    if(!leaveAutoEligible(w,rec,earlier))continue;
    autoRecordLeave(w,rec,now);changed++;
  }
  return changed;
}
function wfLog(w,user,kind,label,detail){
  w.actions.unshift({id:crypto.randomUUID(),at:new Date().toISOString(),
    actor:user?user.name:'',dept:user?user.dept:'',kind:String(kind||'').slice(0,80),
    label:String(label||'').slice(0,200),detail:String(detail||'').slice(0,300)});
  w.actions=w.actions.slice(0,500);
}
function wfSummary(w){
  const byState={}; for(const s of WF_ORDER_STATES)byState[s]=0;
  let codCollected=0,codPending=0,revenue=0;
  for(const o of w.orders){ byState[o.state]=(byState[o.state]||0)+1;
    if(!['MỚI','ĐÃ HỦY','HOÀN'].includes(o.state))revenue+=Number(o.cod||0);
    if(o.state==='ĐÃ THU TIỀN')codCollected+=Number(o.cod||0);
    if(o.state==='ĐÃ NHẬN')codPending+=Number(o.cod||0); }
  const today=bangkokParts().dateKey;
  const attToday=w.attendance.filter(a=>a.at&&bangkokParts(new Date(a.at)).dateKey===today);
  return {orders:w.orders.length,byState,revenue,codCollected,codPending,
    weighWaiting:w.weigh.filter(x=>x.state==='CHỜ CÂN').length,
    weighDone:w.weigh.filter(x=>x.state==='ĐÃ CÂN').length,
    proposalsWaiting:w.proposals.filter(x=>x.state==='CHỜ DUYỆT').length,
    improvementsWaiting:(w.improvements||[]).filter(x=>x.state==='CHỜ DUYỆT'&&!x.deleted).length,
    leavesWaiting:w.leaves.filter(x=>x.state==='CHỜ DUYỆT'&&!x.deleted).length,
    attendanceToday:attToday.length,
    scheduleCount:w.schedule.length,
    staffRecords:w.staff.filter(x=>!x.deleted).length,
    contractRecords:w.contracts.filter(x=>!x.deleted).length,
    payrollRecords:w.payroll.filter(x=>!x.deleted).length,
    payrollLockedPeriods:Object.values(w.payrollPeriods)
      .filter(x=>x&&x.locked).map(x=>x.period)};
}
function wfPublic(w,user,data){
  const hours={};
  for(const a of w.attendance){
    if(!hours[a.name])hours[a.name]={name:a.name,dept:a.dept,inAt:null,hours:0,shifts:0};
    if(a.type==='in')hours[a.name].inAt=a.at;
    if(a.type==='out'&&hours[a.name].inAt){
      hours[a.name].hours+=Math.max(0,(new Date(a.at)-new Date(hours[a.name].inAt))/3600000);
      hours[a.name].shifts++; hours[a.name].inAt=null;
    }
  }
  /* Lương + hồ sơ HCNS chỉ hcns/admin/giamdoc; nhân viên thường chỉ
     thấy đơn nghỉ của chính mình trong workflow dùng chung. */
  const hrRead=HR_READ_DEPTS.includes(user.dept)||!!user.admin||!!user.director;
  /* Quản lí bộ phận theo permLevels thấy đơn nghỉ bộ phận mình để
     duyệt (<3 ngày); không mở lương/hồ sơ HCNS. */
  const permLevels=data?((systemSettings(data).permissions||{}).levels||{}):{};
  const isDeptMgr=permLevels[user.name]==='Quản lí bộ phận';
  const leaves=w.leaves.filter(x=>!x.deleted)
    .filter(x=>hrRead||x.createdBy===user.name||x.name===user.name
      ||(isDeptMgr&&canonicalDeptKey(x.dept)===canonicalDeptKey(user.dept)))
    .slice(0,100).map(hrLeavePublic);
  /* v2.201226.35: đơn khách (tên/SĐT/địa chỉ/COD) chỉ bộ phận
     trong chuỗi đơn; phiếu cân chỉ Sale/Kho; lịch/chấm công chỉ
     HCNS/Admin/Giám đốc/Quản trị + chính mình/bộ phận mình (quản
     lí); đề xuất chỉ người gửi/bộ phận mình/cấp duyệt; nhật ký
     chỉ Admin/Giám đốc/Quản trị/HCNS. Trước đây wfPublic trả mọi
     thứ cho mọi bộ phận. */
  const overview=['admin','giamdoc','quantri'].includes(user.dept)
    ||isTrueAdmin(user)||!!user.director;
  const orderDepts=['sale','kho','vandon','ship','thungan','ketoan',
    'ketoan-th','shopee'];
  const ordersOut=(overview||orderDepts.includes(user.dept))
    ?w.orders.filter(o=>user.dept!=='ship'||overview
      ||!o.ship||o.ship===user.name).slice(0,200):[];
  const weighOut=(overview||['sale','kho'].includes(user.dept))
    ?w.weigh.slice(0,100):[];
  /* v2.201226.37: Lịch làm việc Chung hiện lịch tuần mọi bộ phận
     (trừ Giám đốc/Admin do client ẩn theo quyền). Trước đây chỉ
     trả lịch của chính mình/bộ phận quản lí nên bảng tuần của
     nhân viên thường trống hoặc suy ca mẫu. Chỉ trả trường lịch,
     không kèm dữ liệu cá nhân/chấm công. */
  const today85=bangkokParts().dateKey;
  const schedFrom85=(()=>{const d=new Date(today85.slice(0,7)+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);return d.toISOString().slice(0,10);})();
  const schedTo85=(()=>{const d=new Date(today85.slice(0,7)+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+2);return d.toISOString().slice(0,10);})();
  const attFrom85=(()=>{const d=new Date(today85+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-62);return d.toISOString().slice(0,10);})();
  const scheduleOut=w.schedule.filter(x=>!x.deleted&&(!x.date||(String(x.date)>=schedFrom85&&String(x.date)<schedTo85))).slice(0,1000)
    .map(x=>({id:x.id||'',staffId:x.staffId||'',name:x.name||'',
      dept:x.dept||'',date:x.date||'',modeKey:x.modeKey||'',
      form:x.form||x.mode||'',mode:x.mode||x.form||'',
      code:x.code||'',hours:x.hours||x.workTime||'',
      workTime:x.workTime||x.hours||'',status:x.status||'',
      fromSchedule:x.fromSchedule||null}));
  const attendanceOut=w.attendance.filter(x=>(!x.date&&!x.at||String(x.date||x.at).slice(0,10)>=attFrom85)&&(overview||user.dept==='hcns'
    ||x.name===user.name
    ||(isDeptMgr&&canonicalDeptKey(x.dept)===canonicalDeptKey(user.dept))))
    .slice(0,200);
  const proposalsOut=w.proposals.filter(x=>overview
    ||['hcns'].includes(user.dept)||x.createdBy===user.name
    ||canonicalDeptKey(x.dept)===canonicalDeptKey(user.dept))
    .slice(0,100);
  const actionsOut=(overview||user.dept==='hcns')
    ?w.actions.slice(0,100):[];
  return {ok:true,summary:wfSummary(w),states:WF_ORDER_STATES,next:WF_ORDER_NEXT,
    orders:ordersOut,weigh:weighOut,
    schedule:scheduleOut,attendance:attendanceOut,
    payroll:hrRead?Object.values(hours).map(h=>({name:h.name,dept:h.dept,
      hours:Math.round(h.hours*100)/100,shifts:h.shifts,working:!!h.inAt})):[],
    proposals:proposalsOut,leaves,
    improvements:(w.improvements||[]).filter(x=>!x.deleted&&(
      hrRead||['admin','giamdoc','quantri','hcns'].includes(user.dept)
      ||x.createdBy===user.name)).slice(0,200),
    hr:hrRead?{
      staff:w.staff.slice(0,500),contracts:w.contracts.slice(0,500),
      payroll:w.payroll.slice(0,1000),
      payrollPeriods:Object.values(w.payrollPeriods)
        .sort((a,b)=>String(b.period).localeCompare(String(a.period))),
      leaves,
      defaultModes:data?Object.values(hrDefaultModes(data)):[]
    }:null,
    /* v2.201226.14: Giám đốc không nhận records private/settings
       của bộ phận khác — chỉ bản ghi bộ phận mình + shared-state,
       và settings trong payload bị cắt khỏi bản trả cho Giám đốc.
       Chỉ Admin thật mới nhận mọi records nguyên trạng. */
    records:(w.records||[]).filter(r=>!r.deleted&&(
      isTrueAdmin(user)||r.dept===user.dept||r.collection==='shared-state'
      ||(user.dept==='hcns'&&/hr|nhan|luong|nghi|hop-dong/.test(String(r.collection||'')))))
      .slice(0,300).map(r=>{
        if(!r.payload||typeof r.payload!=='object')return r;
        const payload=structuredClone(r.payload);
        /* v35: shared-state lọc khóa theo bộ phận liên quan ngay ở
           payload (tài chính/MKT/Shopee không về máy bộ phận khác);
           keyVersions chỉ kèm khóa được đọc để client patch đúng. */
        let keyVersions=r.keyVersions||null;
        if(r.collection==='shared-state'&&payload.state
            &&typeof payload.state==='object'&&!isTrueAdmin(user)){
          for(const k of Object.keys(payload.state)){
            const rd=sharedKeyReadDepts(k);
            if(rd!=='*'&&!rd.includes(user.dept))delete payload.state[k];
          }
          if(keyVersions){
            keyVersions={};
            for(const k of Object.keys(payload.state))
              if(r.keyVersions[k]!=null)keyVersions[k]=r.keyVersions[k];
          }
        }
        if(isDirectorUser(user))
          for(const g of [payload,payload.state,payload.privateState])
            if(g&&typeof g==='object')delete g.settings;
        return {...r,payload,...(keyVersions?{keyVersions}:{})};
      }),
    actions:actionsOut,
    storage:CONN_DURABLE&&connDurableReady&&!connDurableError?'neon-ben':'file-tam',
    user:{name:user.name,dept:user.dept}};
}
async function wfAuth(req,res){
  const sess=getSession(req);
  if(!sess){sendJson(req,res,401,{error:'Chưa đăng nhập.',code:'NO_SESSION'});return null;}
  let user=sess.rec.user;
  if(!user){try{user=await resolveSessionUser(req,sess);}catch{user=null;}}
  if(!user){sendJson(req,res,401,{error:'Phiên đã hết hạn, nhập PIN để đăng nhập lại.',code:'SESSION_EXPIRED'});return null;}
  return user;
}
const WF_ADMIN=['admin','giamdoc'];
function wfCan(user,depts){return isAdminLike(user)||depts.includes(user.dept);}
/* ---------- HCNS thật v20: gộp Neon (đệm 15p) + workflow/settings ----------
   Gộp SAU collectDatasets trên bản sao rows nên sửa HCNS hiện ngay ở
   lượt /api/data kế tiếp mà không kéo Neon/POS lại, không phá đệm.
   Bản ghi workflow thắng dòng Neon cùng người/kỳ; deleted=true là
   bia mộ ẩn cả dòng Neon tương ứng. */
function mergeHrWorkflow(data,datasets,wanted){
  const w=wfState(data);
  const modes=Object.values(hrDefaultModes(data));
  /* Đơn hiện tại có thể chỉ nằm ở bảng Neon hr.leave, chưa vào
     workflow. Nhận đúng bản ghi đó vào workflow (giữ id/người/
     ngày/lý do/lịch sử gửi), rồi đơn 1 ngày đầu tuần tự ghi nhận
     tại chỗ; ngày thứ hai giữ nguyên chờ xin phép. Không xóa hay
     tạo lại dữ liệu thật tùy ý. */
  let leaveChanged=0;
  const rawLeave=datasets['hr.leave']&&Array.isArray(datasets['hr.leave'].rows)
    ?datasets['hr.leave'].rows:[];
  if(rawLeave.length){
    const candWeeks=new Set(rawLeave.filter(r=>{
      const from=hrDateOnly(r.from),to=hrDateOnly(r.to||r.from);
      return r.state==='CHỜ DUYỆT'&&from&&from===to;
    }).map(r=>hrNormKey(r.name)+'|'+leaveMonday(hrDateOnly(r.from))));
    for(const r of rawLeave){
      const from=hrDateOnly(r.from),to=hrDateOnly(r.to||r.from)||from;
      if(!from||!r.name)continue;
      const isPending=r.state==='CHỜ DUYỆT';
      const relevantRecorded=['ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(r.state)
        &&leaveDatesOf({from,to}).some(d=>candWeeks.has(
          hrNormKey(r.name)+'|'+leaveMonday(d)));
      if(!isPending&&!relevantRecorded)continue;
      const exists=(w.leaves||[]).some(x=>x&&!x.deleted
        &&((r.id&&String(x.id)===String(r.id))
          ||(hrSamePerson(x,r)&&x.from===from&&x.to===to)));
      if(exists)continue;
      const suppliedId=String(r.id||'').trim();
      const id=suppliedId&&!/[^\w.-]/.test(suppliedId)?suppliedId
        :'neon-leave-'+crypto.createHash('sha1')
          .update([r.name,r.dept,from,to,r.reason].join('|')).digest('hex').slice(0,16);
      const type=r.type==='dotxuat'||/đột xuất|dot xuat/i.test(String(r.reason||r.title||''))
        ?'dotxuat':'phep';
      w.leaves.unshift({id,staffId:r.staffId||'',name:r.name,dept:r.dept||'',
        from,to,days:hrDaysInclusive(from,to)||Number(r.days)||1,
        reason:r.reason||'',type,donTuId:r.donTuId||'',
        title:r.title||'',detail:r.reason||'',state:r.state,
        createdBy:r.createdBy||r.name,createdAt:r.createdAt||'',
        decidedBy:r.decidedBy||r.by||'',decidedAt:r.decidedAt||'',
        decisionReason:r.decisionReason||'',applied:[],
        appliedPayroll:!isPending,appliedSchedule:isPending?undefined:[],
        source:'neon-leave',deleted:false,
        history:[{at:r.createdAt||new Date().toISOString(),
          actor:r.createdBy||r.name,action:'leave-create',detail:r.reason||''}]});
      leaveChanged++;
    }
  }
  leaveChanged+=normalizeCurrentLeaves(w);
  if(leaveChanged)connSave();
  const ensure=key=>{
    if(!datasets[key])datasets[key]={rows:[],errors:[]};
    const ds=datasets[key];
    ds.rows=(Array.isArray(ds.rows)?ds.rows:[]).map(r=>({...r}));
    ds.errors=Array.isArray(ds.errors)?ds.errors:[];
    ds.neonRows=ds.rows.filter(r=>r.source==='neon'||r.connId).length;
    ds.workflowRows=0;
    return ds;
  };
  const applyRows=(ds,records,match)=>{
    for(const rec of records){
      const i=ds.rows.findIndex(r=>match(r,rec));
      if(rec.deleted){ if(i>=0)ds.rows.splice(i,1); ds.workflowRows++; continue; }
      const row={...rec}; delete row.history;
      if(i>=0){const srcId=staffSourceIdOf(ds.rows[i])||staffSourceIdOf(row);
        ds.rows[i]={...ds.rows[i],...row,
        id:srcId||ds.rows[i].id||row.id,sourceId:srcId||row.sourceId||'',
        legacyId:srcId||row.legacyId||'',
        pinStatus:row.pinStatus||ds.rows[i].pinStatus||'',
        source:row.source||'workflow',overridden:true};}
      else ds.rows.unshift(row);
      ds.workflowRows++;
    }
  };
  if(wanted.includes('hr.people')){
    const ds=ensure('hr.people');
    applyRows(ds,w.staff,(r,rec)=>hrSamePerson(r,rec));
    for(const rec of w.contracts){
      if(rec.deleted)continue;
      const row=ds.rows.find(r=>hrSamePerson(r,rec));
      if(!row)continue;
      if(rec.endDate){row.contractEnd=rec.endDate;}
      if(rec.contractType)row.contractType=rec.contractType;
      if(rec.doc)row.doc=rec.doc;
      if(Number(rec.baseSalary)>0)row.baseSalary=Number(rec.baseSalary);
    }
    for(const m of modes){
      const row=ds.rows.find(r=>hrSamePerson(r,m));
      if(!row)continue;
      row.form=m.mode; row.workForm=m.mode; row.defaultMode=m.mode;
      if(m.workTime)row.workTime=m.workTime;
    }
    for(const r of ds.rows){
      r.joined=r.joined||r.startDate||''; r.startDate=r.startDate||r.joined||'';
      r.workForm=r.workForm||r.form||''; r.form=r.form||r.workForm||'';
    }
    hrDatasetSummary('hr.people',ds);
  }
  if(wanted.includes('hr.attendance')){
    const ds=ensure('hr.attendance');
    const attRows=[];
    for(const rec of w.leaves){
      if(rec.deleted||!['ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(rec.state))continue;
      const from=hrDateOnly(rec.from),to=hrDateOnly(rec.to||rec.from);
      const n=hrDaysInclusive(from,to);
      if(!from||!n||n>366)continue;
      for(let i=0;i<n;i++){
        const date=new Date(Date.parse(from+'T00:00:00Z')+i*86400000)
          .toISOString().slice(0,10);
        attRows.push({id:'leave-att:'+rec.id+':'+date,
          staffId:rec.staffId||'',name:rec.name||'',dept:rec.dept||'',
          date,checkIn:'',checkOut:'',
          status:(rec.type==='dotxuat'?'Nghỉ đột xuất ':'Nghỉ phép ')
            +(rec.state==='ĐÃ GHI NHẬN'?'đã ghi nhận':'đã duyệt'),
          leaveId:rec.id,source:'workflow-leave'});
      }
    }
    applyRows(ds,attRows,(r,rec)=>(rec.id&&r.id===rec.id)
      ||(hrSamePerson(r,rec)&&r.date===rec.date));
    ds.rows.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
    hrDatasetSummary('hr.attendance',ds);
  }
  if(wanted.includes('hr.leave')){
    const ds=ensure('hr.leave');
    applyRows(ds,w.leaves.map(hrLeavePublic),
      (r,rec)=>(rec.id&&r.id===rec.id)
        ||(hrSamePerson(r,rec)&&r.from===rec.from&&r.to===rec.to&&!!rec.from));
    ds.rows.sort((a,b)=>String(b.from||b.createdAt||'')
      .localeCompare(String(a.from||a.createdAt||'')));
    hrDatasetSummary('hr.leave',ds);
  }
  if(wanted.includes('hr.contracts')){
    const ds=ensure('hr.contracts');
    applyRows(ds,w.contracts,(r,rec)=>(rec.id&&r.id===rec.id)
      ||(hrSamePerson(r,rec)&&!!rec.startDate&&r.startDate===rec.startDate));
    /* Nhân sự sửa kèm loại/hết hạn hợp đồng mà chưa có bản ghi hợp
       đồng riêng thì vẫn hiện ở hr.contracts, không mất thông tin. */
    for(const rec of w.staff){
      if(rec.deleted||(!rec.contractType&&!rec.contractEnd))continue;
      if(ds.rows.some(r=>hrSamePerson(r,rec)))continue;
      ds.rows.unshift({id:'staff:'+(rec.id||rec.name),staffId:rec.staffId||rec.id||'',
        name:rec.name||'',dept:rec.dept||'',role:rec.role||'',
        contractType:rec.contractType||'',type:rec.contractType||'',
        startDate:rec.startDate||'',endDate:rec.contractEnd||'',
        contractEnd:rec.contractEnd||'',baseSalary:Number(rec.baseSalary)||0,
        doc:rec.doc||'',status:rec.status||'',note:'',
        source:'workflow-staff'});
      ds.workflowRows++;
    }
    ds.rows.sort((a,b)=>String(a.endDate||'9999').localeCompare(String(b.endDate||'9999')));
    hrDatasetSummary('hr.contracts',ds);
  }
  if(wanted.includes('hr.payroll')){
    const ds=ensure('hr.payroll');
    applyRows(ds,w.payroll,(r,rec)=>(rec.id&&r.id===rec.id)
      ||(r.period===rec.period&&hrSamePerson(r,rec)));
    ds.periods=Object.values(w.payrollPeriods).map(x=>({...x}));
    for(const r of ds.rows){
      const per=w.payrollPeriods[r.period];
      r.locked=!!(per&&per.locked)||!!r.locked;
      if(r.baseSalary==null)r.baseSalary=r.base||0;
      if(r.base==null)r.base=r.baseSalary||0;
    }
    ds.rows.sort((a,b)=>String(b.period||'').localeCompare(String(a.period||''))
      ||String(a.name||'').localeCompare(String(b.name||''),'vi'));
    hrDatasetSummary('hr.payroll',ds);
  }
  if(wanted.includes('hr.schedule')){
    const ds=ensure('hr.schedule');
    const wfRows=w.schedule.map(r=>({id:r.id,staffId:r.staffId||'',
      name:r.name||'',dept:r.dept||'',date:r.date||'',shift:r.shift||'',
      form:r.form||'',mode:r.mode||r.form||'',modeKey:r.modeKey||'',
      code:r.code||'',workTime:r.hours||r.workTime||'',hours:r.hours||r.workTime||'',
      status:r.status||'Đã đăng kí',note:r.note||'',at:r.at||'',
      source:'workflow'}));
    applyRows(ds,wfRows,(r,rec)=>(rec.id&&r.id===rec.id)
      ||(hrSamePerson(r,rec)&&r.date===rec.date));
    ds.defaultModes=modes;
    ds.rows.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
    hrDatasetSummary('hr.schedule',ds);
  }
  for(const key of wanted){
    if(key.startsWith('hr.')&&!datasets[key]){
      datasets[key]=hrDatasetSummary(key,{rows:[],errors:[],neonRows:0,workflowRows:0});
    }
  }
  return datasets;
}
/* ---------- Kiểm tra đầu vào hành động HCNS ---------- */
function hrBodyHas(body,names){
  return names.some(n=>Object.prototype.hasOwnProperty.call(body||{},n));
}
function hrBodyPick(body,names){
  for(const n of names)if(body&&body[n]!=null&&String(body[n]).trim()!=='')return body[n];
  return '';
}
function hrCleanText(v,max){return String(v==null?'':v).trim().slice(0,max||240);}
function hrCleanNum(v,label){
  if(v==null||v==='')return 0;
  /* Chuỗi không chứa chữ số nào là số sai, không nuốt thành 0. */
  if(typeof v==='string'&&!/\d/.test(v))
    throw new Error((label||'Số')+' chưa hợp lệ (không âm).');
  const n=typeof v==='number'?v:hrNum(v);
  if(!Number.isFinite(n)||n<0)throw new Error((label||'Số')+' chưa hợp lệ (không âm).');
  return Math.round(n*100)/100;
}
function hrCleanDate(v,label){
  const t=hrCleanText(v,20);
  if(!t)return '';
  const iso=hrDateOnly(t);
  const m=iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!m||Number(m[2])<1||Number(m[2])>12||Number(m[3])<1||Number(m[3])>31
      ||new Date(Date.UTC(+m[1],+m[2]-1,+m[3])).toISOString().slice(0,10)!==iso)
    throw new Error((label||'Ngày')+' chưa đúng dạng YYYY-MM-DD.');
  return iso;
}
function hrCleanPeriod(v){
  const t=hrCleanText(v,20);
  const m=t.match(/^(\d{4})-(\d{2})/)||t.match(/^(\d{2})\/(\d{4})$/);
  if(!m)throw new Error('Kỳ lương chưa đúng dạng YYYY-MM.');
  const period=m[1].length===4?`${m[1]}-${m[2]}`:`${m[2]}-${m[1]}`;
  if(Number(period.slice(5))<1||Number(period.slice(5))>12)
    throw new Error('Kỳ lương chưa đúng dạng YYYY-MM.');
  return period;
}
function hrModeNorm(v){
  const t=hrCleanText(v,40);
  const hit=['Offline','Online','Parttime','Đối tác']
    .find(x=>hrNormKey(x)===hrNormKey(t));
  if(!hit)throw new Error('Hình thức làm việc chỉ gồm Offline/Online/Parttime/Đối tác.');
  return hit;
}
function hrRejectSensitive(body){
  for(const k of Object.keys(body||{})){
    if(k==='pinStatus'||k==='keyStatus')continue;
    if(/pin|password|passwd|secret|token|hash|credential|api[_-]?key|pos[_-]?key|keylast/i.test(k))
      throw new Error('Không gửi PIN/mật khẩu/token/key thật lên HCNS; chỉ gửi pinStatus/keyStatus.');
  }
  for(const k of ['pinStatus','keyStatus']){
    if(body&&/^\d{4,6}$/.test(String(body[k]||'').trim()))
      throw new Error(k+' chỉ là trạng thái, không phải mã thật.');
  }
}
function hrFindRecord(list,body){
  const id=hrCleanText(body&&(body.id||body.recordId),80);
  if(id){
    const byId=list.find(x=>String(x.id)===id);
    if(byId)return byId;
  }
  return null;
}

async function handleWorkflow(req,res,url){
  const user=await wfAuth(req,res); if(!user)return;
  let data; try{data=connLoad();}catch{return sendJson(req,res,500,{error:'Kho dữ liệu chưa mở được.'});}
  const w=wfState(data);
  if(normalizeCurrentLeaves(w))connSave();
  if(req.method==='GET'){
    /* v106: màn Đóng góp chỉ lấy improvements, không kéo workflow full. */
    if(url.searchParams.get('part')==='improvements'){
      const pub=wfPublic(w,user,data);
      return sendJson(req,res,200,{ok:true,improvements:pub.improvements||[]});
    }
    return sendJson(req,res,200,wfPublic(w,user,data));
  }
  if(req.method!=='POST')return sendJson(req,res,405,{error:'Method not allowed'});
  let body; try{body=await readBody(req, 256 * 1024);}catch(e){return sendJson(req,res,400,{error:e.message});}
  const act=String(body.action||'');
  req.__rt={kind:'workflow',action:act,dept:user.dept,
    collection:String(body.collection||'').slice(0,40)};
  const now=new Date().toISOString();
  const fail=(st,msg)=>sendJson(req,res,st,{ok:false,error:msg});
  if(act==='order-create'){
    if(!wfCan(user,['sale','shopee']))return fail(403,'Chỉ Sale/Admin tạo đơn trong chuỗi này.');
    const cust=String(body.customer||'').trim();
    if(!cust)return fail(400,'Thiếu tên khách hàng.');
    const clientId=String(body.id||'').slice(0,40);
    if(clientId&&w.orders.some(x=>x.id===clientId)){
      const exist=w.orders.find(x=>x.id===clientId);
      if(exist.createdBy!==user.name&&!isAdminLike(user))
        return fail(409,'Mã đơn này đã thuộc người tạo khác.');
      /* v35: idempotent chỉ OK khi đã bền, không trả OK trên bản
         ghi còn trong bộ nhớ chờ debounce. */
      try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được đơn vào Neon: '+e.message);}
      return sendJson(req,res,200,{ok:true,idempotent:true,order:exist,...wfPublic(w,user,data)});
    }
    const id=clientId||('DH-'+String(++w.seq.order).padStart(4,'0'));
    const o={id,customer:cust,phone:String(body.phone||'').slice(0,30),
      address:String(body.address||'').slice(0,200),
      items:String(body.items||'').slice(0,300),
      cod:Math.max(0,Number(body.cod||0)||0),state:WF_ORDER_STATES.includes(body.state)?body.state:'MỚI',ship:String(body.ship||'').slice(0,80),
      createdBy:user.name,createdAt:now,history:[{at:now,actor:user.name,dept:user.dept,to:'MỚI'}]};
    w.orders.unshift(o); w.orders=w.orders.slice(0,1000);
    wfLog(w,user,'order-create','Tạo đơn '+id,cust+' · COD '+o.cod);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,201,{ok:true,order:o,...wfPublic(w,user,data)});
  }
  if(act==='order-assign'){
    if(!wfCan(user,['vandon']))return fail(403,'Chỉ Vận đơn/Admin gán ship.');
    const ids=Array.isArray(body.ids)?body.ids.map(x=>String(x)).slice(0,100):[String(body.id||'')];
    const ship=String(body.ship||'').trim().slice(0,80);
    if(!ship)return fail(400,'Thiếu ship được gán.');
    let n=0;
    for(const oid of ids){const o=w.orders.find(x=>x.id===oid);if(!o)continue;
      o.ship=ship;o.history.push({at:now,actor:user.name,dept:user.dept,to:o.state,reason:'Gán ship '+ship});n++;}
    if(!n)return fail(404,'Không thấy đơn để gán ship.');
    wfLog(w,user,'order-assign','Gán ship '+ship,n+' đơn');
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,200,{ok:true,assigned:n,...wfPublic(w,user,data)});
  }
  if(act==='order-transition'){
    const o=w.orders.find(x=>x.id===String(body.id||''));
    if(!o)return fail(404,'Không thấy đơn này (có thể đã bị xóa).');
    const step=(WF_ORDER_NEXT[o.state]||[]).find(x=>x.to===String(body.to||''));
    if(!step)return fail(409,'Đơn đang ở '+o.state+', không chuyển thẳng sang '+String(body.to||'')+' được.');
    if(!wfCan(user,step.depts))return fail(403,'Bước "'+step.label+'" thuộc bộ phận: '+step.depts.join(', ')+'.');
    if(step.reason&&!String(body.reason||'').trim())return fail(400,'Bước này bắt buộc ghi lý do.');
    if(o.state==='CHỜ CHUYỂN HÀNG')o.ship=String(body.ship||user.name).slice(0,80);
    o.state=step.to;
    o.history.push({at:now,actor:user.name,dept:user.dept,to:step.to,reason:String(body.reason||'').slice(0,200)});
    wfLog(w,user,'order-transition',step.label+' · '+o.id,'Sang '+step.to);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,200,{ok:true,order:o,...wfPublic(w,user,data)});
  }
  if(act==='weigh-create'){
    if(!wfCan(user,['sale']))return fail(403,'Chỉ Sale/Admin tạo phiếu cân.');
    const items=String(body.items||'').trim();
    if(!items)return fail(400,'Thiếu sản phẩm cần cân.');
    const clientId=String(body.id||'').slice(0,40);
    if(clientId&&w.weigh.some(x=>x.id===clientId)){
      const exist=w.weigh.find(x=>x.id===clientId);
      if(exist.createdBy!==user.name&&!isAdminLike(user))
        return fail(409,'Mã phiếu cân này đã thuộc người tạo khác.');
      try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được phiếu cân vào Neon: '+e.message);}
      return sendJson(req,res,200,{ok:true,idempotent:true,ticket:exist,...wfPublic(w,user,data)});
    }
    const id=clientId||('PC-'+String(++w.seq.weigh).padStart(4,'0'));
    const lines=Array.isArray(body.lines)?body.lines.slice(0,50).map(l=>({
      prod:String(l.prod||'').slice(0,160),note:String(l.note||'').slice(0,200),
      st:String(l.st||'cho').slice(0,20),kg:l.kg==null?'':String(l.kg).slice(0,20),
      khoBy:String(l.khoBy||'').slice(0,80),order:String(l.order||'').slice(0,40),
      recall:Math.max(0,Number(l.recall||0)||0),takenBy:String(l.takenBy||'').slice(0,80)})):[];
    const t={id,items,lines,note:String(body.note||'').slice(0,200),state:'CHỜ CÂN',
      kg:null,createdBy:user.name,weighedBy:'',createdAt:now,
      history:[{at:now,actor:user.name,to:'CHỜ CÂN'}]};
    w.weigh.unshift(t); wfLog(w,user,'weigh-create','Tạo phiếu cân '+id,items);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,201,{ok:true,ticket:t,...wfPublic(w,user,data)});
  }
  if(act==='weigh-done'){
    if(!wfCan(user,['kho']))return fail(403,'Chỉ Kho/Admin xác nhận cân.');
    const t=w.weigh.find(x=>x.id===String(body.id||''));
    if(!t)return fail(404,'Không thấy phiếu cân này.');
    if(t.state!=='CHỜ CÂN'&&!(Array.isArray(body.lines)&&body.lines.length))
      return fail(409,'Phiếu đã ở trạng thái '+t.state+'.');
    const kg=Number(body.kg);
    if(!(kg>0))return fail(400,'Nhập số kg cân thực tế lớn hơn 0.');
    t.kg=Math.round(kg*100)/100; t.state='ĐÃ CÂN'; t.weighedBy=user.name;
    if(Array.isArray(body.lines)&&body.lines.length)t.lines=body.lines.slice(0,50).map(l=>({
      prod:String(l.prod||'').slice(0,160),note:String(l.note||'').slice(0,200),
      st:String(l.st||'da-can').slice(0,20),kg:l.kg==null?String(t.kg):String(l.kg).slice(0,20),
      khoBy:String(l.khoBy||user.name).slice(0,80),order:String(l.order||'').slice(0,40),
      recall:Math.max(0,Number(l.recall||0)||0),takenBy:String(l.takenBy||'').slice(0,80)}));
    t.history.push({at:now,actor:user.name,to:'ĐÃ CÂN',kg:t.kg});
    wfLog(w,user,'weigh-done','Kho cân xong '+t.id,t.kg+' kg');
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,200,{ok:true,ticket:t,...wfPublic(w,user,data)});
  }
  if(act==='schedule-register'){
    /* v98 KHẨN (June): lịch nhân viên đăng kí xong tải lại về cũ.
       Gốc: bấm ngày trên lịch chỉ đổi state trình duyệt, không
       gọi lưu; snapshot dùng chung lại bị cắt/ghi đè toàn cục.
       Nay mỗi đăng kí ghi bản ghi riêng tại đây và chờ ghi bền
       Neon xác nhận mới đáp thành công. Nhân viên chỉ ghi cho
       chính mình; Admin-like sửa hộ mọi nhân sự. Khóa lịch:
       nhân viên thường bị chặn ở server (chốt cuối). */
    if(!isAdminLike(user)&&!schedulePolicy(data).open)return fail(403,'Đăng kí lịch đang khóa, liên hệ quản lí.');
    const rawEntries=Array.isArray(body.entries)&&body.entries.length
      ?body.entries.slice(0,62):[body];
    const entries=[];
    for(const b of rawEntries){
      const date=String(b.date||'').slice(0,10);
      const modeKey=['cty','online','parttime','partner','off'].includes(b.modeKey)?b.modeKey:'';
      const code=String(b.code||'').slice(0,10);
      const shift=String(b.shift||code||modeKey||'').slice(0,40);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!shift)
        return fail(400,'Thiếu ngày hoặc ca đăng kí.');
      /* v2.201226.3: ngày thật + không quá xa + ca trong danh sách chuẩn */
      const dt=new Date(date+'T00:00:00Z');
      if(isNaN(dt)||dt.toISOString().slice(0,10)!==date)
        return fail(400,'Ngày đăng kí lịch không hợp lệ.');
      const todayBkk=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      if(date>todayBkk.slice(0,8)+'31'&&date.slice(0,7)>todayBkk.slice(0,7))
        {const lim=new Date(Date.UTC(+todayBkk.slice(0,4),+todayBkk.slice(5,7)+1,0)).toISOString().slice(0,10);
         if(date>lim)return fail(400,'Chỉ đăng ký lịch tới hết tháng sau.');}
      if(code&&!['S','C','P','Đ','OFF','NGHI'].includes(code.toUpperCase()))
        return fail(400,'Mã ca đăng kí không hợp lệ.');
      const name=isAdminLike(user)
        ?String(b.name||user.name).trim().slice(0,80):user.name;
      if(!name)return fail(400,'Thiếu tên nhân viên đăng kí lịch.');
      if(!isAdminLike(user)&&b.name&&String(b.name).trim()!==user.name)
        return fail(403,'Nhân viên chỉ đăng kí lịch cho chính mình.');
      entries.push({name,
        dept:isAdminLike(user)?String(b.dept||user.dept).slice(0,30):user.dept,
        date,shift,code,modeKey,
        form:String(b.form||'Tại công ty').slice(0,40),
        mode:String(b.mode||b.form||'').slice(0,40),
        hours:String(b.hours||'').slice(0,30)});
    }
    /* June 20/12/2026: mỗi người nghỉ 1 ngày/tuần (Thứ 2–Chủ nhật)
       không cần đơn; từ ngày nghỉ thứ 2 phải có đơn xin phép đang
       chờ duyệt/đã duyệt bao phủ đúng ngày. Admin sửa hộ được. */
    if(!isAdminLike(user)){
      const isRest=e=>e.modeKey==='off'||['P','Đ','OFF','NGHI'].includes(String(e.code||'').toUpperCase())
        ||/^(off|nghỉ|nghi)/i.test(String(e.shift||''));
      const mondayOf=iso=>{const d=new Date(iso+'T12:00:00Z');
        const dow=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-dow);
        return d.toISOString().slice(0,10);};
      const addD=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');
        d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
      const covered=(name,date)=>(w.leaves||[]).some(x=>!x.deleted
        &&x.name===name&&['CHỜ DUYỆT','ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(String(x.state||'').toUpperCase())
        &&String(x.from||'')<=date&&date<=String(x.to||x.from||''));
      const byPersonWeek=new Map();
      const seed=(name,date)=>{const k=name+'|'+mondayOf(date);
        if(!byPersonWeek.has(k))byPersonWeek.set(k,new Set());
        byPersonWeek.get(k).add(date);};
      for(const x of (w.schedule||[])){
        if(!x||x.deleted||!/^\d{4}-\d{2}-\d{2}$/.test(String(x.date||'')))continue;
        if(entries.some(e=>e.name===x.name&&e.date===x.date))continue;
        if(isRest(x))seed(x.name,x.date);
      }
      for(const e of entries){
        if(!isRest(e))continue;
        const k=e.name+'|'+mondayOf(e.date);
        const set=byPersonWeek.get(k)||new Set();
        if(set.size>=1&&!set.has(e.date)&&!covered(e.name,e.date)){
          const mon=mondayOf(e.date);
          return fail(403,'Nghỉ ngày thứ 2 trong tuần '+mon.split('-').reverse().join('/')
            +'–'+addD(mon,6).split('-').reverse().join('/')
            +' cần viết đơn xin phép trước. Nghỉ 1 ngày/tuần không cần đơn.');
        }
        seed(e.name,e.date);
      }
    }
    const saved=[];
    for(const e of entries){
      const old=w.schedule.find(x=>x.name===e.name&&x.date===e.date&&(!x.dept||x.dept===e.dept));
      const rec={id:old?old.id:crypto.randomUUID(),...e,
        at:now,updatedBy:user.name,source:'schedule-register'};
      w.schedule=w.schedule.filter(x=>!(x.name===e.name&&x.date===e.date&&(!x.dept||x.dept===e.dept)));
      w.schedule.unshift(rec); saved.push(rec);
    }
    w.schedule=w.schedule.slice(0,5000);
    /* Đăng kí trực tiếp ngày nghỉ đầu tiên trong tuần cũng tự ghi
       nhận như đơn 1 ngày: lịch + chấm công + lương cùng một bản
       ghi, không chờ duyệt. Ngày thứ hai đã bị chặn ở trên nếu
       nhân viên tự đăng kí và chưa có đơn xin phép. */
    for(const e of saved){
      const rest=e.modeKey==='off'||['P','Đ','OFF','NGHI'].includes(String(e.code||'').toUpperCase())
        ||/^(off|nghỉ|nghi)/i.test(String(e.shift||''));
      if(!rest)continue;
      const covered=(w.leaves||[]).some(x=>x&&!x.deleted&&hrSamePerson(x,e)
        &&['CHỜ DUYỆT','ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(x.state)
        &&String(x.from||'')<=e.date&&e.date<=String(x.to||x.from||''));
      if(covered)continue;
      const rec={id:'DT-'+String(++w.seq.leave).padStart(4,'0'),
        staffId:'',name:e.name,dept:e.dept,from:e.date,to:e.date,days:1,
        reason:'Đăng kí nghỉ 1 ngày/tuần trên lịch',
        type:String(e.code||'').toUpperCase()==='Đ'?'dotxuat':'phep',
        donTuId:'',title:'Nghỉ 1 ngày/tuần '+e.date,
        detail:'Đăng kí nghỉ 1 ngày/tuần trên lịch',state:'CHỜ DUYỆT',
        createdBy:user.name,createdAt:now,decidedBy:'',decidedAt:'',
        decisionReason:'',applied:[],source:'schedule-register',
        deleted:false,history:[{at:now,actor:user.name,
          action:'schedule-register',detail:'Đăng kí ngày nghỉ trên lịch'}]};
      const earlier=(w.leaves||[]).filter(x=>x.state==='CHỜ DUYỆT');
      if(leaveAutoEligible(w,rec,earlier)){
        w.leaves.unshift(rec);autoRecordLeave(w,rec,now);
      }
    }
    wfLog(w,user,'schedule-register',
      'Đăng kí lịch '+saved.map(x=>x.date).slice(0,3).join(', '),
      saved.map(x=>x.name+' · '+(x.code||x.shift)).slice(0,3).join(' · '));
    try{await connSaveAndWait();}
    catch(e){return fail(503,'Chưa ghi bền được lịch vào Neon: '+e.message);}
    /* v2.201226.13 slim: client dang ki lich khong can wfPublic
       (records+payload snapshot rat lon) trong moi dap ghi. */
    if(body.slim)return sendJson(req,res,201,{ok:true,record:saved[0]||null,
      records:saved,durable:CONN_DURABLE&&connDurableReady,
      summary:wfSummary(w)});
    return sendJson(req,res,201,{ok:true,record:saved[0]||null,records:saved,
      durable:CONN_DURABLE&&connDurableReady,...wfPublic(w,user,data)});
  }
  if(act==='attendance'){
    const type=body.type==='out'?'out':'in';
    const rec={id:crypto.randomUUID(),name:user.name,dept:user.dept,type,at:now,
      note:String(body.note||'').slice(0,120)};
    w.attendance.unshift(rec); w.attendance=w.attendance.slice(0,2000);
    wfLog(w,user,'attendance',type==='in'?'Vào ca':'Ra ca',now);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,201,{ok:true,record:rec,...wfPublic(w,user,data)});
  }
  /* ----- HCNS thật v20: ghi chỉ HCNS/Admin (Giám đốc xem), xóa
     bắt buộc confirm:true, mọi thao tác nhật ký + lưu kho bền.
     leave-create: nhân viên tự gửi cho mình, HCNS/Admin gửi hộ;
     leave-decide: <3 ngày HCNS/Admin, >=3 ngày Giám đốc, không
     tự duyệt đơn của mình. ----- */
  const HR_ACTIONS=['staff-upsert','staff-delete','contract-upsert','contract-delete',
    'payroll-upsert','payroll-delete','payroll-close','default-mode-set',
    'leave-create','leave-decide','leave-delete'];
  if(HR_ACTIONS.includes(act)){
    const bad=(st,msg)=>{const e=new Error(msg);e.status=st;throw e;};
    /* v35: Giám đốc KHÔNG ghi HCNS (isAdminLike gồm director từng
       lọt hrWrite) — chỉ HCNS/Admin thật; Giám đốc vẫn duyệt nghỉ
       từ 3 ngày ở leave-decide riêng. */
    const hrWrite=HR_WRITE_DEPTS.includes(user.dept)||isTrueAdmin(user);
    const needWrite=()=>{if(!hrWrite)bad(403,'Chỉ HCNS/Admin ghi dữ liệu nhân sự. Giám đốc chỉ xem.');};
    const needConfirm=what=>{
      if(body.confirm!==true)bad(400,what+' cần xác nhận trước (confirm:true).');
    };
    const touch=(rec,action,detail)=>{
      rec.updatedBy=user.name; rec.updatedAt=now;
      rec.history=Array.isArray(rec.history)?rec.history:[];
      rec.history.push({at:now,actor:user.name,dept:user.dept,action,detail:String(detail||'').slice(0,300)});
      rec.history=rec.history.slice(-50);
    };
    const deleteRecord=async(list,label,match,defer)=>{
      needConfirm('Xóa '+label);
      let rec=hrFindRecord(list,body)||list.find(x=>match&&match(x));
      if(!rec){
        rec={id:hrCleanText(body.id,80)||crypto.randomUUID(),
          staffId:hrCleanText(body.staffId,80),name:hrCleanText(body.name,120),
          dept:hrCleanText(body.dept,60),period:body.period?hrCleanPeriod(body.period):'',
          source:'workflow',createdBy:user.name,createdAt:now,history:[]};
        list.unshift(rec);
      }
      rec.deleted=true; rec.deletedBy=user.name; rec.deletedAt=now;
      rec.deleteReason=hrCleanText(body.reason,300);
      touch(rec,act,rec.deleteReason);
      wfLog(w,user,act,'Xóa '+label+' '+(rec.name||rec.id),rec.deleteReason);
      if(defer)return rec;
      try{await connSaveAndWait();}
      catch(e){return fail(503,'Chưa ghi bền được xóa '+label+' vào Neon: '+e.message);}
      return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
    };
    try{
      hrRejectSensitive(body);
      if(act==='staff-upsert'||act==='staff-delete'){
        needWrite();
        if(act==='staff-delete'||body.delete===true){
          needConfirm('Xóa nhân sự');
          const targetName=hrCleanText(body.name,120);
          const targetDept=hrCleanText(body.dept,60);
          const targetId=staffSourceIdOf(body)
            ||hrCleanText(body.id||body.staffId,80);
          if(!targetName||!targetDept)
            bad(400,'Thiếu tên hoặc bộ phận nhân sự cần xóa.');
          if((user.id&&targetId&&String(user.id)===targetId)
             ||(hrNormKey(user.name)===hrNormKey(targetName)
               &&canonicalDeptKey(user.dept)===canonicalDeptKey(targetDept)))
            bad(400,'Không tự xóa tài khoản đang đăng nhập.');
          const cur=hrFindRecord(w.staff,{id:targetId})
            ||w.staff.find(x=>!x.deleted&&hrSamePerson(x,{...body,id:targetId}))
            ||{id:targetId,name:targetName,dept:targetDept,
               sourceId:staffSourceIdOf(body),legacyId:staffSourceIdOf(body),
               role:hrCleanText(body.role,80),phone:hrCleanText(body.phone,30)};
          const reason=hrCleanText(body.reason,300)
            ||'Xóa nhân viên theo xác nhận Admin/HCNS';
          let backend=null, backendError='';
          const sess=getSession(req);
          if(sess&&sess.rec&&sess.rec.token){
            try{
              const up=await upstream(req,'POST','/api/staff/delete-soft',{
                id:staffSourceIdOf(body)||'',name:targetName,
                dept:staffDeptLabel(targetDept),boPhan:staffDeptLabel(targetDept),
                role:hrCleanText(body.role,80),phone:hrCleanText(body.phone,30),
                reason,confirm:true},sess.rec.token);
              if(up.status>=200&&up.status<300)backend=up.json;
              else if(up.status===409)bad(409,String(up.json&&up.json.error
                ||'Có dòng nhân sự trùng, chưa xác định đúng dòng để xóa.'));
              else backendError=String(up.json&&up.json.error||('Backend cũ trả '+up.status));
            }catch(e){
              if(e&&e.status===409)throw e;
              backendError=String(e&&e.message||e);
            }
          }
          let neon=null;
          if(!backend||!(backend.hardDeleted||backend.softDeleted)){
            neon=await neonStaffWrite('delete',cur,
              {...body,id:targetId,__actor:user.name,reason});
          }
          const workflowFound=w.staff.some(x=>!x.deleted
            &&hrSamePerson(x,{...body,id:targetId}));
          if(!(backend&&(backend.hardDeleted||backend.softDeleted))
             &&!(neon&&(neon.hardDeleted||neon.softDeleted))
             &&!workflowFound)
            bad(404,'Không thấy đúng dòng nhân sự này trong database để xóa. Tải lại Nhân sự rồi thử lại.');
          /* v47: giữ hồ sơ workflow, chuyển Đã nghỉ; chỉ tài khoản
             đăng nhập bị xóa ở backend/Neon phía trên. */
          let rec=w.staff.find(x=>hrSamePerson(x,{...body,id:targetId}));
          if(!rec){rec={id:targetId,name:targetName,dept:targetDept,
            sourceId:staffSourceIdOf(body),legacyId:staffSourceIdOf(body),
            role:hrCleanText(body.role,80),phone:hrCleanText(body.phone,30),
            history:[]};w.staff.unshift(rec);}
          rec.status='Đã nghỉ';rec.employmentStatus='Đã nghỉ';
          rec.active=false;rec.resignedAt=now;rec.resignedBy=user.name;
          rec.resignReason=reason;delete rec.deleted;
          touch(rec,'staff-delete',reason);
          wfLog(w,user,'staff-delete',
            'Nhân viên Đã nghỉ '+targetName,
            staffDeptLabel(targetDept)+' · '+reason+' · giữ hồ sơ/lịch sử, xóa tài khoản đăng nhập');
          connAudit(user,'Nhân viên Đã nghỉ',null,
            targetName+' · '+staffDeptLabel(targetDept)+' · '+reason);
          const storage=await connSaveAndWait();
          legacyStaffCache={at:0,rows:null};
          clearDataCache();
          return sendJson(req,res,200,{ok:true,resigned:true,hardDeleted:false,softDeleted:true,status:'Đã nghỉ',
            record:rec,backend,backendError:backendError||undefined,
            neon,storage,...wfPublic(w,user,data)});
        }
        const wantedSourceId=staffSourceIdOf(body);
        let rec=(wantedSourceId&&w.staff.find(x=>!x.deleted
            &&staffSourceIdOf(x)===wantedSourceId))
          ||hrFindRecord(w.staff,body)
          ||w.staff.find(x=>!x.deleted&&body.origName
            &&hrSamePerson(x,{name:body.origName,
              dept:body.origDept||body.dept}))
          ||w.staff.find(x=>!x.deleted&&body.name
            &&hrSamePerson(x,body));
        const created=!rec;
        if(created){
          if(!hrCleanText(body.name,120))bad(400,'Thiếu tên nhân sự.');
          rec={id:wantedSourceId||hrCleanText(body.id||body.staffId,80)
              ||'NV-'+String(++w.seq.staff).padStart(4,'0'),
            sourceId:wantedSourceId,legacyId:wantedSourceId,
            source:'workflow',createdBy:user.name,createdAt:now,history:[]};
        }
        const fields={};
        const put=(key,value)=>{fields[key]=value;};
        if(hrBodyHas(body,['name']))put('name',hrCleanText(body.name,120));
        if(hrBodyHas(body,['dept']))put('dept',canonicalDeptKey(hrCleanText(body.dept,60)));
        if(hrBodyHas(body,['role']))put('role',hrCleanText(body.role,80));
        if(hrBodyHas(body,['status','employmentStatus']))
          put('status',hrCleanText(hrBodyPick(body,['status','employmentStatus']),60));
        if(hrBodyHas(body,['phone']))put('phone',hrCleanText(body.phone,30));
        if(hrBodyHas(body,['dob']))put('dob',hrCleanDate(body.dob,'Ngày sinh'));
        if(hrBodyHas(body,['address']))put('address',hrCleanText(body.address,240));
        if(hrBodyHas(body,['gmail','email'])){
          const gmail=hrCleanText(hrBodyPick(body,['gmail','email']),120).toLowerCase();
          if(gmail&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(gmail))bad(400,'Gmail chưa đúng dạng.');
          put('gmail',gmail);
        }
        if(hrBodyHas(body,['startDate','joined'])){
          const d=hrCleanDate(hrBodyPick(body,['startDate','joined']),'Ngày vào làm');
          put('startDate',d); put('joined',d);
        }
        if(hrBodyHas(body,['form','workForm','mode','defaultMode'])){
          const form=hrModeNorm(hrBodyPick(body,['form','workForm','mode','defaultMode']));
          put('form',form); put('workForm',form);
        }
        if(hrBodyHas(body,['workTime']))put('workTime',hrCleanText(body.workTime,60));
        if(hrBodyHas(body,['baseSalary','base']))
          put('baseSalary',hrCleanNum(hrBodyPick(body,['baseSalary','base']),'Lương cơ bản'));
        if(hrBodyHas(body,['contractType']))put('contractType',hrCleanText(body.contractType,80));
        if(hrBodyHas(body,['contractEnd','endDate']))
          put('contractEnd',hrCleanDate(hrBodyPick(body,['contractEnd','endDate']),'Ngày hết hạn hợp đồng'));
        if(hrBodyHas(body,['doc']))put('doc',hrCleanText(body.doc,240));
        if(hrBodyHas(body,['docDue']))put('docDue',hrCleanDate(body.docDue,'Hạn bổ sung hồ sơ'));
        if(hrBodyHas(body,['pinStatus']))
          put('pinStatus',hrStatusText(body.pinStatus,'Đã đặt','Chưa đặt'));
        if(hrBodyHas(body,['keyStatus']))
          put('keyStatus',hrStatusText(body.keyStatus,'Đã cài','Chưa cài'));
        if(!fields.name&&!rec.name)bad(400,'Thiếu tên nhân sự.');
        const recWrite={...rec,...fields,staffId:rec.id,deleted:false};
        /* v44 tạo lần đầu tự có mã đăng nhập: ưu tiên backend cũ tạo/
           cấp PIN để kiểm trùng cả PIN băm scrypt + mã hóa hai chiều
           + nạp state đăng nhập ngay. Backend không nhận (quyền/bộ
           phận lạ) thì neonStaffWrite dự phòng tự cấp PIN mã hóa. */
        let backendPin=null, backendSaved=null;
        const sess=getSession(req);
        if(!sess||!sess.rec||!sess.rec.token)
          bad(401,'Phiên đã hết hạn, nhập PIN để đăng nhập lại.');
        const listUp=await upstream(req,'GET','/api/staff',null,sess.rec.token);
        if(listUp.status!==200||!listUp.json
            ||!Array.isArray(listUp.json.staff))
          bad(listUp.status||502,String(listUp.json&&listUp.json.error
            ||'Chưa đọc được danh sách nhân sự để lưu đúng dòng.'));
        const list=listUp.json.staff.filter(x=>!x.deleted
          &&!/đã xóa|deleted/i.test(String(x.status||'')));
        const deptLabel=staffDeptLabel(recWrite.dept||body.dept);
        const origDeptLabel=staffDeptLabel(body.origDept||body.dept);
        let candidates=wantedSourceId
          ?list.filter(x=>String(x.id||'')===wantedSourceId)
          :list.filter(x=>hrNormKey(x.name)
              ===hrNormKey(body.origName||recWrite.name)
              &&canonicalDeptKey(x.boPhan||x.dept)
                ===canonicalDeptKey(body.origName?origDeptLabel:deptLabel));
        if(!wantedSourceId&&candidates.length>1){
          const narrowed=candidates.filter(x=>
            (!body.origRole||String(x.role||'')===String(body.origRole))
            &&(!body.phone||String(x.phone||'')===String(body.phone)));
          if(narrowed.length)candidates=narrowed;
        }
        if(candidates.length>1)
          bad(409,'Có '+candidates.length+' dòng trùng '
            +(body.origName||recWrite.name)+' · '+origDeptLabel
            +' nhưng chưa có mã nguồn để sửa đúng dòng. Chưa sửa dòng nào.');
        const found=candidates[0]||null;
        const active=!staffStatusIsInactive(recWrite.status||'');
        if(found&&found.id){
          recWrite.legacyId=found.id; recWrite.sourceId=found.id;
          if(!recWrite.id||/^NV-/.test(recWrite.id))recWrite.id=found.id;
          recWrite.staffId=recWrite.id;
          const pinMissing=/chưa|chua/i.test(String(found.pinStatus||''));
          for(let attempt=0;attempt<8&&!backendSaved;attempt++){
            const cand=pinMissing?generateStaffPin(null):'';
            const payload={id:found.id,name:recWrite.name,
              boPhan:deptLabel,role:recWrite.role||'',
              active,phone:recWrite.phone||''};
            if(cand)payload.pin=cand;
            const up=await upstream(req,'POST','/api/staff',payload,
              sess.rec.token);
            if(up.status>=200&&up.status<300){
              backendSaved=(up.json&&up.json.staff)||{...found,
                name:recWrite.name,boPhan:deptLabel,dept:recWrite.dept,
                role:recWrite.role||'',active,phone:recWrite.phone||''};
              backendPin={legacyId:found.id,sourceId:found.id,
                pinAutoIssued:!!cand,
                storedPin:cand||''};
            }else if(cand&&/đã có người dùng|da co nguoi dung/i
                .test(String(up.json&&up.json.error||'')))continue;
            else bad(up.status||502,String(up.json&&up.json.error
              ||'Chưa lưu được bộ phận/vai trò vào nguồn đăng nhập.'));
          }
          if(!backendSaved)
            bad(409,'Chưa cấp được mã đăng nhập không trùng, thử lưu lại.');
        }else{
          if(body.origName||wantedSourceId)
            bad(404,'Không thấy đúng dòng nhân sự cũ để sửa. Tải lại Nhân sự rồi thử lại.');
          for(let attempt=0;attempt<8&&!backendSaved;attempt++){
            const cand=generateStaffPin(null);
            const up=await upstream(req,'POST','/api/staff',
              {name:recWrite.name,boPhan:deptLabel,
               role:recWrite.role||'',pin:cand,active,
               phone:recWrite.phone||''},sess.rec.token);
            if(up.status>=200&&up.status<300){
              backendSaved=(up.json&&up.json.staff)||null;
              if(!backendSaved||!backendSaved.id){
                const list2Up=await upstream(req,'GET','/api/staff',null,
                  sess.rec.token);
                const list2=list2Up.json&&Array.isArray(list2Up.json.staff)
                  ?list2Up.json.staff:[];
                backendSaved=list2.find(x=>
                  hrNormKey(x.name)===hrNormKey(recWrite.name)
                  &&canonicalDeptKey(x.boPhan||x.dept)
                    ===canonicalDeptKey(deptLabel))||null;
              }
              backendPin={legacyId:backendSaved&&backendSaved.id||'',
                sourceId:backendSaved&&backendSaved.id||'',
                pinAutoIssued:true,storedPin:cand};
            }else if(/đã có người dùng|da co nguoi dung/i
                .test(String(up.json&&up.json.error||'')))continue;
            else bad(up.status||502,String(up.json&&up.json.error
              ||'Chưa tạo được nhân sự trong nguồn đăng nhập.'));
          }
          if(!backendSaved)
            bad(409,'Chưa cấp được mã đăng nhập không trùng, thử lưu lại.');
        }
        /* v43 ghi thật Neon Nhân viên + chờ hộp bền, lỗi thì báo
           đích danh thay vì toast thành công giả. */
        const neon=await neonStaffWrite('upsert',recWrite,
          {...body,__storedPin:backendPin&&backendPin.storedPin||''});
        const linkedId=(backendSaved&&backendSaved.id)
          ||(neon&&neon.legacyId)||(backendPin&&backendPin.legacyId)||'';
        if(linkedId){recWrite.legacyId=linkedId;recWrite.sourceId=linkedId;
          if(!recWrite.id||/^NV-/.test(recWrite.id))recWrite.id=linkedId;
          recWrite.staffId=recWrite.id;}
        recWrite.pinStatus=(neon&&neon.pinStatus)
          ||(backendPin?'Đã đặt':(recWrite.pinStatus||'Chưa đặt'));
        recWrite.pinAutoIssued=!!((neon&&neon.pinAutoIssued)
          ||(backendPin&&backendPin.pinAutoIssued));
        if(neon&&backendPin)neon.pinAutoIssued=recWrite.pinAutoIssued;
        Object.assign(rec,recWrite);
        if(created)w.staff.unshift(rec);
        /* Bỏ bản ghi workflow trùng cùng mã nguồn/dòng cũ để bảng
           không hiện hai bộ phận cho cùng một người sau khi chuyển. */
        w.staff=w.staff.filter(x=>x===rec||x.deleted
          ||!(linkedId&&staffSourceIdOf(x)===linkedId));
        touch(rec,act,Object.keys(fields).join(', '));
        wfLog(w,user,act,((body.origName||wantedSourceId)
            ?'Sửa nhân sự ':'Thêm nhân sự ')+rec.name,
          [staffDeptLabel(rec.dept),rec.role,
           neon?'Neon Nhân viên':'hộp bền workflow']
            .filter(Boolean).join(' · '));
        const storage=await connSaveAndWait();
        legacyStaffCache={at:0,rows:null};
        clearDataCache();
        if(linkedId){
          for(const [hash,cached] of tokenUserCache)
            if(cached&&cached.user&&String(cached.user.id)===linkedId)
              tokenUserCache.delete(hash);
        }
        return sendJson(req,res,(!body.origName&&!wantedSourceId)?201:200,
          {ok:true,record:rec,backend:backendSaved,neon,storage,
           ...wfPublic(w,user,data)});
      }
      if(act==='contract-upsert'||act==='contract-delete'){
        needWrite();
        if(act==='contract-delete'||body.delete===true)
          return deleteRecord(w.contracts,'hợp đồng',x=>hrSamePerson(x,body)
            &&(!body.startDate||x.startDate===hrDateOnly(body.startDate)));
        const startDate=hrBodyHas(body,['startDate'])
          ?hrCleanDate(body.startDate,'Ngày bắt đầu hợp đồng'):'';
        let rec=hrFindRecord(w.contracts,body)
          ||w.contracts.find(x=>startDate&&hrSamePerson(x,body)&&x.startDate===startDate);
        const created=!rec;
        if(created&&!hrCleanText(body.name,120)&&!hrCleanText(body.staffId,80))
          bad(400,'Thiếu nhân sự của hợp đồng (name hoặc staffId).');
        /* v35: validate toàn bộ fields TRƯỚC khi unshift/gán — lỗi
           ngày/lương không để lại bản ghi ma trong bộ nhớ rồi bị
           ghi bền ở thao tác kế tiếp. */
        const fields={};
        if(hrBodyHas(body,['staffId']))fields.staffId=hrCleanText(body.staffId,80);
        if(hrBodyHas(body,['name']))fields.name=hrCleanText(body.name,120);
        if(hrBodyHas(body,['dept']))fields.dept=hrCleanText(body.dept,60);
        if(hrBodyHas(body,['role']))fields.role=hrCleanText(body.role,80);
        if(hrBodyHas(body,['contractType','type'])){
          fields.contractType=hrCleanText(hrBodyPick(body,['contractType','type']),80);
          fields.type=fields.contractType;
        }
        if(startDate)fields.startDate=startDate;
        if(hrBodyHas(body,['endDate','contractEnd'])){
          fields.endDate=hrCleanDate(hrBodyPick(body,['endDate','contractEnd']),'Ngày hết hạn hợp đồng');
          fields.contractEnd=fields.endDate;
        }
        if(hrBodyHas(body,['baseSalary','base']))
          fields.baseSalary=hrCleanNum(hrBodyPick(body,['baseSalary','base']),'Lương cơ bản');
        if(hrBodyHas(body,['doc']))fields.doc=hrCleanText(body.doc,240);
        if(hrBodyHas(body,['docDue']))fields.docDue=hrCleanDate(body.docDue,'Hạn bổ sung hồ sơ');
        if(hrBodyHas(body,['status']))fields.status=hrCleanText(body.status,60);
        if(hrBodyHas(body,['note']))fields.note=hrCleanText(body.note,300);
        const effStart=fields.startDate||(rec&&rec.startDate)||'';
        const effEnd=fields.endDate||(rec&&rec.endDate)||'';
        if(effStart&&effEnd&&effEnd<effStart)
          bad(400,'Ngày hết hạn hợp đồng trước ngày bắt đầu.');
        if(created){
          rec={id:hrCleanText(body.id,80)
              ||'HD-'+String(++w.seq.contract).padStart(4,'0'),
            source:'workflow',createdBy:user.name,createdAt:now,history:[]};
          w.contracts.unshift(rec);
        }
        Object.assign(rec,fields,{deleted:false});
        if(rec.endDate)rec.contractEnd=rec.endDate;
        touch(rec,act,Object.keys(fields).join(', '));
        wfLog(w,user,act,(created?'Thêm hợp đồng ':'Sửa hợp đồng ')+(rec.name||rec.id),
          [rec.contractType,rec.endDate].filter(Boolean).join(' · '));
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được hợp đồng vào Neon: '+e.message);}
        return sendJson(req,res,created&&!body.id?201:200,{ok:true,record:rec,...wfPublic(w,user,data)});
      }
      if(act==='payroll-upsert'||act==='payroll-delete'||act==='payroll-close'){
        needWrite();
        let period='';
        if(body.period)period=hrCleanPeriod(body.period);
        else if(act==='payroll-delete'){
          const found=hrFindRecord(w.payroll,body);
          if(found)period=found.period;
        }
        if(!period)bad(400,'Thiếu kỳ lương (period dạng YYYY-MM).');
        const per=w.payrollPeriods[period];
        if(act==='payroll-close'){
          if(body.reopen===true){
            if(!hrCleanText(body.reason,300))bad(400,'Mở lại kỳ lương bắt buộc ghi lý do.');
            if(!per||!per.locked)bad(409,'Kỳ '+period+' chưa chốt, không mở lại được.');
            per.locked=false; per.reopenedBy=user.name; per.reopenedAt=now;
            per.reopenReason=hrCleanText(body.reason,300);
            per.history=Array.isArray(per.history)?per.history:[];
            per.history.push({at:now,actor:user.name,action:'payroll-reopen',detail:per.reopenReason});
            wfLog(w,user,act,'Mở lại kỳ lương '+period,per.reopenReason);
          }else{
            needConfirm('Chốt kỳ lương '+period);
            if(per&&per.locked)bad(409,'Kỳ '+period+' đã chốt.');
            w.payrollPeriods[period]={period,locked:true,closedBy:user.name,
              closedAt:now,note:hrCleanText(body.note,300),
              history:[...((per&&per.history)||[]),
                {at:now,actor:user.name,action:'payroll-close',detail:hrCleanText(body.note,300)}]};
            wfLog(w,user,act,'Chốt kỳ lương '+period,hrCleanText(body.note,300));
          }
          try{await connSaveAndWait();}
          catch(e){return fail(503,'Chưa ghi bền được chốt/mở kỳ lương vào Neon: '+e.message);}
          return sendJson(req,res,200,{ok:true,record:w.payrollPeriods[period],
            ...wfPublic(w,user,data)});
        }
        if(per&&per.locked)
          bad(409,'Kỳ '+period+' đã chốt, khóa sửa/xóa. Mở lại kèm lý do trước.');
        if(act==='payroll-delete'||body.delete===true)
          return deleteRecord(w.payroll,'dòng lương',
            x=>x.period===period&&hrSamePerson(x,body));
        let rec=hrFindRecord(w.payroll,body)
          ||w.payroll.find(x=>x.period===period&&hrSamePerson(x,body));
        const created=!rec;
        if(created&&!hrCleanText(body.name,120)&&!hrCleanText(body.staffId,80))
          bad(400,'Thiếu nhân sự của dòng lương (name hoặc staffId).');
        /* v35: validate số lương trước khi unshift/gán. */
        const fields={period};
        if(hrBodyHas(body,['staffId']))fields.staffId=hrCleanText(body.staffId,80);
        if(hrBodyHas(body,['name']))fields.name=hrCleanText(body.name,120);
        if(hrBodyHas(body,['dept']))fields.dept=hrCleanText(body.dept,60);
        if(hrBodyHas(body,['role']))fields.role=hrCleanText(body.role,80);
        for(const k of ['days','hours','ot','leave','missing','lunchH',
            'kpi','mgr','allow','advance','bhxh','fine'])
          if(hrBodyHas(body,[k]))fields[k]=hrCleanNum(body[k],k);
        if(hrBodyHas(body,['base','baseSalary'])){
          fields.base=hrCleanNum(hrBodyPick(body,['base','baseSalary']),'Lương cơ bản');
          fields.baseSalary=fields.base;
        }
        if(fields.kpi!=null)fields.bonus=fields.kpi;
        else if(hrBodyHas(body,['bonus']))fields.bonus=hrCleanNum(body.bonus,'Thưởng');
        /* total không gửi thì để null (chưa tính), không tự bịa công thức. */
        fields.total=hrBodyHas(body,['total'])?hrCleanNum(body.total,'Tổng lương'):null;
        if(hrBodyHas(body,['status']))fields.status=hrCleanText(body.status,60);
        if(created){
          rec={id:hrCleanText(body.id,80)
              ||'BL-'+String(++w.seq.payroll).padStart(4,'0'),
            period,source:'workflow',createdBy:user.name,createdAt:now,history:[]};
          w.payroll.unshift(rec);
        }
        Object.assign(rec,fields,{deleted:false,locked:false,
          status:fields.status||rec.status||'Chưa chi',
          editedBy:user.name,editedAt:now});
        rec.state=rec.status;
        touch(rec,act,Object.keys(fields).join(', '));
        wfLog(w,user,act,(created?'Thêm dòng lương ':'Sửa dòng lương ')
          +(rec.name||rec.id)+' kỳ '+period,
          rec.total==null?'Chưa tính tổng':'Tổng '+rec.total);
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được dòng lương vào Neon: '+e.message);}
        return sendJson(req,res,created&&!body.id?201:200,{ok:true,record:rec,...wfPublic(w,user,data)});
      }
      if(act==='default-mode-set'){
        needWrite();
        const modes=hrDefaultModes(data);
        const staffId=hrCleanText(body.staffId||body.id,80);
        const name=hrCleanText(body.name,120), dept=hrCleanText(body.dept,60);
        if(!staffId&&!name)bad(400,'Thiếu nhân sự (staffId hoặc name).');
        const key=staffId?'id:'+staffId:hrNormKey(dept)+'|'+hrNormKey(name);
        if(body.delete===true){
          needConfirm('Xóa hình thức mặc định');
          const old=modes[key]||null; delete modes[key];
          wfLog(w,user,act,'Xóa hình thức mặc định '+(name||staffId),'');
          try{await connSaveAndWait();}
          catch(e){return fail(503,'Chưa ghi bền được hình thức mặc định vào Neon: '+e.message);}
          return sendJson(req,res,200,{ok:true,record:old,...wfPublic(w,user,data)});
        }
        const mode=hrModeNorm(hrBodyPick(body,['mode','form','workForm','defaultMode']));
        const rec={key,staffId,name,dept,mode,form:mode,
          workTime:hrCleanText(body.workTime,60),
          updatedBy:user.name,updatedAt:now};
        modes[key]=rec;
        wfLog(w,user,act,'Đặt hình thức mặc định '+(name||staffId),
          mode+(rec.workTime?' · '+rec.workTime:''));
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được hình thức mặc định vào Neon: '+e.message);}
        return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
      }
      if(act==='leave-create'){
        const name=hrCleanText(body.name,120)||user.name;
        if(name!==user.name&&!hrWrite)
          bad(403,'Chỉ HCNS/Admin gửi đơn nghỉ hộ người khác.');
        const from=hrCleanDate(hrBodyPick(body,['from','fromDate','startDate']),'Ngày bắt đầu nghỉ');
        const to=hrCleanDate(hrBodyPick(body,['to','toDate','endDate']),'Ngày kết thúc nghỉ')||from;
        if(!from)bad(400,'Thiếu ngày bắt đầu nghỉ (from).');
        if(to<from)bad(400,'Ngày kết thúc nghỉ trước ngày bắt đầu.');
        const reason=hrCleanText(hrBodyPick(body,['reason','detail','title']),500);
        if(!reason)bad(400,'Thiếu lý do nghỉ.');
        const days=hrDaysInclusive(from,to);
        if(!(days>0)||days>366)bad(400,'Số ngày nghỉ chưa hợp lệ.');
        const suppliedId=hrCleanText(body.id,80);
        const existing=w.leaves.find(x=>!x.deleted
          &&((suppliedId&&String(x.id)===suppliedId)
            ||(x.name===name&&x.from===from&&x.to===to
              &&['CHỜ DUYỆT','ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(x.state))));
        if(existing){
          if(existing.name!==user.name&&existing.createdBy!==user.name&&!hrWrite)
            bad(409,'Đơn nghỉ này đã thuộc người khác.');
          try{await connSaveAndWait();}
          catch(e){return fail(503,'Chưa ghi bền được đơn nghỉ vào Neon: '+e.message);}
          return sendJson(req,res,200,{ok:true,idempotent:true,
            autoRecorded:existing.state==='ĐÃ GHI NHẬN',
            record:hrLeavePublic(existing),...wfPublic(w,user,data)});
        }
        const id=suppliedId&&!/[^\w.-]/.test(suppliedId)
          ?suppliedId:'DT-'+String(++w.seq.leave).padStart(4,'0');
        const type=body.type==='dotxuat'?'dotxuat':'phep';
        const rec={id,staffId:hrCleanText(body.staffId,80),name,
          dept:hrCleanText(body.dept,60)||user.dept,from,to,days,reason,type,
          donTuId:hrCleanText(body.donTuId,80),
          title:hrCleanText(body.title,200)||((type==='dotxuat'?'Nghỉ đột xuất ':'Nghỉ phép ')+from+(to!==from?' – '+to:'')),
          detail:reason,state:'CHỜ DUYỆT',createdBy:user.name,
          createdAt:now,decidedBy:'',decidedAt:'',decisionReason:'',
          applied:[],source:'workflow',deleted:false,
          history:[{at:now,actor:user.name,action:act,detail:reason}]};
        const earlierPending=(w.leaves||[]).filter(x=>x.state==='CHỜ DUYỆT');
        w.leaves.unshift(rec);
        /* Ngày nghỉ đầu tiên trong tuần tự ghi nhận ngay, không
           tạo hàng chờ duyệt. Ngày thứ hai/từ 2 ngày giữ CHỜ DUYỆT
           để xin phép đúng luật. */
        const autoRecorded=leaveAutoEligible(w,rec,earlierPending);
        if(autoRecorded)autoRecordLeave(w,rec,now);
        else wfLog(w,user,act,'Gửi đơn nghỉ '+id,name+' · '+from+' – '+to+' · '+days+' ngày');
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được đơn nghỉ vào Neon: '+e.message);}
        return sendJson(req,res,201,{ok:true,autoRecorded,
          message:autoRecorded?'Nghỉ 1 ngày/tuần đã tự ghi nhận, không cần duyệt.'
            :'Đơn nghỉ ngày thứ hai/từ 2 ngày đang chờ xin phép.',
          record:hrLeavePublic(rec),...wfPublic(w,user,data)});
      }
      if(act==='leave-decide'){
        /* v2.201226.30: đơn gốc có thể nằm ở bảng Neon hr.leave,
           chưa từng vào workflow (client cũ không gọi API này).
           Nhận đủ thông tin đơn từ màn duyệt và upsert bản ghi
           workflow thắng dòng Neon cùng id/người/ngày khi đọc lại.
           Quyết định + lịch + lương ghi cùng một lượt bền. */
        let rec=w.leaves.find(x=>String(x.id)===String(body.id||'')&&!x.deleted)
          ||w.leaves.find(x=>!x.deleted&&body.name&&x.name===hrCleanText(body.name,120)
            &&x.from===hrCleanDate(body.from,'Ngày bắt đầu nghỉ')
            &&x.to===(hrCleanDate(body.to,'Ngày kết thúc nghỉ')
              ||hrCleanDate(body.from,'Ngày bắt đầu nghỉ')));
        const approve=body.approve===true
          ||/^(approve|approved|duyet|đã duyệt)$/i.test(hrCleanText(body.decision,40));
        if(!rec){
          const name=hrCleanText(body.name,120);
          const from=hrCleanDate(body.from,'Ngày bắt đầu nghỉ');
          const to=hrCleanDate(body.to,'Ngày kết thúc nghỉ')||from;
          if(!name||!from)bad(404,'Không thấy đơn nghỉ này.');
          if(to<from)bad(400,'Ngày kết thúc nghỉ trước ngày bắt đầu.');
          const suppliedId=hrCleanText(body.id,80);
          rec={id:suppliedId&&!/[^\w.-]/.test(suppliedId)
              ?suppliedId:'DT-'+String(++w.seq.leave).padStart(4,'0'),
            staffId:hrCleanText(body.staffId,80),name,
            dept:hrCleanText(body.dept,60),
            from,to,days:hrDaysInclusive(from,to),
            reason:hrCleanText(body.leaveReason||body.detail,500),
            type:body.type==='dotxuat'?'dotxuat':'phep',
            donTuId:hrCleanText(body.donTuId,80),
            title:'',detail:hrCleanText(body.leaveReason||body.detail,500),
            state:'CHỜ DUYỆT',createdBy:name,createdAt:now,
            decidedBy:'',decidedAt:'',decisionReason:'',applied:[],
            source:'workflow-decide',deleted:false,
            history:[{at:now,actor:name,action:'leave-create',
              detail:hrCleanText(body.leaveReason||body.detail,500)}]};
          /* v35: chưa unshift — validate quyền/lý do xong mới ghi,
             lỗi không để lại đơn ma trong workflow. */
          rec.__candidate=true;
        }
        const permLevels=(systemSettings(data).permissions||{}).levels||{};
        const deptManager=permLevels[user.name]==='Quản lí bộ phận'
          &&canonicalDeptKey(rec.dept)===canonicalDeptKey(user.dept);
        const canDecideLeave=hrWrite||isDirectorUser(user)||deptManager;
        if(rec.state==='ĐÃ GHI NHẬN'){
          if(approve){
            if(rec.name!==user.name&&!canDecideLeave)
              bad(403,'Không có quyền xem quyết định đơn nghỉ này.');
            try{await connSaveAndWait();}
            catch(e){return fail(503,'Chưa ghi bền được quyết định nghỉ vào Neon: '+e.message);}
            return sendJson(req,res,200,{ok:true,idempotent:true,
              autoRecorded:true,record:hrLeavePublic(rec),...wfPublic(w,user,data)});
          }
          bad(409,'Nghỉ 1 ngày/tuần đã tự ghi nhận, không cần duyệt/từ chối.');
        }
        if(rec.state!=='CHỜ DUYỆT'){
          const want=approve?'ĐÃ DUYỆT':'TỪ CHỐI';
          if(rec.state===want){
            if(rec.name!==user.name&&!canDecideLeave)
              bad(403,'Không có quyền xem quyết định đơn nghỉ này.');
            try{await connSaveAndWait();}
            catch(e){return fail(503,'Chưa ghi bền được quyết định nghỉ vào Neon: '+e.message);}
            return sendJson(req,res,200,{ok:true,idempotent:true,
              record:hrLeavePublic(rec),...wfPublic(w,user,data)});
          }
          bad(409,'Đơn đã ở trạng thái '+rec.state+'.');
        }
        if(rec.name===user.name)
          bad(403,'Không tự duyệt đơn nghỉ của mình.');
        const days=hrDaysInclusive(rec.from,rec.to||rec.from)
          ||Number(rec.days)||0;
        if(!(days>0)||days>366)bad(400,'Số ngày nghỉ chưa hợp lệ.');
        if(days>=3&&!(isDirectorUser(user)||user.dept==='hcns'||isTrueAdmin(user)))
          bad(403,'Nghỉ từ 3 ngày: Giám đốc/HCNS/Admin duyệt.');
        if(days<3&&!hrWrite&&!deptManager)
          bad(403,'Chỉ HCNS/Admin hoặc Quản lí bộ phận duyệt đơn nghỉ dưới 3 ngày.');
        if(!approve&&!hrCleanText(body.reason,300))
          bad(400,'Từ chối bắt buộc ghi lý do.');
        /* Validate xong mới mutate. */
        if(rec.__candidate){delete rec.__candidate;w.leaves.unshift(rec);}
        rec.days=days;
        if(body.type==='dotxuat'||body.type==='phep')rec.type=body.type;
        if(!rec.type)rec.type='phep';
        if(body.leaveReason&&!rec.reason)
          rec.reason=hrCleanText(body.leaveReason,500);
        rec.state=approve?'ĐÃ DUYỆT':'TỪ CHỐI';
        rec.decidedBy=user.name; rec.decidedAt=now;
        rec.decisionReason=hrCleanText(body.reason,300);
        rec.reason=rec.reason||rec.detail||'';
        const code=rec.type==='dotxuat'?'Đ':'P';
        const shift=rec.type==='dotxuat'?'Nghỉ đột xuất':'Nghỉ phép';
        const dates=[];
        for(let i=0;i<days;i++)
          dates.push(new Date(Date.parse(rec.from+'T00:00:00Z')
            +i*86400000).toISOString().slice(0,10));
        if(approve){
          applyLeaveRecord(w,rec,user.name,now,'Đã duyệt');
        }else{
          /* Từ chối: gỡ lịch nghỉ tạm do chính đơn này tạo/giữ,
             trả ô lịch cũ nếu đã chụp; không đụng lịch nghỉ của
             đơn khác còn chờ/đã duyệt cùng ngày. */
          for(const date of dates){
            const covered=w.leaves.some(x=>x!==rec&&!x.deleted
              &&x.name===rec.name
              &&['CHỜ DUYỆT','ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(x.state)
              &&String(x.from||'')<=date
              &&date<=String(x.to||x.from||''));
            if(covered)continue;
            const tagged=w.schedule.find(x=>x.leaveId===rec.id
              &&x.date===date);
            const tentative=w.schedule.find(x=>x.name===rec.name
              &&x.date===date&&(x.modeKey==='off'
                ||['P','Đ','NGHI'].includes(String(x.code||'').toUpperCase())));
            const prior=(rec.appliedSchedule||[])
              .find(x=>x.date===date);
            if(tagged||tentative){
              w.schedule=w.schedule.filter(x=>x!==tagged&&x!==tentative);
              if(prior&&prior.prior)w.schedule.unshift({...prior.prior});
            }
          }
          rec.applied=['Lịch nghỉ không áp dụng vì đơn bị từ chối'];
        }
        touch(rec,act,rec.decisionReason);
        wfLog(w,user,act,(approve?'Duyệt đơn nghỉ ':'Từ chối đơn nghỉ ')+rec.id,
          (rec.name||'')+' · '+days+' ngày · lịch/chấm công/lương đã cập nhật');
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được quyết định nghỉ vào Neon: '+e.message);}
        return sendJson(req,res,200,{ok:true,record:hrLeavePublic(rec),...wfPublic(w,user,data)});
      }
      if(act==='leave-delete'){
        const rec=w.leaves.find(x=>String(x.id)===String(body.id||''));
        if(rec&&!hrWrite&&rec.createdBy!==user.name)
          bad(403,'Chỉ HCNS/Admin hoặc người gửi xóa đơn nghỉ.');
        if(!rec&&!hrWrite)bad(404,'Không thấy đơn nghỉ này.');
        return deleteRecord(w.leaves,'đơn nghỉ',x=>String(x.id)===String(body.id||''));
      }
    }catch(e){
      return fail(e.status||(/ghi bền|Neon|kho file/i.test(String(e.message||''))?503:400),
        e.message||'Chưa thực hiện được.');
    }
  }
  if(act==='record-upsert'||act==='record-delete'){
    const collection=String(body.collection||'state').slice(0,80);
    const screen=String(body.screen||'').slice(0,80);
    const key=collection==='shared-state'?'shared:state'
      :String(body.key||(user.dept+':'+screen+':'+collection)).slice(0,160);
    let rec=w.records.find(x=>x.key===key&&!x.deleted);
    /* v2.201226.35: làm sạch KHÔNG cắt im lặng — vượt trần (mảng
       >500, object >300 khóa, chuỗi >4000, sâu >8; map lịch
       >3000 ô) thì báo lỗi rõ 413, không lưu bản đã cắt rồi OK. */
    const SCHED_MAP_KEYS=['calModes','wsCalModes','calRegistered',
      'wsCalRegistered','shiftTimes','saleShiftCodes','workForms',
      'scheduleWeek','codPaid'];
    const clean=(v,depth,keyName,flag)=>{
      if(depth>8){flag.truncated=true;return null;}
      if(Array.isArray(v)){
        if(v.length>500)flag.truncated=true;
        return v.slice(0,500).map(x=>clean(x,depth+1,'',flag));
      }
      if(v&&typeof v==='object'){
        const out={};
        const entries=Object.entries(v);
        const cap=SCHED_MAP_KEYS.includes(keyName)?3000:300;
        if(entries.length>cap)flag.truncated=true;
        for(const [k,val] of entries.slice(0,cap)){
          if(/pin|password|passwd|secret|token|hash|credential|api[_-]?key|pos[_-]?key|keylast/i.test(k)
             &&!/status/i.test(k))continue;
          out[String(k).slice(0,80)]=clean(val,depth+1,k,flag);
        }
        return out;
      }
      if(typeof v==='string'){
        if(v.startsWith('data:image/'))return '';
        if(v.length>4000)flag.truncated=true;
        return v.slice(0,4000);
      }
      if(typeof v==='number')return Number.isFinite(v)?v:0;
      if(typeof v==='boolean'||v==null)return v;
      return String(v).slice(0,1000);
    };
    const sameJson=(a,b)=>JSON.stringify(a===undefined?null:a)
      ===JSON.stringify(b===undefined?null:b);
    if(act==='record-delete'){
      if(body.confirm!==true)return fail(400,'Xóa bản ghi cần xác nhận trước.');
      if(collection==='shared-state'&&!isTrueAdmin(user))
        return fail(403,'Chỉ Admin xóa dữ liệu dùng chung hệ thống.');
      if(rec&&collection!=='shared-state'
          &&!(isTrueAdmin(user)||rec.dept===user.dept
            ||(user.dept==='hcns'&&/hr|nhan|luong|nghi|hop-dong/.test(collection))))
        return fail(403,'Không có quyền xóa bản ghi của bộ phận khác.');
      if(rec){
        rec.deleted=true;rec.deletedBy=user.name;rec.deletedAt=now;
        wfLog(w,user,act,'Xóa bản ghi '+collection,screen);
        req.__rt={kind:'workflow',action:act,dept:user.dept,collection,
          sharedKeys:collection==='shared-state'
            ?Object.keys((rec.payload&&rec.payload.state)||{}):[]};
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được xóa bản ghi vào Neon: '+e.message);}
      }
      return sendJson(req,res,200,{ok:true,record:rec||null,...wfPublic(w,user,data)});
    }
    /* ----- Bản ghi thường (không shared): đúng bộ phận, version
       chống ghi đè cũ, chờ bền. Giám đốc không ghi bộ phận khác. */
    if(collection!=='shared-state'){
      if(rec&&!(isTrueAdmin(user)||rec.dept===user.dept
          ||(user.dept==='hcns'&&/hr|nhan|luong|nghi|hop-dong/.test(collection))))
        return fail(403,'Không có quyền sửa bản ghi của bộ phận khác.');
      const flag={truncated:false};
      const payload=clean(body.payload||{},0,'',flag);
      if(flag.truncated||JSON.stringify(payload).length>180000)
        return fail(413,'Dữ liệu quá lớn hoặc quá sâu, chưa lưu được — không cắt bớt im lặng.');
      if(rec&&body.baseVersion!=null
          &&Number(body.baseVersion)<Number(rec.version||0)
          &&!sameJson(payload,rec.payload))
        return sendJson(req,res,409,{ok:false,code:'STALE_VERSION',
          error:'Bản ghi đã có người sửa mới hơn, tải lại rồi sửa tiếp.',
          record:rec,version:rec.version||0});
      if(!rec){
        rec={id:'BG-'+String(++w.seq.record).padStart(4,'0'),key,
          dept:user.dept,screen,collection,createdBy:user.name,
          createdAt:now,history:[],version:0};
        w.records.unshift(rec);
      }
      rec.payload=payload;rec.kind=String(body.kind||'').slice(0,80);
      rec.fields=clean(body.fields||{},0,'',{truncated:false});
      rec.updatedBy=user.name;rec.updatedAt=now;rec.deleted=false;
      rec.version=Number(rec.version||0)+1;
      rec.history=Array.isArray(rec.history)?rec.history:[];
      rec.history.push({at:now,actor:user.name,dept:user.dept,
        action:rec.kind||act,detail:String(body.label||collection).slice(0,200)});
      rec.history=rec.history.slice(-50);
      w.records=w.records.slice(0,1000);
      wfLog(w,user,act,String(body.label||'Lưu '+collection).slice(0,200),
        [user.dept,screen,collection].filter(Boolean).join(' · '));
      try{await connSaveAndWait();}
      catch(e){return fail(503,'Chưa ghi bền được bản ghi vào Neon: '+e.message);}
      if(body.slim)return sendJson(req,res,200,{ok:true,
        record:{id:rec.id,key:rec.key,updatedAt:rec.updatedAt},
        version:rec.version,summary:wfSummary(w)});
      return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
    }
    /* ----- shared-state v35: PATCH theo khóa đã đổi -----
       Client cũ gửi toàn snapshot bị từ chối 409 (tải lại app):
       snapshot toàn cục last-writer-wins là gốc ghi đè tài chính/
       MKT/Shopee của bộ phận khác. Mỗi khóa: chủ sở hữu + version
       chống bản cũ; map lịch/COD patch từng ô + chủ ô; xóa rỗng
       là giá trị thật thắng bản cũ; khóa bị từ chối trả giá trị
       máy chủ để client hoàn đúng khóa đó, khóa khác vẫn lưu. */
    if(body.patchVersion!==2||!body.patch||typeof body.patch!=='object')
      return sendJson(req,res,409,{ok:false,code:'PATCH_REQUIRED',
        error:'App đang chạy bản cũ lưu toàn snapshot. Tải lại app rồi thao tác lại để không ghi đè dữ liệu bộ phận khác.'});
    const patchShared=(body.patch.shared&&typeof body.patch.shared==='object')
      ?body.patch.shared:{};
    const patchCells=(body.patch.sharedCells&&typeof body.patch.sharedCells==='object')
      ?body.patch.sharedCells:{};
    const patchPrivate=(body.patch.private&&typeof body.patch.private==='object')
      ?body.patch.private:{};
    const baseShared=(body.baseVersions&&body.baseVersions.shared)||{};
    const basePrivate=(body.baseVersions&&body.baseVersions.private)||{};
    if(JSON.stringify(body.patch).length>180000)
      return fail(413,'Phần dữ liệu thay đổi quá lớn, chưa lưu được — không cắt bớt im lặng.');
    /* Làm sạch + kiểm trần TOÀN BỘ patch trước khi mutate bất kỳ
       khóa nào: một khóa quá lớn không để lại nửa lượt patch. */
    const cleanedShared={},cleanedCells={},cleanedPrivate={};
    for(const [k,v] of Object.entries(patchShared)){
      const flag={truncated:false};
      cleanedShared[k]=clean(v,0,k,flag);
      if(flag.truncated)
        return fail(413,'Khóa '+k+' quá lớn/quá sâu, chưa lưu được — không cắt bớt im lặng.');
    }
    for(const [k,rawCell] of Object.entries(patchCells)){
      const set0=(rawCell&&rawCell.set&&typeof rawCell.set==='object')
        ?rawCell.set:{};
      const set={};
      for(const [cell,v] of Object.entries(set0)){
        const flag={truncated:false};
        set[cell]=clean(v,0,'',flag);
        if(flag.truncated)
          return fail(413,'Ô '+cell+' của '+k+' quá lớn, chưa lưu được.');
      }
      cleanedCells[k]={set,del:Array.isArray(rawCell&&rawCell.del)
        ?rawCell.del:[]};
    }
    for(const [k,v] of Object.entries(patchPrivate)){
      const flag={truncated:false};
      cleanedPrivate[k]=clean(v,0,k,flag);
      if(flag.truncated)
        return fail(413,'Khóa riêng '+k+' quá lớn/quá sâu, chưa lưu được — không cắt bớt im lặng.');
    }
    const recWasNew=!rec;
    if(!rec){
      rec={id:'BG-'+String(++w.seq.record).padStart(4,'0'),key,
        dept:'admin',screen:'',collection,createdBy:user.name,
        createdAt:now,history:[],payload:{state:{}},
        keyVersions:{},keyMeta:{},cellMeta:{}};
      w.records.unshift(rec);
    }
    if(!rec.payload||typeof rec.payload!=='object')rec.payload={state:{}};
    if(!rec.payload.state||typeof rec.payload.state!=='object')
      rec.payload.state={};
    if(!rec.keyVersions||typeof rec.keyVersions!=='object'){
      rec.keyVersions={};
      for(const k of Object.keys(rec.payload.state))rec.keyVersions[k]=1;
    }
    if(!rec.keyMeta||typeof rec.keyMeta!=='object')rec.keyMeta={};
    if(!rec.cellMeta||typeof rec.cellMeta!=='object')rec.cellMeta={};
    const state0=rec.payload.state;
    const acceptedKeys=[],rejectedKeys=[];
    const permLevels=(systemSettings(data).permissions||{}).levels||{};
    const isDeptMgr=permLevels[user.name]==='Quản lí bộ phận';
    const scheduleLocked=!isAdminLike(user)&&!schedulePolicy(data).open;
    const SCHED_KEYS=['calModes','wsCalModes','calRegistered',
      'scheduleWeek','workForms','shiftTimes','saleShiftCodes',
      'otList','schedPending'];
    let scheduleBlocked=false;
    const rejectKey=(scope,k,reason,current,version,extra)=>{
      rejectedKeys.push({scope,key:k,reason,
        current:current===undefined?null:structuredClone(current),
        version:Number(version||0),...(extra||{})});
    };
    const cellOwnerName=(k,cell)=>{
      const parts=String(cell).split('|');
      if(['wsCalModes','wsCalRegistered'].includes(k))return parts[1]||'';
      return parts[0]||'';
    };
    const cellCanWrite=(k,cell)=>{
      if(isTrueAdmin(user)||user.dept==='hcns'||user.dept==='quantri'
          ||isDeptMgr)return true;
      if(k==='codPaid'&&['thungan','ketoan','ketoan-th','vandon']
          .includes(user.dept))return true;
      return cellOwnerName(k,cell)===user.name;
    };
    const itemOwnerOk=(k,incoming,current)=>{
      if(!['donTu','proposals','reminders','qtImprovements'].includes(k))
        return true;
      if(isTrueAdmin(user)||['hcns','giamdoc','quantri'].includes(user.dept))
        return true;
      if(!Array.isArray(incoming))return false;
      const idOf=x=>String((x&&(x.id||x.title))||'');
      const curMap=new Map((Array.isArray(current)?current:[])
        .map(x=>[idOf(x),x]));
      const seen=new Set();
      for(const item of incoming){
        const id=idOf(item);seen.add(id);
        const old=curMap.get(id);
        if(old&&sameJson(old,item))continue;
        const owner=item&&(item.who||item.by||item.createdBy||item.name);
        if(owner!==user.name)return false;
      }
      for(const [id,old] of curMap){
        if(seen.has(id))continue;
        const owner=old&&(old.who||old.by||old.createdBy||old.name);
        if(owner!==user.name)return false;
      }
      return true;
    };
    /* Khóa thường: patch nguyên khóa đã đổi. */
    for(const [k,rawVal] of Object.entries(patchShared)){
      const curVer=Number(rec.keyVersions[k]||0);
      if(!(k in SHARED_KEY_WRITE)){
        rejectKey('shared',k,'Khóa dùng chung chưa hỗ trợ hoặc chỉ Admin sửa cài đặt/menu/bộ phận.',
          state0[k],curVer);continue;
      }
      if(SCHED_KEYS.includes(k)&&scheduleLocked){
        scheduleBlocked=true;
        rejectKey('shared',k,'Đăng kí lịch đang khóa, liên hệ quản lí.',
          state0[k],curVer);continue;
      }
      if(!sharedKeyCanWrite(user,k)){
        rejectKey('shared',k,'Khóa '+k+' thuộc bộ phận khác, không ghi được.',
          state0[k],curVer);continue;
      }
      const val=cleanedShared[k];
      if(!itemOwnerOk(k,val,state0[k])){
        rejectKey('shared',k,'Chỉ sửa mục của chính mình trong '+k+'.',
          state0[k],curVer);continue;
      }
      const base=baseShared[k]==null?null:Number(baseShared[k]);
      if(sameJson(val,state0[k])){acceptedKeys.push(k);continue;}
      if(base==null||base<curVer){
        rejectKey('shared',k,'Dữ liệu '+k+' đã có bản mới hơn trên máy chủ.',
          state0[k],curVer);continue;
      }
      state0[k]=val; /* kể cả rỗng []/{}: xóa rỗng thắng */
      rec.keyVersions[k]=curVer+1;
      rec.keyMeta[k]={by:user.name,dept:user.dept,at:now};
      acceptedKeys.push(k);
    }
    /* Map lịch/COD: patch từng ô. */
    for(const [k,rawCell] of Object.entries(patchCells)){
      const curVer=Number(rec.keyVersions[k]||0);
      if(!SCHED_MAP_KEYS.includes(k)||!(k in SHARED_KEY_WRITE)){
        rejectKey('shared',k,'Khóa map chưa hỗ trợ.',state0[k],curVer);
        continue;
      }
      if(SCHED_KEYS.includes(k)&&scheduleLocked){
        scheduleBlocked=true;
        rejectKey('shared',k,'Đăng kí lịch đang khóa, liên hệ quản lí.',
          state0[k],curVer);continue;
      }
      if(!sharedKeyCanWrite(user,k)){
        rejectKey('shared',k,'Khóa '+k+' thuộc bộ phận khác, không ghi được.',
          state0[k],curVer);continue;
      }
      const set=cleanedCells[k].set;
      const del=cleanedCells[k].del;
      if(!state0[k]||typeof state0[k]!=='object'||Array.isArray(state0[k]))
        state0[k]={};
      if(!rec.cellMeta[k]||typeof rec.cellMeta[k]!=='object')
        rec.cellMeta[k]={};
      const base=baseShared[k]==null?null:Number(baseShared[k]);
      const badCells={},okCells=[];
      const tryCell=(cell,val,isDel)=>{
        if(!cellCanWrite(k,cell)){
          badCells[cell]={reason:'Chỉ sửa ô của chính mình.',
            current:state0[k][cell]===undefined?null:structuredClone(state0[k][cell])};
          return;
        }
        const meta=rec.cellMeta[k][cell];
        const cellVer=meta?Number(meta.v||0):0;
        const cur=state0[k][cell];
        if(isDel?cur===undefined:sameJson(val,cur)){okCells.push(cell);return;}
        if(base==null||base<cellVer){
          badCells[cell]={reason:'Ô này đã có bản mới hơn trên máy chủ.',
            current:cur===undefined?null:structuredClone(cur)};
          return;
        }
        if(isDel)delete state0[k][cell];else state0[k][cell]=val;
        rec.cellMeta[k][cell]={v:curVer+1,by:user.name,dept:user.dept,at:now};
        okCells.push(cell);
      };
      for(const [cell,val] of Object.entries(set).slice(0,3000))
        tryCell(String(cell).slice(0,160),val,false);
      for(const cell of del.slice(0,3000))
        tryCell(String(cell).slice(0,160),null,true);
      if(okCells.length){
        rec.keyVersions[k]=curVer+1;
        rec.keyMeta[k]={by:user.name,dept:user.dept,at:now};
        acceptedKeys.push(k);
      }
      if(Object.keys(badCells).length)
        rejectKey('shared',k,'Một số ô của '+k+' không ghi được.',
          state0[k],rec.keyVersions[k],{cells:badCells});
    }
    /* Phần riêng bộ phận: patch từng khóa, version riêng. */
    const privKey=user.dept+':'+screen+':state';
    let priv=w.records.find(x=>x.key===privKey&&!x.deleted);
    const privWasNew=!priv;
    const acceptedPrivate=[];
    if(Object.keys(patchPrivate).length){
      if(!priv){
        priv={id:'BG-'+String(++w.seq.record).padStart(4,'0'),key:privKey,
          dept:user.dept,screen,collection:'state',createdBy:user.name,
          createdAt:now,history:[],payload:{state:{}},keyVersions:{}};
        w.records.unshift(priv);
      }
      if(!priv.payload||typeof priv.payload!=='object')priv.payload={state:{}};
      if(!priv.payload.state||typeof priv.payload.state!=='object')
        priv.payload.state={};
      if(!priv.keyVersions||typeof priv.keyVersions!=='object'){
        priv.keyVersions={};
        for(const k of Object.keys(priv.payload.state))priv.keyVersions[k]=1;
      }
      for(const [k,rawVal] of Object.entries(patchPrivate)){
        const curVer=Number(priv.keyVersions[k]||0);
        if(['settings','departments','navLabels'].includes(k)
            &&!isTrueAdmin(user)){
          rejectKey('private',k,'Chỉ Admin sửa cài đặt/nhãn menu/bộ phận.',
            priv.payload.state[k],curVer);continue;
        }
        const val=cleanedPrivate[k];
        if(sameJson(val,priv.payload.state[k])){
          acceptedPrivate.push(k);continue;
        }
        const base=basePrivate[k]==null?null:Number(basePrivate[k]);
        if(base==null||base<curVer){
          rejectKey('private',k,'Dữ liệu '+k+' đã có bản mới hơn trên máy chủ.',
            priv.payload.state[k],curVer);continue;
        }
        priv.payload.state[k]=val;
        priv.keyVersions[k]=curVer+1;
        acceptedPrivate.push(k);
      }
      if(acceptedPrivate.length){
        priv.kind=String(body.kind||'').slice(0,80);
        priv.updatedBy=user.name;priv.updatedAt=now;priv.deleted=false;
      }
    }
    const changed=acceptedKeys.length||acceptedPrivate.length;
    if(!changed){
      if(recWasNew)w.records=w.records.filter(x=>x!==rec);
      if(privWasNew&&priv)w.records=w.records.filter(x=>x!==priv);
    }
    if(changed){
      rec.kind=String(body.kind||'').slice(0,80);
      rec.fields=clean(body.fields||{},0,'',{truncated:false});
      rec.updatedBy=user.name;rec.updatedAt=now;rec.deleted=false;
      rec.history=Array.isArray(rec.history)?rec.history:[];
      rec.history.push({at:now,actor:user.name,dept:user.dept,
        action:rec.kind||act,
        detail:(String(body.label||collection).slice(0,160)
          +' · khóa: '+[...acceptedKeys,...acceptedPrivate].join(','))
          .slice(0,300)});
      rec.history=rec.history.slice(-50);
      w.records=w.records.slice(0,1000);
      wfLog(w,user,act,String(body.label||'Lưu '+collection).slice(0,200),
        [user.dept,screen,'khóa '+[...acceptedKeys,...acceptedPrivate].join(',')]
          .filter(Boolean).join(' · '));
      req.__rt={kind:'workflow',action:act,dept:user.dept,collection,
        sharedKeys:acceptedKeys.slice()};
    }
    const sharedVersions={};
    for(const k of [...acceptedKeys,
        ...rejectedKeys.filter(x=>x.scope==='shared').map(x=>x.key)])
      sharedVersions[k]=Number(rec.keyVersions[k]||0);
    const privateVersions={};
    if(priv)for(const k of [...acceptedPrivate,
        ...rejectedKeys.filter(x=>x.scope==='private').map(x=>x.key)])
      privateVersions[k]=Number(priv.keyVersions[k]||0);
    const outBody={ok:true,
      record:{id:rec.id,key:rec.key,updatedAt:rec.updatedAt},
      acceptedKeys,acceptedPrivate,rejectedKeys,
      sharedVersions,privateVersions,
      scheduleBlocked,schedulePolicy:schedulePolicy(data),
      summary:wfSummary(w)};
    if(changed){
      try{await connSaveAndWait();}
      catch(e){
        return sendJson(req,res,503,{...outBody,ok:false,
          code:'DURABLE_PENDING',
          error:'Chưa ghi bền được vào Neon: '+e.message});
      }
    }
    /* Công tắc thiết bị explicit: chỉ lượt settings-save thật của
       Admin thật (giữ nguyên chốt v50), đọc từ patch private. */
    const snapSettings=patchPrivate.settings;
    if(snapSettings&&typeof snapSettings.deviceRegister==='boolean'
       &&isTrueAdmin(user)&&acceptedPrivate.includes('settings')){
      const sys=systemSettings(data);
      const explicit=Number(sys.security.devicePolicyUpdatedAt||0)>0;
      const explicitSave=String(body.kind||'')==='settings-save';
      if(explicitSave||(!explicit&&snapSettings.deviceRegister===false)){
        sys.security.deviceRegister=!!snapSettings.deviceRegister;
        sys.security.shipDeviceExempt=snapSettings.shipDeviceExempt!==false;
        sys.security.devicePolicyUpdatedAt=Date.now();
        try{await connSaveAndWait();}catch(e){
          return sendJson(req,res,503,{...outBody,ok:false,
            error:'Chưa ghi bền được công tắc thiết bị vào Neon: '+e.message});
        }
        await syncDevicePolicy(req,true,sys.security).catch(()=>null);
      }
    }
    if(!changed&&rejectedKeys.length)
      return sendJson(req,res,409,{...outBody,ok:false,
        code:'PATCH_REJECTED',
        error:rejectedKeys[0].reason});
    if(body.slim)return sendJson(req,res,200,outBody);
    return sendJson(req,res,200,{...outBody,...wfPublic(w,user,data)});
  }
  if(act==='improvement-create'||act==='improvement-decide'
     ||act==='improvement-delete'){
    const canDecide=isAdminLike(user)||['admin','giamdoc','quantri','hcns'].includes(user.dept)
      ||!!user.admin||!!user.director;
    const persistImprovement=async(rec)=>{
      let storage={durable:false,mode:'file-tam'};
      try{storage=await connSaveAndWait();}catch(e){return fail(503,e.message);}
      if(CONN_DURABLE&&connDurableReady){
        try{
          await durableQuery('CREATE TABLE IF NOT EXISTS vitot_improvements '
            +'(id text PRIMARY KEY, payload jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
          await durableQuery('INSERT INTO vitot_improvements (id,payload,updated_at) '
            +'VALUES ($1,$2::jsonb,now()) ON CONFLICT (id) DO UPDATE '
            +'SET payload=EXCLUDED.payload, updated_at=now()',
            [rec.id,JSON.stringify(rec)]);
        }catch(e){return fail(503,'Chưa ghi bền được đóng góp vào Neon: '+e.message);}
        storage={durable:true,mode:'neon',table:'vitot_improvements'};
      }
      return storage;
    };
    if(act==='improvement-create'){
      const title=String(body.title||'').trim();
      const detail=String(body.detail||'').trim();
      if(!title||!detail)return fail(400,'Điền tiêu đề và bất cập đang gặp.');
      const clientImpId=String(body.id||'').slice(0,40);
      if(clientImpId){
        const exist=w.improvements.find(x=>x.id===clientImpId&&!x.deleted);
        if(exist){
          if(exist.createdBy!==user.name&&!canDecide)
            return fail(409,'Mã đóng góp này đã thuộc người gửi khác.');
          const st0=await persistImprovement(exist);
          if(st0&&st0.error)return st0;
          return sendJson(req,res,200,{ok:true,idempotent:true,record:exist,...wfPublic(w,user,data),storage:st0});
        }
      }
      const rec={id:clientImpId||('DG-'+String(++w.seq.improvement).padStart(4,'0')),
        title:title.slice(0,200),
        category:String(body.category||'Khác').slice(0,60),
        detail:detail.slice(0,1000),
        impact:String(body.impact||'').slice(0,500),
        suggestion:String(body.suggestion||'').slice(0,1000),
        photoFileId:/^[\w-]{4,200}$/.test(String(body.photoFileId||'').trim())?String(body.photoFileId).trim():'',
        photoUrl:/^https:\/\/(drive|docs)\.google\.com\//.test(String(body.photoUrl||'').trim())?String(body.photoUrl).trim().slice(0,500):'',
        state:'CHỜ DUYỆT',createdBy:user.name,dept:user.dept,
        createdAt:now,decidedBy:'',reason:'',deleted:false,
        history:[{at:now,actor:user.name,action:'Gửi đóng góp'}]};
      w.improvements.unshift(rec); w.improvements=w.improvements.slice(0,1000);
      wfLog(w,user,act,'Gửi đóng góp cải tiến '+rec.id,rec.title);
      const storage=await persistImprovement(rec);
      if(storage&&storage.error)return storage;
      return sendJson(req,res,201,{ok:true,record:rec,...wfPublic(w,user,data),storage});
    }
    const rec=w.improvements.find(x=>x.id===String(body.id||'')&&!x.deleted);
    if(!rec)return fail(404,'Không thấy đóng góp này.');
    if(act==='improvement-delete'){
      if(body.confirm!==true)return fail(400,'Xóa đóng góp cần xác nhận trước.');
      if(!canDecide&&rec.createdBy!==user.name)
        return fail(403,'Chỉ người gửi hoặc Admin/HCNS/Quản trị xóa đóng góp.');
      rec.deleted=true;rec.deletedBy=user.name;rec.deletedAt=now;
      wfLog(w,user,act,'Xóa đóng góp '+rec.id,rec.title);
      const storage=await persistImprovement(rec);
      if(storage&&storage.error)return storage;
      return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data),storage});
    }
    if(!canDecide)return fail(403,'Chỉ Admin/Giám đốc/HCNS/Quản trị duyệt đóng góp.');
    const next=String(body.state||'');
    if(!['ĐANG XEM XÉT','ĐÃ DUYỆT','TỪ CHỐI','ĐÃ LÀM'].includes(next))
      return fail(400,'Trạng thái duyệt không hợp lệ.');
    if(next==='TỪ CHỐI'&&!String(body.reason||'').trim())
      return fail(400,'Từ chối bắt buộc ghi lý do.');
    rec.state=next;rec.decidedBy=user.name;rec.decidedAt=now;
    rec.reason=String(body.reason||'').slice(0,300);
    rec.history=Array.isArray(rec.history)?rec.history:[];
    rec.history.push({at:now,actor:user.name,action:next,detail:rec.reason});
    wfLog(w,user,act,'Đóng góp '+rec.id+' → '+next,rec.title);
    const storage=await persistImprovement(rec);
    if(storage&&storage.error)return storage;
    return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data),storage});
  }
  if(act==='proposal-create'){
    const title=String(body.title||'').trim();
    if(!title)return fail(400,'Thiếu nội dung đề xuất.');
    const money=Math.max(0,Number(body.money||0)||0);
    const clientId=String(body.id||'').slice(0,40);
    if(clientId){
      const exist=w.proposals.find(x=>x.id===clientId);
      if(exist){
        if(exist.createdBy!==user.name&&!isAdminLike(user))
          return fail(409,'Mã đề xuất này đã thuộc người gửi khác.');
        try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được đề xuất vào Neon: '+e.message);}
        return sendJson(req,res,200,{ok:true,idempotent:true,record:exist,...wfPublic(w,user,data)});
      }
    }
    const id=clientId||('DX-'+String(++w.seq.proposal).padStart(4,'0'));
    const rec={id,title:title.slice(0,200),detail:String(body.detail||'').slice(0,500),
      money,state:'CHỜ DUYỆT',createdBy:user.name,dept:user.dept,createdAt:now,
      preparedBy:'',decidedBy:'',reason:''};
    w.proposals.unshift(rec);
    wfLog(w,user,act,'Gửi đề xuất '+id,title);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,201,{ok:true,record:rec,...wfPublic(w,user,data)});
  }
  if(act==='proposal-prepare'){
    if(!isTrueAdmin(user)&&user.dept!=='hcns'&&user.dept!=='quantri')
      return fail(403,'Chỉ Admin/HCNS/Quản trị trình đề xuất.');
    const rec=w.proposals.find(x=>x.id===String(body.id||''));
    if(!rec)return fail(404,'Không thấy đề xuất này.');
    if(rec.state==='CHỜ GIÁM ĐỐC CHỐT'){
      try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được đề xuất vào Neon: '+e.message);}
      return sendJson(req,res,200,{ok:true,idempotent:true,record:rec,...wfPublic(w,user,data)});
    }
    if(rec.state!=='CHỜ DUYỆT')return fail(409,'Đề xuất đã ở trạng thái '+rec.state+'.');
    rec.state='CHỜ GIÁM ĐỐC CHỐT'; rec.preparedBy=user.name;
    rec.preparedAt=now;
    wfLog(w,user,act,'Trình Giám đốc chốt đề xuất '+rec.id,rec.title);
    try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được đề xuất vào Neon: '+e.message);}
    return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
  }
  if(act==='proposal-decide'){
    if(!wfCan(user,['hcns']))return fail(403,'Chỉ Admin/Giám đốc/HCNS phê duyệt.');
    const rec=w.proposals.find(x=>x.id===String(body.id||''));
    if(!rec)return fail(404,'Không thấy hồ sơ này.');
    const approve=body.approve===true;
    if(!['CHỜ DUYỆT','CHỜ GIÁM ĐỐC CHỐT'].includes(rec.state)){
      const want=approve?'ĐÃ DUYỆT':'TỪ CHỐI';
      if(rec.state===want){
        try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được quyết định đề xuất vào Neon: '+e.message);}
        return sendJson(req,res,200,{ok:true,idempotent:true,record:rec,...wfPublic(w,user,data)});
      }
      return fail(409,'Hồ sơ đã ở trạng thái '+rec.state+'.');
    }
    if(!approve&&!String(body.reason||'').trim())return fail(400,'Từ chối bắt buộc ghi lý do.');
    rec.state=approve?'ĐÃ DUYỆT':'TỪ CHỐI'; rec.decidedBy=user.name;
    rec.reason=String(body.reason||'').slice(0,200); rec.decidedAt=now;
    wfLog(w,user,act,(approve?'Duyệt ':'Từ chối ')+rec.id,rec.title);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
  }
  return fail(400,'Hành động workflow chưa hỗ trợ: '+act);
}
async function handleActions(req,res,url){
  const user=await wfAuth(req,res); if(!user)return;
  let data; try{data=connLoad();}catch{return sendJson(req,res,500,{error:'Kho dữ liệu chưa mở được.'});}
  const w=wfState(data);
  if(req.method==='GET')return sendJson(req,res,200,{ok:true,actions:w.actions.slice(0,200),summary:wfSummary(w)});
  if(req.method!=='POST')return sendJson(req,res,405,{error:'Method not allowed'});
  let body; try{body=await readBody(req);}catch(e){return sendJson(req,res,400,{error:e.message});}
  const kind=String(body.kind||'').slice(0,80), label=String(body.label||kind).slice(0,200);
  req.__rt={kind:'actions',action:kind,dept:user.dept};
  if(!kind)return sendJson(req,res,400,{ok:false,error:'Thiếu loại hành động.'});
  if(body.confirm!==true&&/del|xoa|huy|reject/i.test(kind))
    return sendJson(req,res,400,{ok:false,error:'Hành động xóa/hủy cần xác nhận trước.'});
  wfLog(w,user,kind,label,
    [body.dept,body.screen,body.arg,body.detail].filter(Boolean).join(' · ').slice(0,300));
  try{await connSaveAndWait();}
  catch(e){return sendJson(req,res,503,{ok:false,error:'Chưa ghi bền được hành động vào Neon: '+e.message});}
  return sendJson(req,res,201,{ok:true,record:w.actions[0],summary:wfSummary(w)});
}
/* Đo hoạt động hệ thống hôm nay (v1.191226.17): số thật cửa sổ
   hôm nay Asia/Bangkok từ POS đã kết nối + workflow server +
   lịch cập nhật Shopee + lỗi nguồn. Chỉ Admin/Giám đốc/Quản trị. */
function opsToday(data, datasets, sources) {
  const today = bangkokParts().dateKey;
  const isToday = iso => { try { return !!iso && bangkokParts(new Date(iso)).dateKey === today; } catch { return false; } };
  const w = wfState(data);
  const actionsToday = w.actions.filter(a => isToday(a.at));
  const byDept = {};
  for (const a of actionsToday) {
    const d = a.dept || 'khac';
    byDept[d] = (byDept[d] || 0) + 1;
  }
  const attToday = w.attendance.filter(a => isToday(a.at));
  const sch = getShopeeSchedule(data);
  const auditToday = (data.audit || []).filter(a => isToday(a.at));
  const auditErrors = auditToday.filter(a =>
    /lỗi|loi|thất bại|gián đoạn|không/i.test(String(a.action || '') + ' ' + String(a.detail || '')));
  const pos = datasets['pos.today'] || null;
  const hrAtt = datasets['hr.attendance'] || null;
  return {
    dateKey: today, timezone: 'Asia/Bangkok',
    pos: pos ? { revenue: pos.revenue, orders: pos.orders, cod: pos.cod,
      prepaid: pos.prepaid, moneyField: pos.moneyField,
      byShop: (pos.byShop || []).map(x => ({ name: x.name, ok: !!x.ok,
        orders: x.orders || 0, revenue: x.revenue || 0,
        error: x.ok ? '' : String(x.error || '').slice(0, 160) })) } : null,
    workflow: { actionsToday: actionsToday.length, byDept,
      ordersTotal: w.orders.length,
      ordersToday: w.orders.filter(o => isToday(o.createdAt)).length,
      summary: wfSummary(w) },
    attendance: { workflowToday: attToday.length,
      inToday: attToday.filter(a => a.type === 'in').length,
      outToday: attToday.filter(a => a.type === 'out').length,
      neonToday: hrAtt ? (hrAtt.today || 0) : null },
    shopee: { enabled: sch.enabled, time: sch.time,
      nextRunAt: nextShopeeRunAt(sch),
      lastRun: sch.lastRun ? { at: sch.lastRun.finishedAt || sch.lastRun.startedAt || null,
        ok: !!sch.lastRun.ok, status: sch.lastRun.status || '',
        message: String(sch.lastRun.message || '').slice(0, 240) } : null },
    sourceErrors: sources.filter(x => !x.ok).map(x =>
      ({ name: x.name, error: String(x.error || '').slice(0, 200) })),
    auditErrorsToday: auditErrors.slice(0, 10).map(a =>
      ({ at: a.at, action: a.action, name: a.name,
        detail: String(a.detail || '').slice(0, 160) }))
  };
}

/* ============================================================
   CÀI ĐẶT HỆ THỐNG THẬT (v1.191226.19)
   8 màn Cài đặt đúng form mẫu demo giao-dien-admin-vitot-xem-truoc:
   giá trị cấu hình lưu bền trong hộp mã hóa (data.settings.system),
   Admin sửa/lưu từng khối, Giám đốc chỉ xem 05 + tổng quan 04,
   02/03 khóa. Không đổ danh sách dữ liệu bộ phận khác vào màn
   cấu hình (chấm công không nằm trong Cấu hình nghiệp vụ).
   ============================================================ */
const SYSTEM_SETTINGS_DEFAULTS = {
  security:{blockForeignIp:true,ipDept_sale:false,ipDept_kho:false,
    ipDept_vandon:false,ipDept_ship:false,autoLogout:true,autoLogoutMins:30,
    sessionDays:60,pinThrottle:true,deviceRegister:true,shipDeviceExempt:true,
    ipAllowlist:[]},
  business:{units:["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"],
    stages:["Sơ chế","Cân","Đóng gói","Cấp đông"],norms:[],minStock:[],
    weighHoldMins:0,weighSpeaker:true,geminiKg:true,locGate:false,
    gpsPrimary:true,onlineCheckin:true,locPingMins:5,randomCheck:3,
    randomTimeoutMins:10,locRadiusM:500,instantUpdate:true,
    wifiRequire:false,wifiName:"VITOT-FOOD",wifiIp:"",otCapMonthHours:40,companyLat:"",companyLng:"",scheduleRegistrationOpen:true},
  data:{nightlyBackup:true,backupTime:"22:45",sheetMirror:true,drivePhotos:true},
  organization:{departments:[],staffAdditions:[]},
  permissions:{levels:{}}
};
function systemSettings(data){
  if(!data.settings||typeof data.settings!=="object")data.settings={};
  const cur=data.settings.system&&typeof data.settings.system==="object"
    ?data.settings.system:{};
  const out={};
  for(const sec of Object.keys(SYSTEM_SETTINGS_DEFAULTS)){
    out[sec]={...structuredClone(SYSTEM_SETTINGS_DEFAULTS[sec]),
      ...(cur[sec]&&typeof cur[sec]==="object"?cur[sec]:{})};
  }
  data.settings.system=out;
  return out;
}
function cleanSettingValue(section,key,value){
  const def=SYSTEM_SETTINGS_DEFAULTS[section][key];
  if(typeof def==="boolean")return value===true;
  if(typeof def==="number"){
    if(typeof value!=="number"
        &&!(typeof value==="string"&&value.trim()!==""))
      throw new Error("Giá trị số chưa hợp lệ: "+key);
    const n=Number(value); if(!Number.isFinite(n)||n<0||n>100000)
      throw new Error("Giá trị số chưa hợp lệ: "+key);
    return n;
  }
  if(Array.isArray(def)){
    if(!Array.isArray(value))throw new Error("Danh sách chưa hợp lệ: "+key);
    return value.slice(0,300).map(x=>{
      if(x&&typeof x==="object"){
        const o={}; for(const k of Object.keys(x).slice(0,12))
          o[String(k).slice(0,40)]=String(x[k]==null?"":x[k]).slice(0,200);
        return o;
      }
      return String(x==null?"":x).slice(0,120);
    }).filter(x=>x!=="");
  }
  if(def&&typeof def==="object"){
    if(!value||typeof value!=="object"||Array.isArray(value))
      throw new Error("Cấu hình chưa hợp lệ: "+key);
    const o={}; for(const k of Object.keys(value).slice(0,300))
      o[String(k).slice(0,120)]=String(value[k]==null?"":value[k]).slice(0,80);
    return o;
  }
  return String(value==null?"":value).slice(0,200);
}
/* v2.201226.14: khoảng giá trị bắt buộc của Cài đặt. Ngoài khoảng
   là 400, không kẹp âm thầm thành giá trị khác June đã nhập. */
const SETTING_RANGES={
  security:{autoLogoutMins:[1,1440],sessionDays:[1,365]},
  business:{locPingMins:[1,120],randomCheck:[0,20],
    randomTimeoutMins:[1,120],locRadiusM:[50,5000],
    weighHoldMins:[0,1440],otCapMonthHours:[0,200]}
};
function validIpv4OrCidr(v){
  const parts=String(v||'').trim().split('/');
  if(parts.length>2)return false;
  const octets=parts[0].split('.');
  if(octets.length!==4)return false;
  for(const o of octets){
    if(!/^(0|[1-9]\d{0,2})$/.test(o)||Number(o)>255)return false;
  }
  if(parts.length===2&&(!/^(0|[1-9]\d?)$/.test(parts[1])
      ||Number(parts[1])>32))return false;
  return true;
}
/* Kiểm tra bổ sung trên giá trị ĐÃ làm sạch, trước khi áp vào
   settings (lưu từng khối là nguyên tử: một khóa sai thì không
   khóa nào trong lượt lưu bị đổi). pending = khóa sắp áp,
   current = settings hiện tại để kiểm cặp tọa độ. */
function validateSettingExtras(section,pending,current){
  const ranges=SETTING_RANGES[section]||{};
  for(const [key,[min,max]] of Object.entries(ranges)){
    if(!(key in pending))continue;
    const n=pending[key];
    if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)
      throw new Error('Giá trị '+key+' cần trong khoảng '+min+'–'+max+'.');
  }
  if(section==='security'&&'ipAllowlist' in pending){
    const list=pending.ipAllowlist;
    if(!Array.isArray(list)||list.some(x=>typeof x!=='string'
        ||!validIpv4OrCidr(x)))
      throw new Error('Danh sách IP nội bộ chỉ nhận IPv4 hoặc CIDR, ví dụ 192.168.1.10 hoặc 192.168.1.0/24.');
    pending.ipAllowlist=list.map(x=>x.trim());
  }
  if(section==='business'
      &&('companyLat' in pending||'companyLng' in pending)){
    const lat=String(('companyLat' in pending
      ?pending.companyLat:current.business.companyLat)||'').trim();
    const lng=String(('companyLng' in pending
      ?pending.companyLng:current.business.companyLng)||'').trim();
    if((lat==='')!==(lng===''))
      throw new Error('Tọa độ công ty cần đủ cả vĩ độ và kinh độ, hoặc để trống cả hai.');
    if(lat!==''){
      const la=Number(lat),ln=Number(lng);
      if(!Number.isFinite(la)||la<-90||la>90
          ||!Number.isFinite(ln)||ln<-180||ln>180)
        throw new Error('Tọa độ công ty chưa hợp lệ: vĩ độ -90–90, kinh độ -180–180.');
    }
    if('companyLat' in pending)pending.companyLat=lat;
    if('companyLng' in pending)pending.companyLng=lng;
  }
  if(section==='permissions'&&'levels' in pending){
    const levels=pending.levels;
    if(!levels||typeof levels!=='object'||Array.isArray(levels))
      throw new Error('Phân quyền từng người chưa hợp lệ.');
    const names=Object.keys(levels);
    if(names.length>300)
      throw new Error('Phân quyền từng người tối đa 300 người.');
    for(const name of names){
      if(name!==name.trim()||!name
          ||!/^[\p{L}][\p{L}\p{M} .'-]*$/u.test(name))
        throw new Error('Tên nhân viên trong phân quyền chưa hợp lệ: '+name);
      if(!['Quản lí bộ phận','Nhân viên'].includes(levels[name]))
        throw new Error('Mức quyền của '+name
          +' chỉ nhận Quản lí bộ phận hoặc Nhân viên.');
    }
  }
}
/* Đồng bộ chính sách Bảo mật/Vận hành xuống backend qua kênh nội
   bộ. Lỗi (kể cả backend chưa có endpoint) phải ném ra để nơi gọi
   trả 502 kèm syncError, không báo lưu thành công giả. */
async function syncSettingsPolicy(req,settings){
  if(!upstreamBase())
    throw new Error('Chưa nối được backend để đồng bộ cài đặt.');
  const up=await upstream(req,'POST','/api/internal/settings-policy',
    {security:structuredClone(settings.security),
     business:structuredClone(settings.business)},
    null,{'X-Vitot-Internal':INTERNAL_SYNC_SECRET});
  if(up.status<200||up.status>=300)
    throw new Error('Backend chưa nhận đồng bộ cài đặt (HTTP '
      +up.status+')'
      +(up.json&&up.json.error?': '+String(up.json.error).slice(0,160):''));
  return up.json||{};
}

function schedulePolicy(data){
  /* v2.221226.10 (June chốt 22/12/2026): bỏ công tắc bật/tắt
     đăng kí lịch, mặc định luôn mở. Giá trị khóa cũ đã lưu
     (scheduleRegistrationOpen=false) không còn hiệu lực, nhân
     viên đăng kí được ngay không cần Admin mở lại. */
  const settings=systemSettings(data);
  return {open:true,
    updatedAt:settings.business.scheduleRegistrationUpdatedAt||'',
    updatedBy:settings.business.scheduleRegistrationUpdatedBy||''};
}
async function handleSchedulePolicy(req,res){
  const user=await wfAuth(req,res); if(!user)return;
  let data; try{data=connLoad();}catch{return sendJson(req,res,500,{error:"Kho cấu hình chưa mở được."});}
  if(req.method==="GET")return sendJson(req,res,200,{ok:true,schedulePolicy:schedulePolicy(data)});
  if(req.method!=="POST")return sendJson(req,res,405,{error:"Method not allowed"});
  if(!isTrueAdmin(user))
    return sendJson(req,res,403,{error:"Chỉ Admin bật/tắt đăng kí lịch."});
  if(req.headers["x-vitot-request"]!=="1")
    return sendJson(req,res,403,{error:"Yêu cầu chưa đúng nguồn app."});
  let body; try{body=await readBody(req);}catch(e){return sendJson(req,res,400,{error:e.message});}
  /* v2.221226.10: không còn công tắc — client cũ gửi khóa cũng
     chỉ ghi nhận mở, không khóa được lịch nữa. */
  body.open=true;
  const settings=systemSettings(data), w=wfState(data);
  settings.business.scheduleRegistrationOpen=true;
  settings.business.scheduleRegistrationUpdatedAt=new Date().toISOString();
  settings.business.scheduleRegistrationUpdatedBy=user.name;
  wfLog(w,user,"schedule-policy",body.open?"Mở đăng kí lịch":"Khóa đăng kí lịch","Admin bật/tắt trực tiếp");
  connAudit(user,body.open?"Mở đăng kí lịch":"Khóa đăng kí lịch",null,"Admin bật/tắt trực tiếp");
  try{await connSaveAndWait();}
  catch(e){return sendJson(req,res,503,{ok:false,error:"Chưa ghi bền được khóa/mở lịch vào Neon: "+e.message});}
  req.__rt={kind:'schedule',dept:user.dept,open:body.open,force:true};
  /* Đồng bộ backend cũ qua kênh nội bộ (v63): trước đây mượn
     token Admin gọi schedule-window, tài khoản June Quản trị +
     vai trò Admin có thể bị backend cũ từ chối im lặng nên
     legacy vẫn mở. Nay secret nội bộ + loopback, và cầu legacy
     ở dưới tự chặn theo chính sách máy chủ này bất kể đồng bộ. */
  try{
    if(LEGACY_INTERNAL){
      const up=await upstream(req,'POST','/api/internal/schedule-policy',
        {open:body.open,by:user.name},null,
        {'X-Vitot-Internal':INTERNAL_SYNC_SECRET});
      if(up.status<200||up.status>=300)
        console.error('[schedule-policy sync] HTTP',up.status);
    }
  }catch(e){console.error('[schedule-policy sync]',e&&e.message);}
  return sendJson(req,res,200,{ok:true,schedulePolicy:schedulePolicy(data)});
}
async function handleSystemSettings(req,res,url){
  const user=await wfAuth(req,res); if(!user)return;
  /* v50: June dept quantri + vai trò Admin cờ admin=false là Admin
     hệ thống (isAdminLike) — trước đây bị 403 ở chính màn Cài đặt
     nên tắt công tắc thiết bị không bao giờ thành explicit. */
  const isAdminUser=isTrueAdmin(user);
  const isDirector=isDirectorUser(user);
  if(!isAdminUser&&!isDirector)
    return sendJson(req,res,403,{error:"Chỉ Admin/Giám đốc xem Cài đặt hệ thống."});
  let data; try{data=connLoad();}catch{return sendJson(req,res,500,{error:"Kho cấu hình chưa mở được."});}
  const settings=systemSettings(data);
  const w=wfState(data);
  const connectionsOverview=()=>data.connections.map(c=>{const p=publicConn(c);
      return {id:p.id,name:p.name,type:p.type,typeLabel:p.typeLabel,
        dept:p.dept,status:p.status,enabled:p.enabled,
        selectedScopeCount:p.selectedScopeCount,
        selectedScopes:(p.scopes||[]).filter(x=>x.selected)
          .map(x=>({id:x.id,name:x.name})),
        lastTest:p.lastTest,lastSync:p.lastSync};});
  const storageInfo=()=>({durable:CONN_DURABLE&&connDurableReady&&!connDurableError,
      mode:CONN_DURABLE?"neon":"file-tam"});
  /* v2.201226.14: Giám đốc chỉ nhận Vận hành (business) + tổng
     quan Kết nối + Shopee + storage. Cắt security, permissions,
     audit chi tiết và devicePolicy khỏi payload Giám đốc. */
  const directorPayload=()=>({ok:true,canEdit:false,isDirector:true,
    settings:{business:structuredClone(settings.business)},
    connections:connectionsOverview(),
    shopeeSchedule:publicShopeeSchedule(data),
    storage:storageInfo()});
  const payload=()=>({ok:true,canEdit:isAdminUser,isDirector,
    /* IP thật của máy Admin đang mở Cài đặt (sau proxy Render),
       để thêm IP nội bộ đúng máy văn phòng, không dùng IP mẫu. */
    myIp:clientIp(req),
    /* Công tắc thiết bị đã giải quyết mọi nguồn (explicit thắng,
       snapshot tắt tự chữa) — UI hiện đúng giá trị backend áp,
       không hiện mặc định true của defaults. */
    devicePolicy:devicePolicyFromStore(),
    settings:structuredClone(settings),
    connections:connectionsOverview(),
    shopeeSchedule:publicShopeeSchedule(data),
    audit:[...(data.audit||[]).map(a=>({at:a.at,actor:a.actor,
        action:a.action,detail:[a.name,a.detail].filter(Boolean).join(" · "),
        source:"Kết nối"})),
      ...(w.actions||[]).map(a=>({at:a.at,actor:a.actor,
        action:a.label||a.kind,detail:a.detail||"",source:"Thao tác"}))]
      .sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,200),
    storage:storageInfo()});
  if(req.method==="GET"){
    if(isDirector)return sendJson(req,res,200,directorPayload());
    /* Admin mở Cài đặt là tự chữa đồng bộ xuống backend ngay:
       công tắc thiết bị + toàn bộ security/business, June không
       phải gạt lại công tắc đang tắt mới hết chặn. Đồng bộ lỗi
       thì gắn syncError rõ ràng vào đáp, không giấu. */
    await syncDevicePolicy(req,false).catch(()=>null);
    let syncError="";
    try{await syncSettingsPolicy(req,settings);}
    catch(e){syncError=String(e&&e.message||e).slice(0,240);
      console.error('[settings-policy sync]',syncError);}
    return sendJson(req,res,200,{...payload(),
      ...(syncError?{syncError}:{})});
  }
  if(req.method!=="POST")return sendJson(req,res,405,{error:"Method not allowed"});
  if(!isAdminUser)return sendJson(req,res,403,{error:"Chỉ Admin sửa Cài đặt hệ thống. Giám đốc chỉ xem."});
  if(req.headers["x-vitot-request"]!=="1")
    return sendJson(req,res,403,{error:"Yêu cầu chưa đúng nguồn app."});
  let body; try{body=await readBody(req);}catch(e){return sendJson(req,res,400,{error:e.message});}
  const section=String(body.section||"");
  if(!SYSTEM_SETTINGS_DEFAULTS[section])
    return sendJson(req,res,400,{error:"Khối cấu hình chưa hỗ trợ: "+section});
  const rawValues=body.values&&typeof body.values==="object"
    &&!Array.isArray(body.values)?body.values:{};
  /* permLevels là tên phía giao diện; kho hệ thống giữ ở
     permissions.levels. Nhận cả hai tên, cùng một nguồn. */
  const values={...rawValues};
  if(section==="permissions"&&"permLevels" in values){
    if("levels" in values
        &&JSON.stringify(values.levels)!==JSON.stringify(values.permLevels))
      return sendJson(req,res,400,
        {error:"Phân quyền gửi hai bản khác nhau (levels/permLevels)."});
    values.levels=values.permLevels; delete values.permLevels;
  }
  const changed=[];
  try{
    /* Làm sạch + kiểm tra TOÀN BỘ vào pending trước, hợp lệ hết
       mới áp: một khóa sai không để lại nửa lượt lưu trong bộ nhớ
       rồi bị ghi bền ở thao tác kế tiếp. */
    const pending={};
    for(const key of Object.keys(values)){
      if(!(key in SYSTEM_SETTINGS_DEFAULTS[section]))
        throw new Error("Cài đặt chưa hỗ trợ: "+key);
      if(section==="permissions"&&key==="levels"
          &&values[key]&&typeof values[key]==="object"
          &&Object.keys(values[key]).length>300)
        throw new Error("Phân quyền từng người tối đa 300 người.");
      pending[key]=cleanSettingValue(section,key,values[key]);
    }
    validateSettingExtras(section,pending,settings);
    for(const key of Object.keys(pending)){
      if(JSON.stringify(pending[key])
          !==JSON.stringify(settings[section][key])){
        settings[section][key]=pending[key]; changed.push(key);
      }
    }
  }catch(e){return sendJson(req,res,400,{error:e.message});}
  if(changed.length){
    wfLog(w,user,"settings-save","Lưu cài đặt "+section,changed.join(", "));
    connAudit(user,"Lưu cài đặt hệ thống",null,section+": "+changed.join(", "));
  }
  if(section==="security")settings.security.devicePolicyUpdatedAt=Date.now();
  /* v84: chỉ trả thành công sau khi kho bền Neon ghi xong; lỗi ghi
     phải hiện rõ thay vì giao diện báo đã lưu rồi tải lại mất. */
  let storage;
  try{storage=await connSaveAndWait();}
  catch(e){return sendJson(req,res,503,{ok:false,error:"Chưa ghi bền được cài đặt vào Neon: "+e.message});}
  /* Đã lưu thật: phát delta kể cả khi đồng bộ backend lỗi 502 ở dưới. */
  req.__rt={kind:'settings',dept:user.dept,section,
    changed:changed.length,force:changed.length>0};
  if(section==="security")await syncDevicePolicy(req,true,{
    deviceRegister:settings.security.deviceRegister,
    shipDeviceExempt:settings.security.shipDeviceExempt}).catch(()=>null);
  /* v2.201226.14: lưu Bảo mật/Vận hành xong phải đồng bộ backend
     qua /api/internal/settings-policy. Đồng bộ lỗi thì 502 kèm
     settings ĐÃ LƯU + syncError — giao diện không được báo thành
     công trong khi backend vẫn áp chính sách cũ. */
  if(section==="security"||section==="business"){
    try{await syncSettingsPolicy(req,settings);}
    catch(e){
      const syncError=String(e&&e.message||e).slice(0,240);
      console.error('[settings-policy sync]',syncError);
      return sendJson(req,res,502,{...payload(),ok:false,changed,
        storage,syncError,
        error:"Đã lưu cài đặt nhưng chưa đồng bộ được xuống hệ thống: "
          +syncError});
    }
  }
  return sendJson(req,res,200,{...payload(),changed,storage});
}

/* v2.201226.14: chính sách chạy cho MỌI nhân viên đã đăng nhập —
   chỉ các công tắc vận hành không nhạy cảm, không IP/phân quyền/
   tọa độ. Client dùng để áp tự đăng xuất, loa cân, cổng vị trí... */
async function handleRuntimePolicy(req,res){
  const user=await wfAuth(req,res); if(!user)return;
  if(req.method!=="GET")
    return sendJson(req,res,405,{error:"Method not allowed"});
  let data; try{data=connLoad();}
  catch{return sendJson(req,res,500,{error:"Kho cấu hình chưa mở được."});}
  const settings=systemSettings(data);
  const sec=settings.security,biz=settings.business;
  return sendJson(req,res,200,{ok:true,
    autoLogout:sec.autoLogout!==false,
    autoLogoutMins:Number(sec.autoLogoutMins)||30,
    instantUpdate:biz.instantUpdate!==false,
    weighSpeaker:biz.weighSpeaker!==false,
    geminiKg:biz.geminiKg!==false,
    locGate:biz.locGate===true,
    onlineCheckin:biz.onlineCheckin!==false,
    locPingMins:Number(biz.locPingMins)||5,
    randomCheck:Number(biz.randomCheck)||0,
    randomTimeoutMins:Number(biz.randomTimeoutMins)||10});
}


/* v40: nhân sự cũ là nguồn chuẩn của backend cũ (Neon Nhân viên
   hoặc cầu tạm Sheets tùy công tắc nguồn). Màn Nhân sự trước đây
   chỉ đọc hr.people từ cổng Neon nên khi nguồn cũ đang ở cầu tạm
   hoặc cổng chưa quét đúng bảng thì hiện 0 người dù đăng nhập vẫn
   đúng. Gộp /api/staff của backend cũ (chỉ trạng thái PIN/Key,
   không giá trị, không keyHint) lên trên hồ sơ Neon. */
let legacyStaffCache = { at:0, rows:null };
async function mergeLegacyStaff(req, sess, datasets) {
  const ds = datasets['hr.people'];
  if (!ds) return;
  try {
    let rows = (Date.now() - legacyStaffCache.at < 30000) ? legacyStaffCache.rows : null;
    if (!rows) {
      try {
        const up = await upstream(req, 'GET', '/api/staff', null, sess.rec.token);
        if (up.status !== 200 || !up.json || !Array.isArray(up.json.staff)
            || !up.json.staff.length)
          throw new Error('Backend cũ chưa trả danh sách nhân sự (' + up.status + ').');
        rows = up.json.staff.filter(x => !x.deleted && !/đã xóa|deleted/i.test(String(x.status || '')));
        ds.legacySource = up.json.source || '';
      } catch (staffErr) {
        rows = null;
        ds.legacyStaffError = String(staffErr && staffErr.message || staffErr).slice(0,160);
      }
      /* v49: backend trả rỗng/toàn đã xóa/lỗi đều thử đọc thẳng
         Neon Nhân viên env — một nguồn rỗng không được làm màn
         Nhân sự 0 người khi Neon còn dữ liệu đã ghi. */
      if (!rows || !rows.length) {
        const secret = cleanDbUrl(process.env.DATABASE_URL_NHAN_VIEN || '');
        if (/^postgres(ql)?:\/\//i.test(secret)) {
          const got = await neonQuery({ type:'neon', secret, address:secret },
            "SELECT legacy_id AS id, full_name AS name, dept AS bo_phan, role, phone, status, "
            + "(pin IS NOT NULL AND pin::text <> '') AS pin_set FROM staff WHERE deleted_at IS NULL AND COALESCE(status,'') NOT ILIKE '%đã xóa%' ORDER BY row_no, id")
            .catch(() => neonQuery({ type:'neon', secret, address:secret },
              "SELECT legacy_id AS id, full_name AS name, dept AS bo_phan, role, phone, status, "
              + "(pin IS NOT NULL AND pin::text <> '') AS pin_set FROM staff WHERE COALESCE(status,'') NOT ILIKE '%đã xóa%' ORDER BY row_no, id"));
          if (got.length) {
            rows = got.map(x => ({ ...x, boPhan:x.bo_phan, active: !/nghỉ|ngừng|inactive/i.test(String(x.status || '')),
              pinStatus: x.pin_set ? 'Đã đặt' : 'Chưa đặt' }));
            ds.legacySource = 'neon-nhan-vien-env';
          }
        }
      }
      if (!rows) rows = [];
      if (rows && rows.length) legacyStaffCache = { at:Date.now(), rows };
    }
    const byId = new Map(), byName = new Map();
    for (const r of ds.rows || []) {
      if (r.id) byId.set(String(r.id), r);
      if (r.name) byName.set(hrNormKey(r.name), r);
    }
    const merged = rows.filter(x => x && x.name).map(x => {
      const base = byId.get(String(x.id || '')) || byName.get(hrNormKey(x.name)) || {};
      const hasKey = !!(x.posKey && (x.posKey.hasKey || x.posKey.connected));
      const srcId=staffSourceIdOf(x)||staffSourceIdOf(base);
      return { ...base,
        id:String(srcId || x.id || base.id || ''), sourceId:srcId,
        legacyId:srcId, name:String(x.name),
        dept:String(x.boPhan || x.dept || base.dept || ''),
        role:String(x.role || base.role || ''),
        phone:String(x.phone || base.phone || ''),
        dob:String(x.dob || base.dob || ''),
        address:String(x.address || base.address || ''),
        gmail:String(x.gmail || base.gmail || ''),
        joined:String(x.joined || x.startDate || base.joined || base.startDate || ''),
        startDate:String(x.startDate || x.joined || base.startDate || base.joined || ''),
        workForm:String(x.workForm || x.form || base.workForm || base.form || ''),
        form:String(x.form || x.workForm || base.form || base.workForm || ''),
        workTime:String(x.workTime || base.workTime || ''),
        baseSalary:Number(x.baseSalary != null ? x.baseSalary : base.baseSalary) || 0,
        contractType:String(x.contractType || base.contractType || ''),
        contractEnd:String(x.contractEnd || base.contractEnd || ''),
        doc:String(x.doc || base.doc || ''),
        docDue:String(x.docDue || base.docDue || ''),
        status:x.active === false ? 'Đã nghỉ' : 'Đang làm',
        pinStatus:String(x.pinStatus || base.pinStatus || 'Chưa đặt'),
        keyStatus:hasKey ? 'Đã cài' : (base.keyStatus || 'Chưa cài'),
        keyHint:hasKey ? String(x.posKey.keyHint || '').slice(-4) : '',
        keyShopId:hasKey ? (x.posKey.shopId || null) : null,
        source:'backend-cu' };
    });
    if (merged.length) {
      /* v44: dòng hồ sơ Neon trùng người nhưng thiếu legacy_id từng
         đứng cạnh dòng backend và bấm PIN báo chưa có mã nguồn.
         Khử trùng theo mã nguồn HOẶC tên+bộ phận chuẩn, giữ dòng
         backend có mã nguồn. */
      const seenIds = new Set(merged.map(r => staffSourceIdOf(r)).filter(Boolean));
      const seenPeople = new Set(merged.map(r =>
        hrNormKey(r.name) + '|' + canonicalDeptKey(r.dept)));
      for (const r of ds.rows || []) {
        const sid = staffSourceIdOf(r);
        const pkey = hrNormKey(r.name) + '|' + canonicalDeptKey(r.dept);
        if ((sid && seenIds.has(sid)) || seenPeople.has(pkey)) continue;
        merged.push(r);
        if (sid) seenIds.add(sid);
        seenPeople.add(pkey);
      }
      ds.rows = merged;
      ds.errors = (ds.errors || []).filter(e => !/Chưa nhận diện được bảng/.test(e.error || ''));
    }
    hrDatasetSummary('hr.people', ds);
  } catch (err) {
    ds.errors = (ds.errors || []).concat([{ connName:'Nhân sự cũ',
      error:String(err && err.message || err).slice(0,200) }]);
  }
}

async function handleData(req, res, url) {
  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401, { error:'Chưa đăng nhập.', code:'NO_SESSION' });
  let user = sess.rec.user;
  if (!user) {
    try { user = await resolveSessionUser(req, sess); } catch { user = null; }
    if (!user) return sendJson(req, res, 401, { error:'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code:'SESSION_EXPIRED' });
  }
  let data;
  try { data = connLoad(); } catch { return sendJson(req, res, 500, { error:'Kho cổng kết nối chưa mở được.' }); }
  let wanted = String(url.searchParams.get('keys') || '').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
  /* Phân quyền khóa dữ liệu theo bộ phận (v1.191226.16, khóa hr.*
     v20): mọi khóa hr.* chỉ hcns/admin/giamdoc — bộ phận khác kể cả
     quantri đều bị cắt, kể cả khi không truyền keys (mặc định mọi
     khóa). force kéo tươi chỉ Admin/Giám đốc/Quản trị để không đốt
     transfer Neon/POS; đệm 15 phút giữ nguyên. */
  /* v21: khóa chung mọi bộ phận (chấm công/lịch/thông báo/nhắc
     việc/lỗi của chính bộ phận) + nguồn phụ đã kết nối. Trước đây
     ACL cắt mọi hr.* của Sale/Kho/Ship/... trong khi SCREEN_KEYS
     client xin đúng các khóa đó -> dataset vắng, màn trắng oan.
     Khóa nhạy cảm hr.people/leave/contracts/payroll vẫn chỉ
     HCNS/Admin/Giám đốc (lọc ở hrFullAllowed dưới). */
  const HR_COMMON_KEYS = ['hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'];
  const DATA_ACL = {
    sale:['db.sale','inbox.pages','sheets.tabs','hr.people',...HR_COMMON_KEYS],
    kho:['db.kho','sheets.tabs','drive.files','hr.people',...HR_COMMON_KEYS],
    vandon:['db.ship','hr.people',...HR_COMMON_KEYS],
    ship:['db.ship','hr.people',...HR_COMMON_KEYS],
    thungan:['pos.today','db.ship','sheets.tabs','hr.people',...HR_COMMON_KEYS],
    ketoan:['pos.today','db.tables','db.kho','db.ship','sheets.tabs','drive.files','hr.payroll','hr.people',...HR_COMMON_KEYS],
    'ketoan-th':['pos.today','pos.shopee','db.tables','db.kho','db.ship','sheets.tabs','drive.files','hr.payroll','hr.people',...HR_COMMON_KEYS],
    hcns:[...HR_DATA_KEYS,'db.nhanvien','sheets.tabs','drive.files'],
    mkt:['pos.today','inbox.pages','sheets.tabs','hr.people',...HR_COMMON_KEYS],
    shopee:['pos.shopee','pos.today','shopee.shop','sheets.tabs','hr.people',...HR_COMMON_KEYS],
    quantri:['pos.today','pos.shopee','db.tables','db.sale','db.kho','db.ship','db.nhanvien',
      'hr.people',...HR_COMMON_KEYS,'sheets.tabs','drive.files','inbox.pages','shopee.shop','generic.scopes','ops.today'],
    admin:null, giamdoc:null
  };
  const ALL_DATA_KEYS = ['pos.today','pos.byStatus','pos.byHour','pos.byShop',
    'pos.shopee','db.tables','db.sale','db.kho','db.ship','db.nhanvien',
    ...HR_DATA_KEYS,'sheets.tabs','drive.files','inbox.pages','shopee.shop',
    'generic.scopes'];
  /* v41 gốc lỗi Nhân sự 0: June dept=quantri + cờ admin. ACL theo
     dept cắt/giới hạn và mergeLegacyStaff chỉ chạy hrAllowed
     (hcns/admin/giamdoc) nên nhân sự cũ không bao giờ gộp cho
     Quản trị/Admin-flag. Cờ admin/director thắng ACL bộ phận. */
  const acl = isAdminLike(user) ? null : DATA_ACL[user.dept];
  const hrAllowed = HR_READ_DEPTS.includes(user.dept) || isAdminLike(user);
  const HR_SENSITIVE = ['hr.people','hr.leave','hr.contracts','hr.payroll'];
  /* v44: không truyền keys không còn nghĩa tải toàn bộ 4 Neon;
     Admin tổng hợp qua đệm/summary, vào màn bộ phận nào mới
     xin đúng khóa bộ phận đó. db.tables (đếm mọi bảng) bỏ. */
  if (!wanted.length) wanted = acl ? acl.slice()
    : ['hr.people','hr.attendance','hr.schedule','ops.today'];
  wanted = wanted.filter(k => k !== 'db.tables');
  if (acl) wanted = wanted.filter(k => acl.includes(k));
  if (!hrAllowed) wanted = wanted.filter(k => !HR_SENSITIVE.includes(k)
    || k === 'hr.people'
    || (['ketoan','ketoan-th'].includes(user.dept)
      && k === 'hr.payroll'));
  /* v73 pull-to-refresh: mọi bộ phận làm mới được, chống spam
     10 giây/người/cụm khóa; trong hạn dùng đệm dùng chung. */
  let force = url.searchParams.get('force') === '1';
  if (force) {
    const fk = String(user.id||user.name||'')+'|'+wanted.slice().sort().join(',');
    const last = dataForceAt.get(fk) || 0;
    if (Date.now()-last < 10000) force = false;
    else dataForceAt.set(fk, Date.now());
  }
  const wantOps = wanted.includes('ops.today')
    && ['admin','giamdoc','quantri'].includes(user.dept);
  const { datasets, sources, metrics } = await collectDatasets(data,
    wanted.filter(k => k !== 'ops.today'), force, user.dept);
  /* Gộp workflow/settings vào hr.* sau đệm Neon: sửa HCNS hiện ngay,
     không thêm lượt gọi Neon; chưa nối Neon vẫn có dataset workflow. */
  if (wanted.includes('hr.people'))
    await mergeLegacyStaff(req, sess, datasets);
  /* v2.201226.37: nhân viên thường cần roster tối thiểu để lịch
     tuần không trống; cắt mọi trường cá nhân/lương/PIN/key. */
  if (wanted.includes('hr.people') && !hrAllowed
      && user.dept !== 'quantri' && datasets['hr.people']) {
    const ds = datasets['hr.people'];
    ds.rows = (ds.rows || []).map(r => ({
      id:r.id || '', sourceId:r.sourceId || '', legacyId:r.legacyId || '',
      name:r.name || '', dept:r.dept || r.boPhan || '',
      role:r.role || '', status:r.status || '',
      form:r.form || r.workForm || '', workForm:r.workForm || r.form || '',
      workTime:r.workTime || ''}));
    delete ds.legacyStaffError;
    hrDatasetSummary('hr.people', ds);
  }
  if (wanted.some(k => k.startsWith('hr.'))) mergeHrWorkflow(data, datasets, wanted);
  /* Bộ phận thường chỉ thấy dòng chung của chính bộ phận mình. */
  if (!hrAllowed) {
    const mine = new Set([user.dept, user.deptLabel, user.boPhan, user.name, user.id]
      .map(x => hrNormKey(x)).filter(Boolean));
    for (const k of HR_COMMON_KEYS) {
      /* Lịch đăng kí hiện chung mọi bộ phận; chấm công/thông báo
         vẫn chỉ chính mình/bộ phận mình. */
      if (k === 'hr.schedule') continue;
      const ds = datasets[k]; if (!ds || !Array.isArray(ds.rows)) continue;
      ds.rows = ds.rows.filter(r => {
        const tags = [r.dept, r.group, r.recipient, r.assignee, r.name, r.staffId]
          .map(x => hrNormKey(x)).filter(Boolean);
        return !tags.length || tags.some(t => mine.has(t));
      });
      hrDatasetSummary(k, ds);
    }
  }
  if (wantOps) datasets['ops.today'] = opsToday(data, datasets, sources);
  const sourceCounts = Object.fromEntries(['db.sale','db.kho','db.ship','db.nhanvien','hr.people']
    .map(k => [k, datasets[k]
      ? Math.max(Array.isArray(datasets[k].rows) ? datasets[k].rows.length : 0,
          Number(datasets[k].totalRows) || 0) : 0]));
  /* v44 delta dataset: client gửi have=key:sig của bản đang
     đệm; sig khớp thì không gửi lại dataset (unchanged), chỉ
     bản ghi/dataset đổi mới qua mạng. Sig tính trên rows thật. */
  const crypto44 = require('crypto');
  const sigOf44 = ds => crypto44.createHash('sha1')
    .update(JSON.stringify([ds.rows || null, ds.rowsByTable || null,
      ds.totalRows || 0])).digest('hex').slice(0, 16);
  const have44 = {};
  String(url.searchParams.get('have') || '').split(',').forEach(part => {
    const i = part.lastIndexOf(':');
    if (i > 0) have44[part.slice(0, i)] = part.slice(i + 1);
  });
  const unchanged44 = [];
  for (const k of Object.keys(datasets)) {
    if (!datasets[k] || datasets[k].missing) continue;
    datasets[k].sig = sigOf44(datasets[k]);
    if (have44[k] && have44[k] === datasets[k].sig) {
      unchanged44.push(k); delete datasets[k];
    }
  }
  /* v99 compact: db.* rows trùng hệt rowsByTable; client tự dựng
     rows từ rowsByTable, payload HTTP giảm khoảng một nửa phần db. */
  if (url.searchParams.get('compact') === '1')
    for (const k of Object.keys(datasets))
      if (k.startsWith('db.') && datasets[k].rowsByTable) datasets[k].rows = [];
  const parts = bangkokParts();
  return sendJson(req, res, 200, {
    ok:true, connected:sources.some(s=>s.ok), datasets, sources,
    unchanged:unchanged44,
    workflow: wfSummary(wfState(data)),
    sourceCounts,
    updatedAt:new Date().toISOString(),
    updatedLabel:String(parts.hour).padStart(2,'0')+':'+String(parts.minute).padStart(2,'0'),
    dateKey:parts.dateKey, cacheMs:DATA_CACHE_MS,
    metrics:{ ...metrics, payloadBytes:Buffer.byteLength(JSON.stringify({datasets,sources})) }
  });
}

async function handleConnections(req, res, url) {
  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401, { error: 'Chưa đăng nhập.', code: 'NO_SESSION' });
  let user = sess.rec.user;
  if (!user) {
    try { user = await resolveSessionUser(req, sess); } catch { user = null; }
    if (!user) return sendJson(req, res, 401, { error: 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code: 'SESSION_EXPIRED' });
  }
  const isAdminUser = isTrueAdmin(user);
  const canRead = isAdminUser || isDirectorUser(user);
  if (!canRead) return sendJson(req, res, 403, { error: 'Chỉ Admin mới quản lí cổng kết nối.' });
  if (req.method !== 'GET') {
    if (!isAdminUser) return sendJson(req, res, 403, { error: 'Chỉ Admin mới thêm/sửa cổng kết nối. Giám đốc xem tổng quan.' });
    if (req.headers['x-vitot-request'] !== '1') {
      return sendJson(req, res, 403, { error: 'Yêu cầu chưa đúng nguồn app.' });
    }
  }
  const p = url.pathname;
  /* v35: mutation kết nối phát delta connections (Admin thật nhận)
     + runtime-policy khi lịch Shopee đổi; trước đây không delta. */
  if (req.method !== 'GET')
    req.__rt = { kind:'connections', dept:user.dept,
      action:p.replace('/api/connections', 'connections')
        .replace(/[^a-z0-9/_-]+/gi, '-').slice(0, 60) };
  let data;
  try { data = connLoad(); }
  catch {
    if (p === '/api/connections/neon-health' && req.method === 'GET')
      return sendJson(req, res, 200, await neonHealthReport({ connections: [] }));
    return sendJson(req, res, 500, {
      error: 'Kho cổng kết nối chưa mở được. Kiểm tra VITOT_CONNECTION_SECRET trên máy chủ.'
    });
  }
  const listPayload = () => ({
    ok: true, canEdit: isAdminUser,
    types: CONN_TYPES, departments: CONN_DEPTS, authTypes: CONN_AUTH,
    connections: data.connections.map(publicConn),
    shopeeSchedule: publicShopeeSchedule(data),
    audit: data.audit.slice(0, 60),
    storage: {
      durable: CONN_DURABLE && connDurableReady && !connDurableError,
      mode: CONN_DURABLE ? 'neon' : 'file-tam',
      message: CONN_DURABLE
        ? (connDurableReady
          ? (connDurableError
            ? 'Kho bền Neon đang lỗi ghi: ' + connDurableError
            : 'Cổng kết nối lưu bền trên Neon (mã hóa) — cập nhật máy chủ không mất cổng/shop đã chọn.')
          : 'Kho bền Neon chưa mở được: ' + (connDurableError || 'đang khởi tạo')
            + ' — cổng đang chạy tạm, kiểm tra chuỗi kết nối máy chủ.')
        : 'CẢNH BÁO: cổng đang lưu tạm trên máy chủ — mỗi lần cập nhật máy chủ cổng có thể mất, phải gắn lại API Key. Đặt biến môi trường DATABASE_URL_NHAN_VIEN (chuỗi Neon sẵn có) trên Render 1 lần để lưu bền.'
    }
  });
  if (p === '/api/connections/neon-transfer' && req.method === 'GET') {
    return sendJson(req, res, 200, await neonTransferReport(req));
  }
  if (p === '/api/connections/neon-health' && req.method === 'GET') {
    return sendJson(req, res, 200, await neonHealthReport(data));
  }
  if (p === '/api/connections' && req.method === 'GET') {
    /* v2.201226.14: Giám đốc GET chỉ xem tổng quan, KHÔNG kích
       hoạt quét Neon hay tự đồng bộ shop. Quét/tự chữa chỉ khi
       Admin thật mở màn Kết nối. */
    if (!isAdminUser) return sendJson(req, res, 200, listPayload());
    /* Mở màn Kết nối là quét lại Neon: bảng mới tự hiện, cổng cũ
       từng tick một phần tự chuyển sang kết nối tất cả bảng. */
    let neonChanged = false;
    for (const conn of data.connections) {
      if (!isNeonConn(conn) || conn.enabled === false || !conn.secret) continue;
      const before = (conn.availableScopes || []).map(x => String(x.id)).join(',')
        + '|' + (conn.selectedScopeIds || []).map(String).join(',');
      const scan = await scanAndApply(conn, 'Hệ thống quét bảng Neon');
      const after = (conn.availableScopes || []).map(x => String(x.id)).join(',')
        + '|' + (conn.selectedScopeIds || []).map(String).join(',');
      if (scan.ok && before !== after) {
        conn.updatedAt = new Date().toISOString();
        neonChanged = true;
      }
    }
    if (neonChanged) await connSaveAndWait().catch(() => {});
    if (neonChanged) clearDataCache(); /* v106: không đổi cổng thì giữ đệm */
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
            clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
          })
          .catch(err => {
            conn.lastSync = { at: new Date().toISOString(), ok: false, shops: [], message: err.message };
            conn.lastTest = conn.lastSync;
            connSave();
            clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
          });
      }
    }
    return sendJson(req, res, 200, listPayload());
  }
  const body = await readBody(req).catch(err => ({ __err: err.message }));
  if (body.__err) return sendJson(req, res, 400, { error: body.__err });
  try {
    if (p === '/api/connections/shopee-schedule' && req.method === 'POST') {
      const sch = getShopeeSchedule(data);
      const time = String(body.time || '').trim();
      if (!validScheduleTime(time)) throw new Error('Giờ cập nhật Shopee cần dạng HH:MM, ví dụ 23:00.');
      sch.time = time;
      sch.enabled = false; /* v97: không bật lại kéo Shopee tự động qua API cũ */
      if (sch.enabled && !sch.sinceDateKey) sch.sinceDateKey = bangkokParts().dateKey;
      sch.updatedAt = new Date().toISOString();
      sch.updatedBy = user.name || 'Admin';
      connAudit(user, 'Sửa giờ cập nhật Shopee', null,
        `Tự cập nhật Shopee đã hủy theo chốt June; chỉ cập nhật thủ công.`);
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), {
        message: 'Đã tắt tự cập nhật Shopee. Chỉ cập nhật khi Admin bấm Cập nhật ngay.'
      }));
    }
    if (p === '/api/connections/shopee-schedule/run-now' && req.method === 'POST') {
      let run;
      try { run = await runShopeeUpdate('manual', user); }
      catch (err) {
        if (err && err.code === 'SHOPEE_RUNNING') {
          return sendJson(req, res, 409, Object.assign(listPayload(), { error: err.message }));
        }
        throw err;
      }
      await connSaveAndWait();
      return sendJson(req, res, 200, Object.assign(listPayload(), { run }));
    }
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
      if (scan && scan.ok && (Array.isArray(body.selectedScopeIds) || isNeonConn(conn))) {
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
        + (scan ? ` · ${scan.message} · ${isNeonConn(conn)
            ? `Đã kết nối tất cả ${selection.selected.length} bảng`
            : `Đã chọn ${selection.selected.length} ${scopeLabel(conn)}`}` : ''));
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 201, Object.assign(listPayload(), { connection: publicConn(conn), scan, detected: resolved.detected }));
    }

    /* v43: CRUD đủ 4 Neon env (env-sale/kho/ship/nhanvien) + cổng
       Admin gắn (UUID), full theo quyền khóa; Giám đốc chỉ đọc. */
    const dbm = p.match(/^\/api\/connections\/(env-(?:sale|kho|ship|nhanvien)|[0-9a-f-]{36})\/db\/rows(?:\/(insert|update|delete))?$/i);
    if (dbm) {
      /* v35: Giám đốc không CRUD Neon thô (kể cả đọc rows) — chỉ
         xem tổng quan kết nối; Admin thật mới mở bảng thô. */
      if (!isAdminUser)
        return sendJson(req, res, 403, { error: 'Chỉ Admin mở dữ liệu bảng Neon thô. Giám đốc xem tổng quan kết nối.' });
      const conn = dbm[1].startsWith('env-')
        ? envNeonConn(dbm[1].slice(4))
        : data.connections.find(c => c.id === dbm[1]);
      if (!conn) return sendJson(req, res, 404, { error: 'Nguồn Neon này chưa gắn chuỗi kết nối trên máy chủ.' });
      if (conn.type !== 'neon' && conn.type !== 'postgres') {
        return sendJson(req, res, 400, { error: 'Cổng này không phải Neon/PostgreSQL.' });
      }
      const tableId = String((req.method === 'GET' ? url.searchParams.get('table') : body.table) || '');
      if (conn.enabled === false) {
        return sendJson(req, res, 403, { error: 'Cổng Neon đang tắt. Bật cổng rồi thao tác.' });
      }
      /* Không tick bảng: bảng chưa có trong danh sách (mới thêm sau
         khi kết nối) thì quét lại một lượt để tự nhận vào danh sách
         rồi thao tác luôn. Bảng không tồn tại/khóa không có quyền
         sẽ bị neonTableMeta báo đích danh. */
      const known = conn.envSource || (conn.availableScopes || []).some(x =>
        String(x.id) === tableId || String(x.id).endsWith('.' + tableId));
      if (!known && isAdminUser) {
        await scanAndApply(conn, 'Hệ thống quét bảng Neon');
        conn.updatedAt = new Date().toISOString();
        await connSaveAndWait();
        clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      }
      if (!dbm[2] && req.method === 'GET') {
        const out = await neonListRows(conn, tableId,
          url.searchParams.get('limit'), url.searchParams.get('offset'));
        return sendJson(req, res, 200, { ok: true, ...out });
      }
      /* Ghi: chỉ Admin (đã chặn ở đầu handleConnections). */
      let out, action;
      if (dbm[2] === 'insert' && req.method === 'POST') {
        out = await neonInsertRow(conn, tableId, body.values); action = 'Neon thêm dòng';
      } else if (dbm[2] === 'update' && req.method === 'POST') {
        out = await neonUpdateRow(conn, tableId, body.key, body.values); action = 'Neon sửa dòng';
      } else if (dbm[2] === 'delete' && req.method === 'POST') {
        if (/(^|\.)(staff|nhan_vien|employees?|personnel|people)$/i.test(tableId)) {
          return sendJson(req, res, 409, { error: 'Bảng nhân sự không xóa cứng. Vào Nhân sự bấm Xóa để xóa mềm, giữ lịch sử và nhật ký.' });
        }
        if (body.confirm !== true) {
          return sendJson(req, res, 400, { error: 'Cần xác nhận xóa dòng.' });
        }
        out = await neonDeleteRow(conn, tableId, body.key); action = 'Neon xóa dòng';
      } else {
        return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
      }
      /* v23: dòng Neon đã ghi xong — lỗi nhật ký/hộp không biến
         thành lỗi thao tác (bấm lại là ghi đôi). */
      try {
        connAudit(user, action, conn, `Bảng ${tableId}`);
        conn.updatedAt = new Date().toISOString();
        await connSaveAndWait();
      } catch (e) { console.error('[connections] nhật ký CRUD Neon lỗi:', e.message); }
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      dataCache.clear(); /* số màn liên quan lấy lại ngay */
      return sendJson(req, res, 200, Object.assign(listPayload(), { ok: true, ...out }));
    }
    const m = p.match(/^\/api\/connections\/([0-9a-f-]{36})(?:\/(test|toggle|scan|scopes))?$/i);
    if (!m) return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
    const conn = data.connections.find(c => c.id === m[1]);
    if (!conn) return sendJson(req, res, 404, { error: 'Không còn cổng kết nối này.' });
    if (m[2] === 'test' && req.method === 'POST') {
      if (isNeonConn(conn) && conn.enabled !== false && conn.secret) {
        await scanAndApply(conn, user.name || 'Admin');
      }
      let result;
      try { result = await testConnection(conn); }
      catch (err) { result = { ok: false, message: err.message }; }
      conn.lastTest = Object.assign({ at: new Date().toISOString() }, result);
      if (conn.type === 'pancake-pos' && (conn.selectedScopeIds || []).length) conn.lastSync = conn.lastTest;
      conn.updatedAt = conn.lastTest.at;
      connAudit(user, 'Kiểm tra đọc thử', conn, result.message);
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), result }));
    }
    if (m[2] === 'scan' && req.method === 'POST') {
      const scan = await scanAndApply(conn, user.name || 'Admin');
      conn.updatedAt = new Date().toISOString();
      conn.updatedBy = user.name || 'Admin';
      connAudit(user, isNeonConn(conn) ? 'Quét tất cả bảng Neon' : 'Quét quyền shop/tài khoản', conn, scan.message);
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), scan }));
    }
    if (m[2] === 'scopes' && req.method === 'POST') {
      if (!scopeKind(conn)) throw new Error('Loại kết nối này không có shop/tài khoản để chọn.');
      if (isNeonConn(conn)) await scanAndApply(conn, user.name || 'Admin');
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
      connAudit(user, isNeonConn(conn) ? 'Kết nối tất cả bảng Neon' : 'Chọn shop/tài khoản đồng bộ', conn,
        isNeonConn(conn)
          ? `Đã kết nối tất cả ${selection.selected.length} bảng, không tick chọn`
          : `Chỉ đồng bộ ${selection.selected.length} ${scopeLabel(conn)}${names.length ? ': ' + names.join(', ') : ''}`
        + (selection.removed.length
          ? ` · Bỏ chọn ${selection.removed.length}, ${selection.keepData ? 'giữ dữ liệu cũ' : 'yêu cầu xóa dữ liệu đã đồng bộ của mục bỏ chọn'}`
          : '')
        + (sync ? ' · ' + sync.message : ''));
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), selection, sync }));
    }
    if (m[2] === 'toggle' && req.method === 'POST') {
      conn.enabled = !!body.enabled;
      conn.updatedAt = new Date().toISOString();
      conn.updatedBy = user.name || 'Admin';
      connAudit(user, conn.enabled ? 'Bật cổng' : 'Tắt cổng', conn, conn.enabled ? 'Đã bật' : 'Đã tắt');
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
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
      else if (scopeKind(conn) && (beforeIdentity !== afterIdentity || body.scanScopes || isNeonConn(conn))) {
        scan = await scanAndApply(conn, user.name || 'Admin');
      }
      if (Array.isArray(body.selectedScopeIds) || isNeonConn(conn)) {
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
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), scan, detected: resolved.detected }));
    }
    if (!m[2] && req.method === 'DELETE') {
      if (body.confirm !== true) return sendJson(req, res, 400, { error: 'Cần xác nhận xóa cổng kết nối.' });
      data.connections = data.connections.filter(c => c.id !== conn.id);
      connAudit(user, 'Xóa cổng', conn, `${CONN_TYPES[conn.type]} · ${conn.dept}`);
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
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

function cacheControl(filePath, reqUrl) {
  if (filePath === INDEX_FILE) return 'no-cache';
  /* v2.201226.25: service worker/manifest không cache dài, bản mới tới máy ngay. */
  if (/[/\\](sw\.js|manifest\.webmanifest)$/.test(filePath)) return 'no-cache';
  if (filePath.includes(`${path.sep}assets${path.sep}`)) {
    /* v72: app.js/app.css có ?v=<hash nội dung> nên cache
       immutable 1 năm an toàn; bản mới đổi hash là URL mới. */
    if (/[?&]v=[a-f0-9]{8,}/i.test(String(reqUrl || '')))
      return 'public, max-age=31536000, immutable';
    return 'public, max-age=86400, stale-while-revalidate=604800';
  }
  return 'public, max-age=3600';
}
/* v72: nén sẵn app.js/app.css một lần, giữ trong RAM theo ETag;
   trước đây mỗi lượt tải nén gzip lại 3,2MB JS từ đầu. */
const compressedStaticCache = new Map();
function compressedStatic(filePath, etag, encoding) {
  const key = filePath + '|' + etag + '|' + encoding;
  let hit = compressedStaticCache.get(key);
  if (hit) return hit;
  hit = fs.promises.readFile(filePath).then(buf => new Promise((resolve, reject) => {
    const done = (err, out) => err ? reject(err) : resolve(out);
    if (encoding === 'br')
      zlib.brotliCompress(buf, { params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }, done);
    else zlib.gzip(buf, { level: 6 }, done);
  })).catch(err => { compressedStaticCache.delete(key); throw err; });
  compressedStaticCache.set(key, hit);
  while (compressedStaticCache.size > 24)
    compressedStaticCache.delete(compressedStaticCache.keys().next().value);
  return hit;
}
function warmCompressedStatic() {
  for (const name of ['app.js', 'app.css']) {
    const file = path.join(PUBLIC_DIR, 'assets', name);
    fs.stat(file, (err, stat) => {
      if (err || !stat.isFile()) return;
      const etag = `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"`;
      compressedStatic(file, etag, 'br').catch(() => {});
      compressedStatic(file, etag, 'gzip').catch(() => {});
    });
  }
}

function serveFile(req, res, filePath, stat) {
  const ext = path.extname(filePath).toLowerCase();
  const etag = `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"`;
  const headers = {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': cacheControl(filePath, req.url),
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
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const encoding = /\bbr\b/.test(acceptEncoding) ? 'br'
    : /\bgzip\b/.test(acceptEncoding) ? 'gzip' : '';
  if (encoding && COMPRESSIBLE.has(ext) && stat.size > 1024) {
    compressedStatic(filePath, etag, encoding).then(buf => {
      headers['Content-Encoding'] = encoding;
      headers.Vary = 'Accept-Encoding';
      headers['Content-Length'] = buf.length;
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : buf);
    }).catch(() => {
      headers['Content-Length'] = stat.size;
      res.writeHead(200, headers);
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(filePath).pipe(res);
    });
    return;
  }
  headers['Content-Length'] = stat.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  fs.createReadStream(filePath).pipe(res);
}



/* ===== Tiến trình con backend cũ nội bộ =====
   Spawn backend/app-cu/server.js trên cổng trống 127.0.0.1; env kế
   thừa nguyên (Neon/POS/Google/PIN secret đặt trên Render), chỉ ghi
   đè PORT/HOST + VITOT_LEGACY_BACKGROUND. Con chết: log rõ, healthz
   legacyReady=false, tự spawn lại giãn cách; giao diện không treo. */
const { spawn } = require('node:child_process');
function legacyReady() {
  if (!LEGACY_INTERNAL) return true; /* upstream ngoài có chủ đích */
  return !!legacyState.ready;
}
/* v2.201226.22: legacyError database phải là trạng thái HIỆN TẠI,
   không phải lịch sử log. Trước đây mọi dòng stderr chứa
   Neon/Postgres/DATABASE_URL (kể cả pool idle bị Neon cắt, lỗi
   thoáng qua đã tự hồi, cảnh báo cầu tạm lúc khởi động) ghim
   BACKEND_DATABASE_ERROR vĩnh viễn trong healthz dù app/DB đang
   chạy thật — probe HTTP chỉ chạy khi backend chưa ready nên
   không bao giờ xóa. Nay dòng log DB chỉ đánh dấu nghi ngờ và
   hẹn probe SELECT 1 thật qua /api/internal/db-health (cache,
   gộp lượt, đêm yên tĩnh không tự đánh thức Neon); probe đạt
   thì xóa lỗi, probe hỏng mới giữ BACKEND_DATABASE_ERROR. */
function legacyErrorNow() {
  if (legacyState.error) return legacyState.error;
  return legacyState.dbError ? 'BACKEND_DATABASE_ERROR' : '';
}
function bkkMinutesNow() {
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok',
      hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    return Number(p.find(x => x.type === 'hour').value) * 60
      + Number(p.find(x => x.type === 'minute').value);
  } catch { return 12 * 60; }
}
function probeLegacyDb(force) {
  if (!LEGACY_INTERNAL || !legacyState.port || !legacyState.ready
      || legacyState.dbProbing) return Promise.resolve(legacyState.dbHealth);
  const lastAt = legacyState.dbHealth ? legacyState.dbHealth.atMs : 0;
  if (!force && Date.now() - lastAt < 60000)
    return Promise.resolve(legacyState.dbHealth);
  legacyState.dbProbing = true;
  return new Promise(resolve => {
    const payload = '{}';
    const rq = http.request({ host: '127.0.0.1', port: legacyState.port,
      path: '/api/internal/db-health', method: 'POST', timeout: 20000,
      headers: { 'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        'X-Vitot-Internal': INTERNAL_SYNC_SECRET } }, rs => {
      let data = '';
      rs.setEncoding('utf8');
      rs.on('data', d => { data += d; if (data.length > 65536) rq.destroy(); });
      rs.on('end', () => {
        legacyState.dbProbing = false;
        let j = null; try { j = JSON.parse(data); } catch {}
        if (rs.statusCode === 200 && j && typeof j.ok === 'boolean') {
          legacyState.dbHealth = { ok: j.ok, atMs: Date.now(),
            at: new Date().toISOString(), depts: j.depts || {} };
          legacyState.dbError = !j.ok;
          if (j.ok) legacyState.dbSuspectAt = 0;
        }
        resolve(legacyState.dbHealth);
      });
    });
    rq.on('timeout', () => { legacyState.dbProbing = false; rq.destroy(); resolve(legacyState.dbHealth); });
    rq.on('error', () => { legacyState.dbProbing = false; resolve(legacyState.dbHealth); });
    rq.end(payload);
  });
}
function scheduleLegacyDbProbe(delayMs) {
  if (legacyState.dbProbeTimer) return;
  let delay = delayMs == null ? 5000 : delayMs;
  /* Probe hỏng tự log dòng SELECT 1 lỗi -> nghi ngờ lại; giãn tối
     thiểu 60 giây giữa hai probe hỏng để không vòng lặp gọi DB. */
  const h = legacyState.dbHealth;
  if (h && !h.ok) delay = Math.max(delay, 60000 - (Date.now() - h.atMs));
  legacyState.dbProbeTimer = setTimeout(() => {
    legacyState.dbProbeTimer = null;
    probeLegacyDb(true).catch(() => {});
  }, delay);
  legacyState.dbProbeTimer.unref();
}
function probeLegacy() {
  if (!legacyState.port || legacyState.probing) return Promise.resolve(!!legacyState.ready);
  legacyState.probing = true;
  return new Promise(resolve => {
    const rq = http.get({ host: '127.0.0.1', port: legacyState.port, path: '/', timeout: 2000 }, rs => {
      rs.resume();
      if (!legacyState.ready) console.log(`[legacy] Backend cũ nội bộ sẵn sàng tại 127.0.0.1:${legacyState.port} (lịch nền ${LEGACY_BACKGROUND ? 'BẬT' : 'tắt'}).`);
      legacyState.ready = true; legacyState.restarts = 0; legacyState.error = ''; legacyState.exitCode = null; legacyState.probing = false;
      scheduleLegacyDbProbe(1000);
      resolve(true);
    });
    rq.on('timeout', () => { legacyState.probing = false; if(!legacyState.error) legacyState.error='BACKEND_PROBE_TIMEOUT'; rq.destroy(); resolve(false); });
    rq.on('error', () => { legacyState.ready = false; legacyState.probing = false; if(!legacyState.error) legacyState.error='BACKEND_NOT_LISTENING'; resolve(false); });
  });
}
const LEGACY_BACKEND_FILE = path.join(ROOT, 'backend', 'app-cu', 'server.js');
function spawnLegacy(port) {
  if (!fs.existsSync(LEGACY_BACKEND_FILE)) {
    legacyState.ready = false; legacyState.child = null; legacyState.port = 0;
    legacyState.error = 'BACKEND_FILE_MISSING';
    console.error('[legacy] THIẾU backend/app-cu/server.js trong bản deploy — đăng nhập PIN không thể chạy. Đẩy đủ thư mục backend/ lên Git rồi deploy lại. Env có đặt cũng không thay được file backend.');
    return;
  }
  const env = Object.assign({}, process.env, {
    PORT: String(port), HOST: '127.0.0.1',
    VITOT_HOME_ROLE: HOME_ROLE85,
    VITOT_LEGACY_BACKGROUND: LEGACY_BACKGROUND ? '1' : '0',
    VITOT_SHIPNOTE_BACKGROUND: SHIPNOTE_BACKGROUND ? '1' : '0',
    VITOT_INTERNAL_SYNC_SECRET: INTERNAL_SYNC_SECRET
  });
  delete env.VITOT_UPSTREAM;
  const child = spawn(process.execPath, [LEGACY_BACKEND_FILE], {
    cwd: path.join(ROOT, 'backend', 'app-cu'), env, stdio: ['ignore', 'pipe', 'pipe']
  });
  legacyState.child = child; legacyState.port = port; legacyState.ready = false; legacyState.error = 'BACKEND_STARTING';
  const pipe = (stream, isErr) => {
    let buf = '';
    stream.on('data', d => {
      buf += d; const lines = buf.split('\n'); buf = lines.pop();
      for (const line of lines) if (line.trim()) {
        if (/Cannot find module|MODULE_NOT_FOUND/.test(line)) legacyState.error='BACKEND_MODULE_NOT_FOUND';
        else if (/EADDRINUSE/.test(line)) legacyState.error='BACKEND_PORT_IN_USE';
        else if (isErr && /password authentication failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|Connection terminated|server closed the connection|too many connections|quota.*exceed|exceeded.*quota|Kiểm tra SELECT 1 .* lỗi|về cầu tạm Google Sheets/i.test(line)
            && !/pool lỗi nền/i.test(line)) {
          /* Chỉ nghi ngờ, chưa kết luận: probe SELECT 1 quyết định
             healthz. Pool idle bị Neon cắt là bình thường, pool tự
             tạo kết nối mới — không phải lỗi database hiện tại. */
          legacyState.dbSuspectAt = Date.now();
          scheduleLegacyDbProbe(5000);
        }
        (isErr ? console.error : console.log)('[legacy]', line);
      }
    });
  };
  pipe(child.stdout, false); pipe(child.stderr, true);
  child.on('error', err => { legacyState.error='BACKEND_SPAWN_ERROR'; console.error('[legacy] Không spawn được backend cũ:', err.message); });
  child.on('exit', (code, signal) => {
    legacyState.ready = false; legacyState.exitCode = code;
    if (!legacyState.error || legacyState.error==='BACKEND_STARTING') legacyState.error='BACKEND_EXITED';
    if (legacyState.child === child) legacyState.child = null;
    console.error(`[legacy] Backend cũ nội bộ đã thoát (code=${code} signal=${signal || ''}). Giao diện vẫn chạy, healthz legacyReady=false.`);
    if (!legacyState.stopping) {
      legacyState.restarts += 1;
      const delay = Math.min(30000, 1000 * Math.pow(2, Math.min(5, legacyState.restarts - 1)));
      console.error(`[legacy] Spawn lại sau ${delay}ms (lần ${legacyState.restarts}).`);
      setTimeout(() => { if (!legacyState.stopping) spawnLegacy(port); }, delay).unref();
    }
  });
  setTimeout(probeLegacy, 300).unref();
}
function startLegacyBackend() {
  if (!LEGACY_INTERNAL) {
    console.log(`[legacy] VITOT_UPSTREAM đặt rõ (${UPSTREAM_EXPLICIT}): dùng backend ngoài (dự phòng/rollback), không spawn nội bộ.`);
    return;
  }
  setInterval(() => { if (vitotInOperatingWindow() && !legacyState.ready && legacyState.port) probeLegacy(); }, 5000).unref();
  /* Probe DB định kỳ 5 phút chỉ trong khung vận hành
     08:00–21:00 Bangkok; ngoài khung không đánh thức Neon
     chỉ để đo healthz. */
  setInterval(() => {
    if (legacyState.ready && vitotInOperatingWindow()) probeLegacyDb(false).catch(() => {});
  }, 5 * 60 * 1000).unref();
  const fixed = Number(process.env.VITOT_LEGACY_PORT || 0);
  if (fixed > 0) { spawnLegacy(fixed); return; }
  const probe = net.createServer();
  probe.once('error', err => console.error('[legacy] Không lấy được cổng nội bộ:', err.message));
  probe.listen(0, '127.0.0.1', () => {
    const port = probe.address().port;
    probe.close(() => spawnLegacy(port));
  });
}

/* ===== Backend app cũ gộp nội bộ (v35) =====
   /api/legacy/* chuyển tiếp kèm token phiên phía server sang backend
   cũ (tiến trình con nội bộ, hoặc VITOT_UPSTREAM khi rollback).
   Đọc/ghi mặc định mở; quyền từng endpoint do backend cũ quyết định
   theo tài khoản đăng nhập, app này không mở thêm quyền nào.
   Khóa khẩn cấp: VITOT_WRITES=0 chặn mọi ghi qua cầu này (423). */
const LEGACY_DEPT_ENDPOINTS = {
  admin:['/api/dashboard','/api/staff','/api/settings/connections-status'],
  giamdoc:['/api/dashboard','/api/staff'],
  quantri:['/api/dashboard','/api/audit'],
  hcns:['/api/staff','/api/att/board','/api/att/report'],
  sale:['/api/sale/overview','/api/sale/schedule','/api/att/mine'],
  kho:['/api/kho/dashboard','/api/kho/inventory','/api/kho/slips'],
  vandon:['/api/ship-pos/orders','/api/ship-home/dvvc/orders'],
  ship:['/api/ship-pos/orders','/api/ship-pos/my-today','/api/ship-pos/my-stats','/api/ship-pos/cod-recon'],
  thungan:['/api/emergency/cod','/api/ship-pos/cod-recon'],
  ketoan:['/api/emergency/cod','/api/ship-pos/cod-recon'],
  'ketoan-th':['/api/admin/profit','/api/dashboard'],
  mkt:['/api/sale/overview'],
  shopee:['/api/pos-sync/status','/api/dashboard']
};
async function handleLegacy(req,res,url){
  const sess=getSession(req);
  if(!sess) return sendJson(req,res,401,{error:'Chưa đăng nhập.',code:'NO_SESSION'});
  const user=await resolveSessionUser(req,sess).catch(()=>null);
  if(!user) return sendJson(req,res,401,{error:'Phiên đã hết hạn, nhập PIN để đăng nhập lại.',code:'SESSION_EXPIRED'});
  if(url.pathname==='/api/legacy/status'){
    return sendJson(req,res,200,{ok:true,mergedBackend:true,version:APP_VERSION,
      mode:LEGACY_INTERNAL?'internal':'upstream',legacyReady:legacyReady(),legacyError:legacyErrorNow(),legacyRestarts:legacyState.restarts,legacyEnv:legacyEnvPresence(),canonicalHost:'vitot.onrender.com',upstreamIgnored:UPSTREAM_IGNORED,
      legacyBackground:LEGACY_BACKGROUND,dept:user.dept,writesEnabled:WRITES_ENABLED,
      endpoints:LEGACY_DEPT_ENDPOINTS[user.dept]||[]});
  }
  const target=url.pathname.replace(/^\/api\/legacy/,'/api')+(url.search||'');
  req.__vhUser=user; /* v40 đo hoạt động */
  req.__rt={kind:'legacy',dept:user.dept,target:target.split('?')[0]};
  if(req.method!=='GET' && req.method!=='HEAD' && !WRITES_ENABLED){
    return sendJson(req,res,423,{ok:false,code:'WRITES_LOCKED',
      error:'Đang khóa ghi khẩn cấp (VITOT_WRITES=0), chưa ghi dữ liệu.'});
  }
  let body=null, rawHeaders=null;
  const rawPhoto=req.method==='POST'&&['/api/drive/photo','/api/ship-pos/bill-photo'].includes(target.split('?')[0])
    &&/^image\/(jpeg|png|webp)$/i.test(String(req.headers['content-type']||'').split(';')[0].trim());
  if(rawPhoto){
    body=await readRawBody(req,3*1024*1024).catch(err=>({__err:err.message}));
    if(body.__err) return sendJson(req,res,400,{error:body.__err});
    rawHeaders={'Content-Type':String(req.headers['content-type']).split(';')[0].trim().toLowerCase()};
  }else if(req.method!=='GET' && req.method!=='HEAD'){
    body=await readBody(req,/\/api\/(drive\/photo|kho\/photo|kho\/slip-photo|weigh\/photo|sale\/promos\/photo|ship-pos\/bill-photo|delivery\/photo)$/.test(target.split('?')[0])?4*1024*1024:1024*1024).catch(err=>({__err:err.message}));
    if(body.__err) return sendJson(req,res,400,{error:body.__err});
  }
  /* v63 KHẨN: chính sách khóa lịch máy chủ chặn mọi ghi lịch
     của nhân viên qua cầu legacy, kể cả client cũ chưa F5 và
     kể cả backend cũ chưa đồng bộ. Quản lí đăng kí HỘ người
     khác (forName khác mình) giữ nguyên; tự đăng kí thì khóa. */
  {
    const targetPath=target.split('?')[0];
    const SCHED_WRITE=['/api/sale/schedule','/api/work-schedule',
      '/api/att/mode','/api/sale/ot'];
    if(req.method==='POST'&&SCHED_WRITE.includes(targetPath)
        &&!isAdminLike(user)){
      let data=null; try{data=connLoad();}catch{}
      if(data&&!schedulePolicy(data).open){
        const forName=String((body&&body.forName)||'').trim();
        const byManager=forName&&forName!==user.name
          &&(/quản lí|quản lý|giám sát|manager|supervisor/i.test(String(user.role||''))
            ||['hcns','giamdoc'].includes(user.dept));
        if(!byManager)
          return sendJson(req,res,403,{ok:false,code:'SCHEDULE_LOCKED',
            error:'Đăng kí lịch đang khóa, liên hệ quản lí.',
            schedulePolicy:schedulePolicy(data)});
      }
    }
  }
  try{
    /* v44 mắt/Copy không báo chưa có mã nguồn: client gửi kèm
       tên+bộ phận; mã thiếu/không phải mã nguồn thì tra /api/staff
       backend cũ đúng người rồi mới reveal theo legacy_id. */
    if(req.method==='POST'&&['/api/staff/pin/reveal','/api/staff/pos-key','/api/staff/pos-key/check'].includes(target)&&body
        &&!staffSourceIdOf(body)&&body.name){
      const listUp=await upstream(req,'GET','/api/staff',null,sess.rec.token);
      const list=listUp.json&&Array.isArray(listUp.json.staff)?listUp.json.staff:[];
      const byName=list.filter(x=>hrNormKey(x.name)===hrNormKey(body.name));
      const byDept=byName.filter(x=>!body.dept
        ||canonicalDeptKey(x.boPhan||x.dept)===canonicalDeptKey(body.dept));
      const hit=byDept.length===1?byDept[0]:(byName.length===1?byName[0]:null);
      if(hit&&hit.id)body={...body,id:hit.id,staffId:hit.id};
      else if(byName.length>1)
        return sendJson(req,res,409,{error:'Có nhiều nhân viên trùng tên, chưa xác định đúng tài khoản PIN. Kiểm tra lại bộ phận của nhân viên.'});
    }
    const up=await upstream(req,req.method,target,body,sess.rec.token,rawHeaders);
    /* v23: ghi qua backend xong bỏ đệm dữ liệu 15 phút ngay, màn
       khác tải lại thấy số mới thay vì số cũ. */
    if(req.method!=='GET'&&req.method!=='HEAD'&&up.status<400) invalidateDataCacheFor(target);
    /* v73: lưu Key POS xong phải bỏ đệm nhân sự 30 giây, tải lại
       ngay thấy Đã cài từ máy chủ thay vì trạng thái cũ Chưa cài. */
    if(req.method==='POST'&&target==='/api/staff/pos-key'&&up.status<400)
      legacyStaffCache={at:0,rows:null};
    if(/\/api\/staff\/(pin\/reveal|temp-pin|reset-pin)$/.test(target)) res.setHeader('Cache-Control','no-store');
    /* v44 dự phòng: người vừa tạo trực tiếp Neon/backend chưa nạp
       state thì Admin đọc PIN mã hóa từ Neon Nhân viên, giải mã
       phía server, ghi nhật ký không giá trị. */
    if(req.method==='POST'&&target==='/api/staff/pin/reveal'
        &&up.status>=400&&user.admin&&body&&(body.id||body.name)){
      const c=envNeonConn('nhanvien');
      if(c){
        try{
          let rows=staffSourceIdOf(body)?await neonQuery(c,
            'SELECT legacy_id, full_name, dept, pin FROM staff WHERE legacy_id=$1',
            [staffSourceIdOf(body)]):[];
          if(!rows.length&&body.name)rows=await neonQuery(c,
            'SELECT legacy_id, full_name, dept, pin FROM staff WHERE full_name=$1 AND dept=$2',
            [String(body.name),staffDeptLabel(body.dept)]);
          const hit=rows.length===1?rows[0]:null;
          const storedPin=hit?String(hit.pin||'').trim():'';
          const pin=/^\d{4,6}$/.test(storedPin)?storedPin:decryptStaffPin(storedPin);
          if(pin){
            /* Bản mã hóa cũ: ghi lại đúng số thẳng ngay khi Admin xem. */
            if(storedPin.startsWith(PIN_ENC_PREFIX)){
              try{await neonQuery(c,'UPDATE staff SET pin=$2 WHERE legacy_id=$1',[hit.legacy_id,pin]);}catch{}
            }
            try{connAudit(user,'Xem PIN nhân viên',null,
              'Đã xem PIN của '+hit.full_name+' ('+hit.dept+')');connSave();}catch{}
            return sendJson(req,res,200,{ok:true,pin,kind:'main',
              pinStatus:'Đã đặt',expiresAt:0,hideAfterSeconds:10,
              sourceId:hit.legacy_id});
          }
        }catch{}
      }
    }
    const ctype=String((up.headers&&up.headers['content-type'])||'');
    if(up.buffer&&up.buffer.length&&!/application\/json/i.test(ctype)){
      const headers={'Content-Type':ctype||'application/octet-stream',
        'Content-Length':up.buffer.length,'Cache-Control':'private, max-age=86400',
        'X-Content-Type-Options':'nosniff'};
      if(up.headers.etag)headers.ETag=up.headers.etag;
      res.writeHead(up.status,headers);
      return res.end(req.method==='HEAD'?undefined:up.buffer);
    }
    /* Mọi ghi làm đổi hồ/Đơn của tôi đều báo SSE: gồm proof-captured
       (mở 4 nút) và Vận đơn gán loạt — thiếu hai đường này thì màn
       Ship/Admin/Vận đơn còn lại giữ số cũ tới lượt poll dự phòng. */
    if(req.method==='POST'&&up.status<400
        &&(/^\/api\/ship-pos\/(claim|unclaim|confirm|outcome|bill-photo|proof-captured)$/.test(target.split('?')[0])
          ||target.split('?')[0]==='/api/vandon/assign')) {
      const actionPath=target.split('?')[0];
      const action=actionPath==='/api/vandon/assign'?'assign'
        :actionPath.replace('/api/ship-pos/','');
      const assignedIds=action==='assign'&&up.json&&Array.isArray(up.json.assigned)
        ?up.json.assigned:[];
      const orderIds=[...new Set((assignedIds.length?assignedIds
        :(body&&Array.isArray(body.orderIds)?body.orderIds:[body&&body.orderId]))
        .map(Number).filter(n=>Number.isInteger(n)&&n>0))].slice(0,100);
      shipHubBroadcast('pool-changed',{source:'app',at:new Date().toISOString(),
        action,orderId:orderIds[0]||null,orderIds});
    }
    const j=Object.assign({},up.json||{});
    if(j.error) j.error=cleanAuthError(j.error,'Chưa thực hiện được, đã báo Admin.');
    return sendJson(req,res,up.status,j);
  }catch(err){ return sendJson(req,res,502,{error:err.message,code:'UPSTREAM_DOWN'}); }
}

/* v82: Ship nhận đổi trạng thái POS qua SSE.
   - Không webhook (v27): MỘT poll status-only dùng chung cho mọi Ship,
     chỉ chạy khi có ít nhất một màn Ship đang mở.
     Nhịp thích ứng 5/15/30 giây theo thay đổi, lỗi backoff giữ hồ cũ.
   Delta chỉ là tín hiệu giao diện; claim/confirm vẫn kiểm POS tươi. */
const shipEventClients = new Set();
const shipHub = { timer:null, busy:false, failures:0, lastSignature:'',
  statuses:new Map(), lastPollAt:0, lastError:'', polls:0, posCalls:0,
  unchanged:0, nextPollMs:5000 }; /* v27 không webhook, nhịp thích ứng */
function shipHubBroadcast(event, data) {
  const frame = 'event: '+event+'\ndata: '+JSON.stringify(data)+'\n\n';
  for (const client of [...shipEventClients]) {
    try { client.res.write(frame); } catch { shipEventClients.delete(client); }
  }
}
function shipHubPollDelay() {
  /* v27: lỗi backoff 5→10→20→30s giữ hồ cũ; có thay đổi 5s,
     không đổi 15s rồi 30s. Ngoài khung chỉ hẹn kiểm tra lại 60s. */
  /* v100 có màn Ship/Vận đơn mở (client SSE) thì poll cả ngoài 21:00; không client thì schedule tự dừng */
  if (shipHub.failures) return Math.min(30000, 5000 * Math.pow(2, shipHub.failures-1));
  return 5000; /* v90 một lượt POS dùng chung mỗi 5 giây khi có màn Ship/Vận đơn mở */
}
function shipHubSchedule(delay) {
  if (shipHub.timer) clearTimeout(shipHub.timer);
  shipHub.timer = null;
  if (!shipEventClients.size) return;
  shipHub.timer = setTimeout(() => { shipHubPoll().catch(()=>{}); },
    Math.max(250, delay == null ? shipHubPollDelay() : delay) + Math.floor(Math.random()*250));
  shipHub.timer.unref();
}
async function shipHubPoll() {
  if (!shipEventClients.size || shipHub.busy) {
    shipHubSchedule(); return; } /* v100 chỉ poll khi có màn Ship/Vận đơn mở, kể cả ngoài 21:00 */
  shipHub.busy = true;
  try {
    const fakeReq = { headers:{ 'user-agent':'VitotShipStatusHub' },
      socket:{ remoteAddress:'127.0.0.1' } };
    const up = await upstream(fakeReq, 'POST',
      '/api/internal/ship-pos/status-snapshot', { force:true }, null,
      { 'X-Vitot-Internal':INTERNAL_SYNC_SECRET });
    if (up.status !== 200 || !up.json || up.json.ok === false)
      throw new Error((up.json && up.json.error) || ('HTTP '+up.status));
    shipHub.polls++; shipHub.posCalls += Number(up.json.calls) || 0;
    shipHub.lastPollAt = Date.now(); shipHub.failures = 0; shipHub.lastError = '';
    if (up.json.changed || (shipHub.lastSignature
        && up.json.signature !== shipHub.lastSignature)) {
      shipHub.unchanged = 0;
    } else shipHub.unchanged++;
    shipHub.nextPollMs = 5000; /* v90 không giãn 15/30 giây làm đơn nhảy chậm */
    const next = new Map();
    for (const o of up.json.orders || []) next.set(Number(o.id), o);
    if (up.json.signature !== shipHub.lastSignature) {
      const changed = [];
      /* v100 restart: lượt đầu không còn gieo nền im lặng; phát
         toàn bộ snapshot hiện tại để client đang mở tự cập nhật. */
      for (const [id,o] of next) {
        const old = shipHub.statuses.get(id);
        if (!old || Number(old.status) !== Number(o.status)
            || String(old.updatedAt || '') !== String(o.updatedAt || '')
            || String(old.internalNote || '') !== String(o.internalNote || '')
            || String(old.partnerName || '') !== String(o.partnerName || ''))
          changed.push(o);
      }
      for (const [id,o] of shipHub.statuses)
        if (!next.has(id) && [8,9,2].includes(Number(o.status)))
          changed.push({ id, status:null, statusName:'Đã rời hồ Đang đóng/Chờ chuyển', removed:true });
      if (changed.length) shipHubBroadcast('pos-status',
        { source:'poll', at:new Date().toISOString(), orders:changed.slice(0,250),
          signature:up.json.signature });
    }
    shipHub.statuses = next; shipHub.lastSignature = up.json.signature || '';
  } catch (e) {
    shipHub.failures++; shipHub.lastError = String(e.message || e).slice(0,180);
  } finally {
    shipHub.busy = false; shipHubSchedule();
  }
}
async function handleShipEvents(req,res) {
  const sess=getSession(req);
  if(!sess) return sendJson(req,res,401,{error:'Chưa đăng nhập.',code:'NO_SESSION'});
  const user=await resolveSessionUser(req,sess).catch(()=>null);
  if(!user) return sendJson(req,res,401,{error:'Phiên đã hết hạn, nhập PIN để đăng nhập lại.',code:'SESSION_EXPIRED'});
  if(user.dept!=='ship'&&user.dept!=='vandon'&&!isAdminLike(user))
    return sendJson(req,res,403,{error:'Chỉ Ship/Vận đơn nhận cập nhật hồ đơn.'});
  res.writeHead(200,{ 'Content-Type':'text/event-stream; charset=utf-8',
    'Cache-Control':'no-store', Connection:'keep-alive',
    'X-Accel-Buffering':'no', 'X-Content-Type-Options':'nosniff' });
  const client={res,userId:user.id,dept:user.dept};
  shipEventClients.add(client);
  res.write('retry: 3000\n');
  res.write('event: hello\ndata: '+JSON.stringify({
    signature:shipHub.lastSignature, clients:shipEventClients.size,
    webhookConfigured:false, /* v27 không webhook */
    pollMs:shipHubPollDelay(), at:new Date().toISOString() })+'\n\n');
  const heartbeat=setInterval(()=>{ try{res.write(': ping\n\n');}catch{} },25000);
  heartbeat.unref();
  const close=()=>{ clearInterval(heartbeat); shipEventClients.delete(client);
    if(!shipEventClients.size&&shipHub.timer){clearTimeout(shipHub.timer);shipHub.timer=null;} };
  req.on('close',close); res.on('close',close);
  shipHubSchedule(250);
}
const server = http.createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  } catch {
    sendJson(req, res, 400, { ok: false, error: 'Bad request' });
    return;
  }
  activityWatch(req, res, url); /* v40 đo hoạt động 06:00–22:00 */
  /* v85 khóa ghi tầng route: secondary/VITOT_WRITES=0 chặn mọi
     POST/PUT/PATCH/DELETE trừ đăng nhập/đăng xuất/presence. */
  if (!WRITES_ENABLED && !['GET','HEAD','OPTIONS'].includes(req.method)
      && !['/api/auth/login','/api/auth/logout','/api/auth/presence',
        '/api/legacy/auth/login','/api/legacy/auth/logout'].includes(url.pathname)) {
    return sendJson(req, res, 423, { ok:false, code:'WRITES_LOCKED',
      error:'Nhà dự phòng chỉ đọc, chưa ghi dữ liệu.' });
  }

  /* v98: kiểm bản mới thật nhẹ, không kéo health/Neon. */
  if (url.pathname === '/api/version') {
    return sendJson(req, res, 200, { ok: true, version: APP_VERSION,
      operatingWindow: { active: vitotInOperatingWindow() } });
  }

  if (url.pathname === '/healthz' || url.pathname === '/health') {
    const ready = fs.existsSync(INDEX_FILE);
    sendJson(req, res, ready ? 200 : 503, {
      ok: ready,
      service: 'vitot',
      status: ready ? 'ok' : 'build-missing',
      version: APP_VERSION,
      mergedBackend: true,
      writesEnabled: WRITES_ENABLED,
      legacyMode: LEGACY_INTERNAL ? 'internal' : 'upstream',
      legacyReady: legacyReady(),
      legacyError: legacyErrorNow(),
      legacyDb: legacyState.dbHealth ? { ok: legacyState.dbHealth.ok, checkedAt: legacyState.dbHealth.at, depts: legacyState.dbHealth.depts } : null,
      legacyExitCode: legacyState.exitCode,
      legacyRestarts: legacyState.restarts,
      legacyEnv: legacyEnvPresence(),
      legacyBackground: LEGACY_BACKGROUND,
      shipnoteBackground: SHIPNOTE_BACKGROUND,
      homeRole: HOME_ROLE85, parentBackground: PARENT_BACKGROUND,
      activityEnabled: ACTIVITY_ENABLED85, metricsEnabled: METRICS_ENABLED85,
      operatingWindow: { timezone:'Asia/Bangkok', from:'08:00', to:'21:00', active: vitotInOperatingWindow() },
      /* v50: công tắc thiết bị đã giải quyết (chỉ bật/tắt + nguồn,
         không dữ liệu nhạy cảm) để kiểm live June tắt đã áp chưa. */
      devicePolicy: (() => { const v = devicePolicyFromStore();
        return v ? { deviceRegister: !!v.deviceRegister, source: v.source || '' } : null; })(),
      canonicalHost: 'vitot.onrender.com',
      upstreamIgnored: UPSTREAM_IGNORED
    });
    return;
  }

  if (url.pathname === '/api/ship-pos/events' && req.method === 'GET') {
    handleShipEvents(req,res).catch(err=>{console.error('[ship-events]',err&&err.message);
      if(!res.headersSent)sendJson(req,res,500,{error:'Chưa mở được cập nhật đơn.'});});
    return;
  }
  if (url.pathname.startsWith('/api/webhooks/pancake-pos') && req.method === 'POST') {
    return sendJson(req,res,410,{ok:false,error:'Webhook đã tắt.'}); /* v27 không webhook */
  }
  if (url.pathname === '/api/realtime/events' && req.method === 'GET') {
    handleRealtimeEvents(req,res).catch(err=>{console.error('[realtime-events]',err&&err.message);
      if(!res.headersSent)sendJson(req,res,500,{error:'Chưa mở được cập nhật trực tiếp.'});});
    return;
  }
  /* v13: công cụ migration Neon Kho ở backend cũ, client gọi thẳng
     /api/admin/migrate-kho — server chính phải chuyển tiếp qua cầu
     legacy (kèm token phiên), không rơi vào 404 cuối. Admin-only do
     backend cũ kiểm isAdmin; server chính không mở thêm quyền. */
  if (url.pathname === '/api/admin/migrate-kho' && req.method === 'POST') {
    rtWatch(req, res);
    const legacyUrl = new URL('/api/legacy/admin/migrate-kho' + (url.search || ''), url.origin);
    handleLegacy(req, res, legacyUrl).catch(err => {
      console.error('[migrate-kho]', err && err.message);
      if (!res.headersSent) sendJson(req, res, 500, { error: 'Chưa thực hiện được, đã báo Admin.' });
    });
    return;
  }
  if ((url.pathname === '/api/admin/activity'
      || url.pathname === '/api/admin/activity/export.csv')
      && req.method === 'GET') {
    handleAdminActivity(req, res, url).catch(err => {
      console.error('[activity]', err && err.message);
      if (!res.headersSent) sendJson(req, res, 500, { error: 'Chưa thực hiện được, đã báo Admin.' });
    });
    return;
  }
  if (url.pathname.startsWith('/api/legacy/')) {
    rtWatch(req, res);
    handleLegacy(req, res, url).catch(err => {
      console.error('[legacy]', err && err.message);
      if (!res.headersSent) sendJson(req, res, 500, { error: 'Chưa thực hiện được, đã báo Admin.' });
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
  if (url.pathname === '/api/workflow') {
    rtWatch(req, res);
    neonFeatureCtx.run('Luồng vận hành', () => handleWorkflow(req, res, url)).catch(err => {
      console.error('[workflow]', err && err.message);
      if (!res.headersSent) sendJson(req, res, 500, { error: 'Chưa thực hiện được, đã báo Admin.' });
    });
    return;
  }
  if (url.pathname === '/api/actions') {
    rtWatch(req, res);
    handleActions(req, res, url).catch(err => {
      console.error('[actions]', err && err.message);
      if (!res.headersSent) sendJson(req, res, 500, { error: 'Chưa thực hiện được, đã báo Admin.' });
    });
    return;
  }
  if (url.pathname === '/api/schedule-policy') {
    rtWatch(req, res);
    handleSchedulePolicy(req,res).catch(err=>{console.error('[schedule-policy]',err&&err.message);if(!res.headersSent)sendJson(req,res,500,{error:'Chưa thực hiện được, đã báo Admin.'});});
    return;
  }
  if (url.pathname === '/api/runtime-policy') {
    handleRuntimePolicy(req, res).catch(err => {
      console.error('[runtime-policy]', err && err.message);
      if (!res.headersSent) sendJson(req, res, 500, { error: 'Chưa thực hiện được, đã báo Admin.' });
    });
    return;
  }
  if (url.pathname === '/api/settings') {
    rtWatch(req, res);
    handleSystemSettings(req, res, url).catch(err => {
      console.error('[settings]', err && err.message);
      if (!res.headersSent) sendJson(req, res, 500, { error: 'Chưa thực hiện được, đã báo Admin.' });
    });
    return;
  }
  if (url.pathname === '/api/data' && req.method === 'GET') {
    neonFeatureCtx.run('Tải dữ liệu màn', () => handleData(req, res, url)).catch(err => {
      console.error('[data]', err && err.message);
      if (!res.headersSent) sendJson(req, res, 500, { error: 'Chưa thực hiện được, đã báo Admin.' });
    });
    return;
  }
  if (url.pathname.startsWith('/api/connections')) {
    rtWatch(req, res);
    neonFeatureCtx.run('Cài đặt / Kết nối', () => handleConnections(req, res, url)).catch(err => {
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
if (PARENT_BACKGROUND) {
  setTimeout(() => { if (vitotInOperatingWindow()) recheckConnectionScopes().catch(() => {}); },
    Math.min(SCOPE_RECHECK_MS, 60000)).unref();
  setInterval(() => { if (vitotInOperatingWindow()) recheckConnectionScopes().catch(() => {}); }, SCOPE_RECHECK_MS).unref();
}
/* v97: không còn timer kiểm lịch Shopee 30 giây. */
if (!PARENT_BACKGROUND) {
  console.log('[background] Lịch nền lớp giao diện tắt ở service này (nhà chính đặt VITOT_BACKGROUND=1 hoặc VITOT_LEGACY_BACKGROUND=1).');
}

startLegacyBackend();
initConnStore().catch(() => {}).finally(() => {
  server.listen(PORT, HOST, () => {
    warmCompressedStatic();
    console.log(`Vitot Web Service đang chạy tại http://${HOST}:${PORT}`);
    console.log(`Health check: http://${HOST}:${PORT}/healthz`);
  });
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Nhận ${signal}, đang tắt server...`);
  legacyState.stopping = true;
  /* v35: flush mọi ghi đang debounce (connSave 700ms) + đo truyền
     Neon + delta realtime đang gộp trước khi tắt — trước đây tắt
     máy trong cửa sổ debounce là mất thao tác đã báo OK. Trần 8s
     để không treo quá hạn Render gửi SIGKILL. */
  const flush = (async () => {
    try { for (const key of [...rtPending.keys()]) {
      const p = rtPending.get(key);
      if (p && p.timer) clearTimeout(p.timer);
      rtFlush(key);
    } } catch {}
    try { await connSaveAndWait(); } catch (e) {
      console.error('[shutdown] Chưa ghi bền được:', e && e.message);
    }
    try { await neonFlushMetrics(); } catch {}
    try { await activityFlush(); } catch {} /* v40 chỉ flush trong khung đo */
  })();
  await Promise.race([flush,
    new Promise(r => setTimeout(r, 8000).unref())]);
  if (legacyState.child) { try { legacyState.child.kill('SIGTERM'); } catch {} }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

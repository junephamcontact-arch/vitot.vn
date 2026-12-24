'use strict';
/* Module Quản trị & Tối ưu — domain thuần đợt 03 (Backend Roadmap).
   Activity/policy trích nguyên văn; ops.today/read-model/handler còn legacy,
   không tạo nguồn số thứ hai. */
const ACTIVITY_DUR_EDGES = [50, 100, 250, 500, 1000, 2000, 5000, 10000, 30000];
const activityClean = (v, max) => String(v || '')
  .replace(/[^\p{L}\p{N} ._/|-]/gu, '-').trim().slice(0, max || 80);
function createQuantriActivity({ activityStartDay, activityNow }) {
  const ACTIVITY_START_DAY = activityStartDay;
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
  return { activityParts, activityInWindow };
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
const RETENTION_DAYS = { auditImportant: 90, auditNormal: 30, login: 30 };
const RETENTION_IMPORTANT_RE = '(xóa|xoá|hủy|huỷ|phê duyệt|duyệt|chốt|thanh toán|cod|tiền|lương|pin|quyền|kết nối|neon|pos|gộp|bảo mật|khoá|khóa|nghỉ việc|kỷ luật|kỉ luật|thất thoát|bồi thường|đối soát|hoàn tiền|trừ kho|xuất kho|nhập kho|đăng xuất cưỡng bức)';
function archiveShouldRun(parts, cfg, last) {
  if (!cfg || cfg.enabled === false) return false;
  if (last && last.date === parts.date) return false;
  return parts.hm >= cfg.time;
}
function retentionImportant(action, detail) {
  return new RegExp(RETENTION_IMPORTANT_RE, 'i').test(String(action || '') + ' ' + String(detail || ''));
}
module.exports = { ACTIVITY_DUR_EDGES, activityClean, createQuantriActivity, activityActionOf, activityPercentile, RETENTION_DAYS, RETENTION_IMPORTANT_RE, archiveShouldRun, retentionImportant };

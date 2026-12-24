'use strict';
/* Module Shopee — domain thuần đợt 06 (Backend Roadmap).
   Cập nhật thủ công, không kéo tự động 23:00; thư mục 14 không động. */
const SHOPEE_TZ = 'Asia/Bangkok';
const SHOPEE_SHARED_KEY_WRITE = Object.freeze({
  spOrders:['shopee','kho'], spReturns:['shopee','kho'],
  spBatches:['shopee','kho'], spRecon:['shopee','ketoan','ketoan-th']
});
const SHOPEE_SHARED_KEY_READ = Object.freeze({
  spOrders:['shopee','kho','admin','giamdoc','quantri'],
  spReturns:['shopee','kho','admin','giamdoc','quantri'],
  spBatches:['shopee','kho','admin','giamdoc','quantri'],
  spRecon:['shopee','ketoan','ketoan-th','admin','giamdoc','quantri']
});
function shopeeCreds(c) {
  let o = {};
  try { o = JSON.parse(c.secret || '{}'); } catch {}
  if (!o.partnerId || !o.partnerKey || !o.shopId || !o.accessToken) {
    throw new Error('Shopee cần đủ Partner ID, Partner Key, Shop ID và Access Token.');
  }
  return o;
}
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
module.exports = { SHOPEE_TZ, SHOPEE_SHARED_KEY_WRITE, SHOPEE_SHARED_KEY_READ, shopeeCreds, bangkokParts, shiftDateKey, validScheduleTime, nextShopeeRunAt, normScopeId, isShopeeName, selectedScopeSnapshot };

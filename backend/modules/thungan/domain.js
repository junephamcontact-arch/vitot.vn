'use strict';
/* Module Thu ngân — domain thuần đợt 08 (Backend Roadmap).
   COD nộp 100%, phí trả riêng không trừ COD; thu ngân chỉ sửa
   partner_fee, không bao giờ shipping_fee. Handler còn legacy. */
const { POS_ST_CANCELED, POS_ST_DELETED, posMoneyOrNull } = require('../../integrations/pos/contract');
const shipHistNum = v => posMoneyOrNull(v);
const THUNGAN_SHARED_KEY_WRITE = Object.freeze({
  tnTien:['thungan','ketoan','ketoan-th'], tnDoiSoat:['thungan','ketoan','ketoan-th'],
  tnPhiQuay:['thungan','ketoan','ketoan-th'], tnCa:['thungan','ketoan','ketoan-th'],
  ktCod:['thungan','ketoan','ketoan-th'], ktCashier:['thungan','ketoan','ketoan-th']
});
const THUNGAN_SHARED_KEY_READ = Object.freeze({
  tnTien:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  tnDoiSoat:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  tnPhiQuay:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  tnCa:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  ktCod:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri'],
  ktCashier:['thungan','ketoan','ketoan-th','admin','giamdoc','quantri']
});
function shipCodDepositPub(r) {
  return { date: String(r.deposit_date || r.date || ''), shipId: String(r.ship_id || r.shipId || ''),
    shipName: String(r.ship_name || r.shipName || ''), amount: Number(r.amount) || 0,
    orders: Number(r.orders) || 0, at: String(r.at_text || r.at || ''),
    byName: String(r.by_name || r.byName || '') };
}
function createThunganDomain({ todayKey }) {
function shipCodAgeDays(date, today) {
  const a = Date.parse(String(date || '') + 'T12:00:00Z'), b = Date.parse(String(today || todayKey()) + 'T12:00:00Z');
  return Number.isFinite(a) && Number.isFinite(b) ? Math.max(0, Math.round((b - a) / 86400000)) : 0;
}
  return { shipCodAgeDays };
}
function shipHistEffectiveCod(r) {
  if ([5, POS_ST_CANCELED, POS_ST_DELETED].includes(Number(r.pos_status))) return 0;
  return shipHistNum(r.cod);
}
function shipTodayEffectiveFee(r) {
  const ps = Number(r.pos_status);
  if (ps === POS_ST_CANCELED || ps === POS_ST_DELETED) return 0;
  return shipHistNum(r.partner_fee);
}
module.exports = { THUNGAN_SHARED_KEY_WRITE, THUNGAN_SHARED_KEY_READ, shipCodDepositPub, createThunganDomain, shipHistEffectiveCod, shipTodayEffectiveFee };

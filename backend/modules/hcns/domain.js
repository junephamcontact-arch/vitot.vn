'use strict';
const { addDaysKey } = require('../../shared/time');
/* HCNS domain thuần: chuẩn hóa nội dung thông báo, trích nguyên văn v120. */
function cleanNotificationContent(content) {
  let t = String(content || '');
  t = t.replace(/\s*Ảnh:\s*https?:\/\/\S+/gi, '');
  t = t.replace(/\s*https?:\/\/\S+/gi, '');
  t = t.replace(/,?\s*mở app xem ảnh nhé/gi, '');
  t = t.replace(/\s*—\s*mở app xem số kg, ảnh đang lưu nền và xác nhận lấy nhé/gi, ' — ảnh đang lưu');
  t = t.replace(/\s*—\s*mở app xem ảnh và xác nhận lấy nhé/gi, ' — ảnh đã lưu');
  t = t.replace(/đã lưu xong/gi, 'đã lưu');
  t = t.replace(/\s+([.,;:])/g, '$1').replace(/[ \t]{2,}/g, ' ').trim();
  if (t && !/[.!?…]$/.test(t)) t += '.';
  return t;
}

/* Đợt 02 HCNS: domain thuần trích nguyên văn legacy. */
function hrmClean(v, n) { return String(v == null ? '' : v).trim().replace(/\s+/g,' ').slice(0, n || 300); }
function hrmDate(v) { const s = String(v || '').slice(0,10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; }
function hrmDays(from, to) {
  if (!from || !to || to < from) return 0;
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000) + 1;
}
function hrmDates(from, to) {
  const out = []; let d = from;
  while (d && d <= to && out.length < 92) { out.push(d); d = addDaysKey(d, 1); }
  return out;
}
function hrmNum(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
function hrmInsuranceMoney(base, cfg) {
  if (!cfg || !cfg.configured || !(base > 0))
    return { employeeAmount:null, employerAmount:null, totalAmount:null };
  const emp = Math.round(base * cfg.employeeTotalRate / 100);
  const er = Math.round(base * cfg.employerTotalRate / 100);
  return { employeeAmount:emp, employerAmount:er, totalAmount:emp + er };
}
function hrmKpiAchievement(item) {
  const target = Number(item && item.targetValue != null ? item.targetValue : item && item.target_value) || 0;
  const actual = item && item.actualValue != null ? Number(item.actualValue)
    : item && item.actual_value != null ? Number(item.actual_value) : null;
  if (actual == null || !Number.isFinite(actual) || !target) return null;
  const ratio = (item && item.direction) === 'lower'
    ? (actual === 0 ? 2 : target / actual) : actual / target;
  return Math.max(0, Math.min(2, ratio)) * 100;
}
function hrmKpiScore(items) {
  let wsum = 0, total = 0, counted = 0;
  for (const it of (items || [])) {
    const ach = hrmKpiAchievement(it);
    if (ach == null) continue;
    const w = Number(it.weight) > 0 ? Number(it.weight) : 1;
    wsum += w; total += ach * w; counted++;
  }
  return { score:wsum ? Math.round(total / wsum * 100) / 100 : null,
    counted, totalItems:(items || []).length };
}
function hrmTrainingResult(score, passScore) {
  if (score == null || score === '' || passScore == null || passScore === '') return 'pending';
  return Number(score) >= Number(passScore) ? 'pass' : 'fail';
}
function hrmDaysUntil(date, today) {
  if (!date || !today) return null;
  return Math.round((Date.parse(date + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
}
function hrmMaintenanceState(nextDate, today) {
  const d = hrmDaysUntil(nextDate, today);
  if (d == null) return 'none';
  return d < 0 ? 'overdue' : d <= 30 ? 'due_soon' : 'ok';
}
module.exports = { cleanNotificationContent, hrmClean, hrmDate, hrmDays, hrmDates, hrmNum, hrmInsuranceMoney, hrmKpiAchievement, hrmKpiScore, hrmTrainingResult, hrmDaysUntil, hrmMaintenanceState };

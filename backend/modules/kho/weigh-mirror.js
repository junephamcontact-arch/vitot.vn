'use strict';
/* v6.010127.25 (June 01/01/2027): gương RAM phiếu cân chỉ hôm nay.
   Phiếu qua ngày tự hủy dòng chưa hoàn tất ở server, không kèm
   phiếu mở cũ vào danh sách/loa/KPI.
   Mỗi thay đổi qua app ghi mã phiếu bẩn, lượt đọc sau chỉ nạp lại
   đúng các phiếu đó từ Neon rồi gộp vào gương, không đọc lại
   toàn bộ danh sách. Vân tay 5 phút ở server.js là lưới chống lệch. */
const WEIGH_OPEN = ['waiting', 'weighed'];
function weighRequestOpen(r) {
  return (r && Array.isArray(r.lines) ? r.lines : []).some(l => WEIGH_OPEN.includes(l.status));
}
function weighRequestInRange(r, range) {
  if (!range) return true;
  const ms = Number(r && r.createdMs) || 0;
  return ms >= range.fromMs && ms <= range.toMs;
}
function weighMirrorMerge(current, fresh, dirtyCodes, range) {
  const dirty = new Set((dirtyCodes || []).map(String));
  const byCode = new Map();
  for (const r of current || []) {
    if (r && r.code && !dirty.has(String(r.code)) && weighRequestInRange(r, range)) byCode.set(String(r.code), r);
  }
  for (const r of fresh || []) {
    if (r && r.code && weighRequestInRange(r, range)) byCode.set(String(r.code), r);
  }
  return [...byCode.values()]
    .sort((a, b) => (Number(b.createdMs) || 0) - (Number(a.createdMs) || 0)
      || (Number(b.id) || 0) - (Number(a.id) || 0))
    .slice(0, 200);
}
function weighLineWaitingAlert(l) {
  if (!l || l.status !== 'waiting') return false;
  const backupKg = Number(String(l.backupPhotoCode || '').match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(',', '.')) || 0;
  return !(backupKg > 0 && (l.backupPhotoFileId || l.backupPhotoUrl));
}
function weighMirrorAlert(requests) {
  return (requests || [])
    .filter(r => r && !Number(r.adminCancelledMs)
      && (r.lines || []).some(weighLineWaitingAlert))
    .map(r => ({ id: Number(r.id), code: String(r.code || '') }))
    .sort((a, b) => a.id - b.id);
}
module.exports = { WEIGH_OPEN, weighRequestOpen, weighRequestInRange, weighMirrorMerge, weighMirrorAlert, weighLineWaitingAlert };

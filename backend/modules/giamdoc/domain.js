'use strict';
/* Module Giám đốc — domain thuần đợt 13 (Backend Roadmap).
   Giám đốc chốt vận hành/kinh doanh, Admin chốt hệ thống; Giám đốc
   không tự thành Admin. Read-model/handler còn legacy. */
function vhLocNormText(v) {
  return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}
function isAdminLike(user) {
  if (!user) return false;
  return !!user.admin || !!user.director
    || ['admin','giamdoc'].includes(user.dept)
    || (user.dept === 'quantri' && /\badmin\b/i.test(String(user.role || '')));
}
function isTrueAdmin(user) {
  if (!user) return false;
  return !!user.admin || user.dept === 'admin'
    || (user.dept === 'quantri' && /\badmin\b/i.test(String(user.role || '')));
}
function isDirectorUser(user) {
  return !!user && (!!user.director || user.dept === 'giamdoc')
    && !isTrueAdmin(user);
}
function isDirector(staff) {
  const t = vhLocNormText(((staff && staff.role) || '') + ' ' + ((staff && staff.boPhan) || ''));
  return /\bgiam doc\b/.test(t) || /\bdirector\b/.test(t) || /\bceo\b/.test(t);
}
function daysInMonthOf(ym) { const [y, m] = String(ym || '').split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function saleOverviewWeeks(mk) {
  const nd = daysInMonthOf(mk);
  const defs = [[1, 7], [8, 14], [15, 21], [22, 28], [29, nd]];
  return defs.filter(([a, b]) => a <= nd).map(([a, b], i) => ({
    idx: i, label: `Tuần ${i + 1}`, range: `${a}–${b}`, days: b - a + 1,
    from: `${mk}-${String(a).padStart(2, '0')}`, to: `${mk}-${String(b).padStart(2, '0')}`
  }));
}
module.exports = { isAdminLike, isTrueAdmin, isDirectorUser, isDirector, daysInMonthOf, saleOverviewWeeks };

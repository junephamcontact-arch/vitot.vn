'use strict';
/* Kế toán tổng hợp: read-model profit/dashboard còn legacy; logic số đã ở
   domain.js (hrmPayrollTotals/Reconcile/profitFeeDiff). Doanh thu trường
   revenue, tỉ trọng theo kỳ, không nguồn số thứ hai. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/admin/profit', '/api/dashboard']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'ketoan-th.ketoanThApiAdminProfitGetHandler', method: 'GET', path: '/api/admin/profit', phase: 'post-auth' })
]);
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function ketoanThApiAdminProfitGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { isAdmin, profitFeeDiff, send, shipLocal119, todayKey } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới có quyền này.' });
    const tk = todayKey();
    let month = String(url.searchParams.get('month') || tk.slice(0, 7));
    if (!/^\d{4}-\d{2}$/.test(month)) month = tk.slice(0, 7);
    let feeDiff = null, hadError = false;
    try {
      {
        feeDiff = profitFeeDiff([...shipLocal119.stats.values()], month);
      }
    } catch (e) { hadError = true; console.error('.46 admin/profit: đọc ship_stats_orders lỗi — feeDiff null:', e.message); }
    return send(res, 200, { month, costDataReady: false, missing: 'Phiếu nhập chưa có đơn giá nhập và chưa nối chi phí quảng cáo', feeDiff, ...(hadError ? { error: true } : {}) });
  }

function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => ketoanThApiAdminProfitGetHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, ketoanThApiAdminProfitGetHandler };

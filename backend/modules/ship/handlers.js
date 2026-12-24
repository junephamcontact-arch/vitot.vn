'use strict';
/* Handler Ship trích duy nhất telemetry lag (không động luồng giữ/quét/gán/
   xác nhận/COD). Claim/RAM/local/POS handler đóng băng ở legacy theo chốt
   hiện tại: hồ chung chỉ đơn không ghi chú nội bộ, chỉ POS Đã gửi hàng mới
   ấn Đã nhận, Ship lưu app không Neon. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/ship-pos/orders', '/api/ship-pos/my-today', '/api/ship-pos/my-stats', '/api/ship-pos/cod-recon']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'ship.lag-sample', method: 'POST', path: '/api/ship-pos/lag-sample', phase: 'post-auth' })
]);
const FROZEN_LEGACY_ROUTES = Object.freeze(['/api/ship-pos/orders', '/api/ship-pos/claim', '/api/ship-pos/unclaim', '/api/ship-pos/confirm', '/api/ship-pos/outcome']);
async function shipLagSampleHandler(deps, ctx) {
  const b = await deps.readBody(ctx.req).catch(() => ({}));
  const action = ['pool', 'claim', 'unclaim', 'confirm', 'outcome', 'scan'].includes(String(b.action || '')) ? String(b.action) : '';
  const ms = Math.round(Number(b.ms));
  if (!action || !Number.isFinite(ms) || ms < 0 || ms > 120000)
    return deps.send(ctx.res, 400, { error: 'Mẫu đo không hợp lệ.' });
  deps.shipLagSamples[action] = deps.shipLagSamples[action] || [];
  deps.shipLagSamples[action].push({ ms, at: Date.now(), ok: b.ok !== false });
  if (deps.shipLagSamples[action].length > 200) deps.shipLagSamples[action].splice(0, deps.shipLagSamples[action].length - 200);
  return deps.send(ctx.res, 200, { ok: true });
}
function createHandlers(deps = {}) {
  return Object.freeze([Object.freeze({ ...ROUTES[0], handle: ctx => shipLagSampleHandler(deps, ctx) })]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, FROZEN_LEGACY_ROUTES, createHandlers, shipLagSampleHandler };

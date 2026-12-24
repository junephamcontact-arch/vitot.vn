'use strict';
/* Handler Admin trích từ legacy api() — giữ nguyên API/quyền/vị trí dispatch.
   Phase pre-auth: chặn endpoint migration một lần đã đóng (.75 B9).
   Phase post-auth: đo POS chỉ Admin. Handler settings/connections/db4/
   emergency còn legacy, trích đợt sau. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/dashboard', '/api/staff', '/api/settings/connections-status']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'admin.db-migration-closed', method: null, path: /^\/api\/settings\/db-(import|source)(-|$)/, phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.pos-metrics', method: 'GET', path: '/api/pos/metrics', phase: 'post-auth' })
]);
function dbMigrationClosedHandler(deps, ctx) {
  return deps.send(ctx.res, 410, { error: 'Chức năng chuyển đổi dữ liệu một lần đã đóng từ bản .75 — hệ thống đã chạy hoàn toàn trên PostgreSQL.' });
}
function posMetricsHandler(deps, ctx) {
  if (!deps.needAdmin(ctx.req, ctx.res)) return undefined;
  return deps.send(ctx.res, 200, { ok: true, at: deps.nowFull(), pos: deps.posMcpMetricsSnapshot() });
}
function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => dbMigrationClosedHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => posMetricsHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, dbMigrationClosedHandler, posMetricsHandler };

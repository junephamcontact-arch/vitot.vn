'use strict';
/* Handler Kho trích từ legacy api() phase post-auth: tổng số tồn một nguồn
   asOf/rev. Phiếu/tồn chi tiết/cân/Neon Kho/Drive còn legacy. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/kho/dashboard', '/api/kho/inventory', '/api/kho/slips']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'kho.summary', method: 'GET', path: '/api/kho/summary', phase: 'post-auth' })
]);
async function khoSummaryHandler(deps, ctx) {
  if (!deps.canKhoApproveU(ctx.user) && !deps.needFeature(ctx.req, ctx.res, 'kho-inventory')) return undefined;
  await deps.refreshKho(false);
  return deps.send(ctx.res, 200, await deps.khoSummaryCounts(), { etag: true });
}
function createHandlers(deps = {}) {
  return Object.freeze([Object.freeze({ ...ROUTES[0], handle: ctx => khoSummaryHandler(deps, ctx) })]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, khoSummaryHandler };

'use strict';
/* Handler Sale trích từ legacy api() phase post-auth: chữ ký phiên bản +
   payload Sale. Handler ghi/Neon Sale còn legacy; Sale không kết nối POS. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/sale/overview', '/api/sale/schedule', '/api/att/mine']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'sale.version', method: 'GET', path: '/api/sale/version', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.payload', method: 'GET', path: '/api/sale', phase: 'post-auth' })
]);
function saleGate(deps, ctx) {
  return deps.FEATURES.some(f => f.key.startsWith('sale-') && deps.canDo(ctx.user, f.key));
}
async function saleVersionHandler(deps, ctx) {
  if (!saleGate(deps, ctx)) return deps.send(ctx.res, 403, { error: 'Chưa được cấp quyền Sale.' });
  await deps.saleReadPrep();
  const data = deps.buildSalePayload();
  return deps.send(ctx.res, 200, { sig: data.sig });
}
async function salePayloadHandler(deps, ctx) {
  if (!saleGate(deps, ctx)) return deps.send(ctx.res, 403, { error: 'Chưa được cấp quyền Sale.' });
  await deps.saleReadPrep();
  return deps.send(ctx.res, 200, deps.buildSalePayload(String(ctx.url.searchParams.get('part') || '')));
}
function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => saleVersionHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => salePayloadHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, saleVersionHandler, salePayloadHandler };

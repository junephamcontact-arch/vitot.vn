'use strict';
/* Handler Vận đơn trích phần đọc (danh sách Ship + đo lag), không động
   gán/gỡ/claim: gán thẳng hố Ship, ghi tên Ship POS + kiểm chứng,
   thông báo người gán giữ nguyên ở legacy. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/ship-pos/orders', '/api/ship-home/dvvc/orders']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'vandon.ships', method: 'GET', path: '/api/vandon/ships', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.ship-lag', method: 'GET', path: '/api/vandon/ship-lag', phase: 'post-auth' })
]);
const FROZEN_LEGACY_ROUTES = Object.freeze(['/api/vandon/pool', '/api/vandon/assign', '/api/ship-history/vandon-confirm']);
function vandonShipsHandler(deps, ctx) {
  if (!deps.isAdmin(ctx.user) && !deps.canAct(ctx.user, 'vandon')) return deps.send(ctx.res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền điều phối.' });
  const ships = deps.state.staff.filter(x => x.active && x.dept === 'ship')
    .map(x => ({ id: x.id, name: x.name, hasPosKey: !!deps.shipPosKeyOfPerson(x.id, x.name) }));
  return deps.send(ctx.res, 200, { ok: true, ships });
}
function vandonShipLagHandler(deps, ctx) {
  if (!deps.canAct(ctx.user, 'vandon') && !deps.isAdmin(ctx.user)) return deps.send(ctx.res, 403, { error: 'Chỉ Vận đơn/Admin xem đo lag Ship.' });
  const out = {};
  for (const [action, list] of Object.entries(deps.shipLagSamples)) {
    const sorted = list.map(x => x.ms).sort((a, b2) => a - b2);
    out[action] = { count: list.length,
      medianMs: sorted.length ? sorted[Math.floor(sorted.length / 2)] : null,
      lastMs: list.length ? list[list.length - 1].ms : null,
      lastAt: list.length ? new Date(list[list.length - 1].at).toISOString() : '',
      failCount: list.filter(x => !x.ok).length };
  }
  return deps.send(ctx.res, 200, { ok: true, lag: out });
}
function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => vandonShipsHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => vandonShipLagHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, FROZEN_LEGACY_ROUTES, createHandlers, vandonShipsHandler, vandonShipLagHandler };

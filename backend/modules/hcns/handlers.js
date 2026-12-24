'use strict';
/* Handler HCNS trích từ legacy api() phase pre-auth: danh sách bộ phận cho
   màn quên PIN. Auth/PIN/chấm công/HRM/lương handler còn legacy. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/staff', '/api/att/board', '/api/att/report']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'hcns.pin-reset-options', method: 'GET', path: '/api/pin-reset/options', phase: 'pre-auth' })
]);
function pinResetOptionsHandler(deps, ctx) {
  return deps.send(ctx.res, 200, { ok: true, departments: deps.departmentNames() });
}
function createHandlers(deps = {}) {
  return Object.freeze([Object.freeze({ ...ROUTES[0], handle: ctx => pinResetOptionsHandler(deps, ctx) })]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, pinResetOptionsHandler };

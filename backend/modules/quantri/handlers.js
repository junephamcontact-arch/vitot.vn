'use strict';
/* Handler Quản trị trích từ legacy api() phase post-auth: nhân viên báo lỗi
   cho Admin (audit + thông báo). ops.today/read-model còn legacy. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/dashboard', '/api/audit']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'quantri.client-error', method: 'POST', path: '/api/client-error', phase: 'post-auth' })
]);
async function clientErrorHandler(deps, ctx) {
  const { req, res, user } = ctx;
  const b = await deps.readBody(req);
  const title = String(b.title || 'Lỗi thao tác').slice(0, 120);
  const message = String(b.message || '').slice(0, 300);
  const view = String(b.view || '').slice(0, 60);
  deps.audit(req, user, 'Lỗi nhân viên báo Admin', `${user.name} (${user.boPhan}) · màn ${view || '—'} · ${title}: ${message}`);
  try {
    const admins = deps.state.staff.filter(x => x.active && deps.isAdmin(x));
    if (admins.length) await deps.insertNotifications(admins.map(a => [deps.nowVi(), user.name, a.name, `[Lỗi nhân viên] ${user.name} (${user.boPhan}) · ${title}: ${message}`, '']));
  } catch (e) { console.error('[client-error] thông báo Admin lỗi:', e.message); }
  return deps.send(res, 200, { ok: true });
}
function createHandlers(deps = {}) {
  return Object.freeze([Object.freeze({ ...ROUTES[0], handle: ctx => clientErrorHandler(deps, ctx) })]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, clientErrorHandler };

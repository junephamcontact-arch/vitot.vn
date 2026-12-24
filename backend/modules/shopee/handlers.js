'use strict';
/* Shopee: handler cập nhật thủ công/snapshot còn legacy/root
   (/api/connections/shopee-schedule*), không kéo tự động 23:00;
   quyền khóa sp* ở domain.js. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/pos-sync/status', '/api/dashboard']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'shopee.shopeeSchedulePostHandler', method: 'POST', path: '/api/connections/shopee-schedule', phase: 'post-auth' }),
  Object.freeze({ id: 'shopee.shopeeScheduleRunNowPostHandler', method: 'POST', path: '/api/connections/shopee-schedule/run-now', phase: 'post-auth' })
]);
/* Handler Shopee thật trích từ handleConnections root 24/12/2026: cập nhật
   thủ công, không kéo tự động; dependency tiêm từ Admin handler. */
async function shopeeSchedulePostHandler(deps, ctx) {
  const { req, res, body, data, user, listPayload } = ctx;
  const { bangkokParts, clearDataCache, connAudit, connSaveAndWait, getShopeeSchedule, runShopeeUpdate, sendJson, validScheduleTime } = deps;

      const sch = getShopeeSchedule(data);
      const time = String(body.time || '').trim();
      if (!validScheduleTime(time)) throw new Error('Giờ cập nhật Shopee cần dạng HH:MM, ví dụ 23:00.');
      sch.time = time;
      sch.enabled = false; /* v97: không bật lại kéo Shopee tự động qua API cũ */
      if (sch.enabled && !sch.sinceDateKey) sch.sinceDateKey = bangkokParts().dateKey;
      sch.updatedAt = new Date().toISOString();
      sch.updatedBy = user.name || 'Admin';
      connAudit(user, 'Sửa giờ cập nhật Shopee', null,
        `Tự cập nhật Shopee đã hủy theo chốt June; chỉ cập nhật thủ công.`);
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), {
        message: 'Đã tắt tự cập nhật Shopee. Chỉ cập nhật khi Admin bấm Cập nhật ngay.'
      }));
    }

async function shopeeScheduleRunNowPostHandler(deps, ctx) {
  const { req, res, body, data, user, listPayload } = ctx;
  const { bangkokParts, clearDataCache, connAudit, connSaveAndWait, getShopeeSchedule, runShopeeUpdate, sendJson, validScheduleTime } = deps;

      let run;
      try { run = await runShopeeUpdate('manual', user); }
      catch (err) {
        if (err && err.code === 'SHOPEE_RUNNING') {
          return sendJson(req, res, 409, Object.assign(listPayload(), { error: err.message }));
        }
        throw err;
      }
      await connSaveAndWait();
      return sendJson(req, res, 200, Object.assign(listPayload(), { run }));
    }
function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => shopeeSchedulePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => shopeeScheduleRunNowPostHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers , shopeeSchedulePostHandler, shopeeScheduleRunNowPostHandler };

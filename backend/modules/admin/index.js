'use strict';
/* Module Admin — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "admin",
  "name": "Admin",
  "order": 13,
  "dataKeys": [
    "hr.people",
    "hr.attendance",
    "hr.schedule",
    "ops.today"
  ],
  "routePrefixes": [
    "/api/admin",
    "/api/settings",
    "/api/audit",
    "/api/permissions"
  ],
  "dependencies": [
    "core",
    "shared"
  ],
  "status": "extracted-handler-partial"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

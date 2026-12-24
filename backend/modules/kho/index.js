'use strict';
/* Module Kho — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "kho",
  "name": "Kho",
  "order": 11,
  "dataKeys": [
    "db.kho",
    "hr.attendance",
    "hr.schedule"
  ],
  "routePrefixes": [
    "/api/kho"
  ],
  "dependencies": [
    "shared/number"
  ],
  "status": "extracted-handler-partial"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

'use strict';
/* Module Sale — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "sale",
  "name": "Sale",
  "order": 9,
  "dataKeys": [
    "db.sale",
    "inbox.pages",
    "hr.attendance",
    "hr.schedule"
  ],
  "routePrefixes": [
    "/api/sale"
  ],
  "dependencies": [
    "shared/time"
  ],
  "status": "extracted-handler-partial"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

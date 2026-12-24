'use strict';
/* Module Kế toán nội bộ — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "ketoan",
  "name": "Kế toán nội bộ",
  "order": 6,
  "dataKeys": [
    "pos.today",
    "db.ship",
    "db.kho",
    "db.tables"
  ],
  "routePrefixes": [
    "/api/ketoan"
  ],
  "dependencies": [
    "modules/ship",
    "modules/kho"
  ],
  "status": "registered-legacy-handler"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

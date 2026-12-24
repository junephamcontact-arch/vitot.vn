'use strict';
/* Module Giám đốc — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "giamdoc",
  "name": "Giám đốc",
  "order": 1,
  "dataKeys": [
    "hr.people",
    "hr.attendance",
    "hr.schedule",
    "ops.today"
  ],
  "routePrefixes": [],
  "dependencies": [
    "modules/admin (chỉ đọc)"
  ],
  "status": "registered-legacy-handler"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

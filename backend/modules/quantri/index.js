'use strict';
/* Module Quản trị & Tối ưu — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "quantri",
  "name": "Quản trị & Tối ưu",
  "order": 4,
  "dataKeys": [
    "ops.today",
    "hr.people",
    "hr.attendance",
    "hr.schedule"
  ],
  "routePrefixes": [],
  "dependencies": [
    "modules/hcns (chỉ đọc)"
  ],
  "status": "extracted-handler-partial"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

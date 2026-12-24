'use strict';
/* Module HCNS — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "hcns",
  "name": "HCNS",
  "order": 10,
  "dataKeys": [
    "hr.people",
    "hr.attendance",
    "hr.schedule",
    "hr.leave",
    "hr.contracts",
    "hr.payroll"
  ],
  "routePrefixes": [
    "/api/hrm",
    "/api/att",
    "/api/attendance"
  ],
  "dependencies": [
    "shared/time"
  ],
  "status": "extracted-handler-partial"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

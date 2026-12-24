'use strict';
/* Module HCNS — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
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
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

'use strict';
/* Module Quản trị & Tối ưu — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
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
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

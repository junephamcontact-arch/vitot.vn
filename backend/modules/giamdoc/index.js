'use strict';
/* Module Giám đốc — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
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
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

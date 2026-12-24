'use strict';
/* Module Kế toán nội bộ — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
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
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

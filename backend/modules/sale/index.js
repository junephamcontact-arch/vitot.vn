'use strict';
/* Module Sale — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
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
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

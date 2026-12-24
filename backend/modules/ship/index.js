'use strict';
/* Module Ship — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "ship",
  "name": "Ship",
  "order": 12,
  "dataKeys": [
    "db.ship",
    "pos.today"
  ],
  "routePrefixes": [
    "/api/ship-pos",
    "/api/ship-history",
    "/api/ship-stats",
    "/api/ship-home",
    "/api/emergency"
  ],
  "dependencies": [
    "integrations/pos",
    "shared/time"
  ],
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

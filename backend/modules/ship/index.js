'use strict';
/* Module Ship — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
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
  "status": "extracted-handler-partial"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

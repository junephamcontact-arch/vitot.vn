'use strict';
/* Module Vận đơn — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "vandon",
  "name": "Vận đơn",
  "order": 8,
  "dataKeys": [
    "pos.today",
    "db.ship"
  ],
  "routePrefixes": [
    "/api/vandon",
    "/api/ship-history/vandon-confirm"
  ],
  "dependencies": [
    "modules/ship",
    "integrations/pos"
  ],
  "status": "extracted-handler-partial"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

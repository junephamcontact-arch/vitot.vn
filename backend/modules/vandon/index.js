'use strict';
/* Module Vận đơn — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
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
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

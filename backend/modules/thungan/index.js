'use strict';
/* Module Thu ngân — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "thungan",
  "name": "Thu ngân",
  "order": 5,
  "dataKeys": [
    "pos.today",
    "db.ship"
  ],
  "routePrefixes": [
    "/api/thungan"
  ],
  "dependencies": [
    "modules/ship",
    "integrations/pos"
  ],
  "status": "registered-legacy-handler"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

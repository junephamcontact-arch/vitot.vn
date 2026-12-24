'use strict';
/* Module MKT Ads — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "mkt",
  "name": "MKT Ads",
  "order": 2,
  "dataKeys": [
    "inbox.pages",
    "pos.today"
  ],
  "routePrefixes": [
    "/api/mkt",
    "/api/ads",
    "/api/inbox"
  ],
  "dependencies": [
    "integrations/pos"
  ],
  "status": "registered-legacy-handler"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

'use strict';
/* Module Shopee — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "shopee",
  "name": "Shopee",
  "order": 3,
  "dataKeys": [
    "pos.shopee",
    "pos.today",
    "shopee.shop"
  ],
  "routePrefixes": [
    "/api/shopee"
  ],
  "dependencies": [
    "integrations/pos"
  ],
  "status": "registered-legacy-handler"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

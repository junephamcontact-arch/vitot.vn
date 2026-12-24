'use strict';
/* Module Shopee — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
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
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

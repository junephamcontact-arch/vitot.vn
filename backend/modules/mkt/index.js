'use strict';
/* Module MKT Ads — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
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
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

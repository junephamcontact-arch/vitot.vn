'use strict';
/* Module Kế toán tổng hợp — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler legacy giữ nguyên
   cho tới đợt trích xuất riêng của module này. Không đổi API/database/giao diện. */
const descriptor = Object.freeze({
  "id": "ketoan-th",
  "name": "Kế toán tổng hợp",
  "order": 7,
  "dataKeys": [
    "pos.today",
    "pos.shopee",
    "db.ship",
    "db.kho"
  ],
  "routePrefixes": [
    "/api/ketoan-th"
  ],
  "dependencies": [
    "modules/ketoan",
    "modules/shopee"
  ],
  "status": "extracted-domain"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

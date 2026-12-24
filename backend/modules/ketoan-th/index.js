'use strict';
/* Module Kế toán tổng hợp — Modular Monolith, một Render server.
   Strangler: descriptor + quyền sở hữu route/dữ liệu; handler đã trích một phần ở handlers.js;
   phần còn lại giữ legacy tại vị trí dispatch cũ. Không đổi API/database/giao diện. */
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
  "status": "registered-legacy-handler"
});
function register() { return descriptor; }
module.exports = { descriptor, register };

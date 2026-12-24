'use strict';
/* Kế toán nội bộ: handler đối soát/COD còn legacy dùng chung Ship/Thu ngân;
   quyền khóa shared ở domain.js. Đối soát chỉ đọc, không tự sửa cho khớp. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/emergency/cod', '/api/ship-pos/cod-recon']);
const ROUTES = Object.freeze([]);
function createHandlers() { return Object.freeze([]); }
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers };

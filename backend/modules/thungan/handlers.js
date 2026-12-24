'use strict';
/* Thu ngân: handler COD/phí còn legacy dùng chung Ship; quyền khóa tn* ở
   domain.js. COD nộp 100%, phí trả riêng, chỉ sửa partner_fee. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/emergency/cod', '/api/ship-pos/cod-recon']);
const ROUTES = Object.freeze([]);
function createHandlers() { return Object.freeze([]); }
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers };

'use strict';
/* Shopee: handler cập nhật thủ công/snapshot còn legacy/root
   (/api/connections/shopee-schedule*), không kéo tự động 23:00;
   quyền khóa sp* ở domain.js. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/pos-sync/status', '/api/dashboard']);
const ROUTES = Object.freeze([]);
function createHandlers() { return Object.freeze([]); }
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers };

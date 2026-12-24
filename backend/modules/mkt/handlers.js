'use strict';
/* MKT Ads: handler Inbox/POS đọc + shared-state mkt* còn legacy/root;
   quyền khóa shared ở domain.js. Chỉ đo/đề xuất, không tự thao tác Ads. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/sale/overview']);
const ROUTES = Object.freeze([]);
function createHandlers() { return Object.freeze([]); }
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers };

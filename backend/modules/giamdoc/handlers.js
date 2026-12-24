'use strict';
/* Giám đốc: read-model chỉ đọc dùng chung Admin/HR/tài chính, không API ghi
   riêng. Chưa trích handler ghi nào; dispatch legacy giữ nguyên, Giám đốc
   không tự thành Admin. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/dashboard', '/api/staff']);
const ROUTES = Object.freeze([]);
function createHandlers() { return Object.freeze([]); }
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers };

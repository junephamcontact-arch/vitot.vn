'use strict';
/* Kế toán tổng hợp: read-model profit/dashboard còn legacy; logic số đã ở
   domain.js (hrmPayrollTotals/Reconcile/profitFeeDiff). Doanh thu trường
   revenue, tỉ trọng theo kỳ, không nguồn số thứ hai. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/admin/profit', '/api/dashboard']);
const ROUTES = Object.freeze([]);
function createHandlers() { return Object.freeze([]); }
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers };

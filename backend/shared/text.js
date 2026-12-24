'use strict';
/* Shared/text: bỏ dấu tiếng Việt, trích nguyên văn legacy. */
const stripAcc = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
module.exports = { stripAcc };

'use strict';
/* Shared/text: bỏ dấu tiếng Việt, trích nguyên văn legacy. */
const stripAcc = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
/* Bản không trim, nguyên văn helper legacy dùng nhận diện vai trò. */
const vhLocNormText = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
module.exports = { stripAcc, vhLocNormText };

'use strict';
/* Kho domain thuần: định dạng kg phiếu cân, trích nguyên văn v120. */
const weighIsKgUnit = u => /^(kg|kilogram|kilograms)$/i.test(String(u||'').trim());
const WEIGH_NOTE_MAX = 240;
function weighCleanNote(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
const weighFmtKg = v => v == null || !Number.isFinite(Number(v)) ? '—'
  : Number(v).toLocaleString('vi-VN', { maximumFractionDigits: 3 });
const weighSignedKg = v => (Number(v) > 0 ? '+' : '') + weighFmtKg(v);
module.exports = { weighIsKgUnit, WEIGH_NOTE_MAX, weighCleanNote, weighFmtKg, weighSignedKg };

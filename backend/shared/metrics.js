'use strict';
/* Shared: helper đo Neon thuần, dùng chung root + legacy (v5.281226.53). */
function neonDayKey(ms) {
  return new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Bangkok',
    year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date(ms || Date.now()));
}
function neonBytes(v) {
  try { return Buffer.byteLength(typeof v === 'string' ? v : JSON.stringify(v == null ? '' : v)); }
  catch { return 0; }
}
module.exports = { neonDayKey, neonBytes };

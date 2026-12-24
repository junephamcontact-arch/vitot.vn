'use strict';
/* Core: khung vận hành 08:00-21:00 Asia/Bangkok (trích nguyên văn từ server.js v120). */
function vitotOperatingMinutes(date) {
  const base = date || (Number(process.env.VITOT_OPERATING_NOW_MS) > 0
    ? new Date(Number(process.env.VITOT_OPERATING_NOW_MS)) : new Date());
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone:'Asia/Bangkok',
    hour:'2-digit', minute:'2-digit', hour12:false }).formatToParts(base);
  const h = Number(parts.find(x => x.type === 'hour').value);
  const m = Number(parts.find(x => x.type === 'minute').value);
  return h * 60 + m;
}
function vitotInOperatingWindow(date) {
  const mins = vitotOperatingMinutes(date);
  return mins >= 8 * 60 && mins < 21 * 60;
}
module.exports = { vitotOperatingMinutes, vitotInOperatingWindow };

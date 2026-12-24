'use strict';
const { addDaysKey } = require('../../shared/time');
/* Ship domain thuần: cửa sổ COD Hôm nay/Hôm qua (v101), trích nguyên văn v120.
   todayKey/TZ tiêm từ bootstrap legacy để không đổi hành vi. */
function createShipDomain({ todayKey, timezone }) {
  const SHIP_COD_KEEP_DAYS = 2;
  function shipCodWindow(today) {
    const to = /^\d{4}-\d{2}-\d{2}$/.test(String(today || '')) ? String(today) : todayKey();
    return { from: addDaysKey(to, -(SHIP_COD_KEEP_DAYS - 1)), to, days: SHIP_COD_KEEP_DAYS, timezone };
  }
  function shipCodDateInWindow(date, win) {
    const d = String(date || '').slice(0, 10), w = win || shipCodWindow();
    return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= w.from && d <= w.to;
  }
  function shipCodClampRange(from, to) {
    const win = shipCodWindow();
    let f = String(from || win.from), t = String(to || win.to);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || !/^\d{4}-\d{2}-\d{2}$/.test(t) || f > t) return null;
    const requestedFrom = f, requestedTo = t;
    f = f < win.from ? win.from : (f > win.to ? win.to : f);
    t = t > win.to ? win.to : (t < win.from ? win.from : t);
    if (f > t) f = t;
    return { from: f, to: t, requestedFrom, requestedTo, window: win,
      clamped: f !== requestedFrom || t !== requestedTo };
  }
  return { SHIP_COD_KEEP_DAYS, shipCodWindow, shipCodDateInWindow, shipCodClampRange };
}
module.exports = { createShipDomain };

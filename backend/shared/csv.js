'use strict';
function csvCell(v) { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function rowsToCsvBuffer(rows) { return Buffer.from('\ufeff' + (rows || []).map(r => (r || []).map(csvCell).join(',')).join('\r\n') + '\r\n', 'utf8'); }
module.exports = { csvCell, rowsToCsvBuffer };

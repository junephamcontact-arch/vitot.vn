'use strict';
function appVerCmp(a, b) {
  const parse = v => { const m = /^v(\d+)\.(\d{2})(\d{2})(\d{2})\.(\d+)$/.exec(String(v || '').trim()); return m ? [Number(m[1]), Number(m[4]), Number(m[3]), Number(m[2]), Number(m[5])] : [0, 0, 0, 0, 0]; };
  const x = parse(a), y = parse(b);
  for (let i = 0; i < x.length; i++) { if (x[i] !== y[i]) return x[i] - y[i]; }
  return 0;
}
module.exports = { appVerCmp };

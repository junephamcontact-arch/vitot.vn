'use strict';
/* API Gateway (strangler): sổ đăng ký 13 module + chủ sở hữu route +
   registry handler đã trích. Dispatch legacy giữ nguyên thứ tự/gate;
   handler trích được gọi tại đúng vị trí cũ trong api(). */
const MODULE_IDS = ['giamdoc','mkt','shopee','quantri','thungan','ketoan','ketoan-th','vandon','sale','hcns','kho','ship','admin'];
function loadModules() {
  const modules = MODULE_IDS.map(id => require('../modules/' + id).register());
  if (modules.length !== 13 || new Set(modules.map(m => m.id)).size !== 13) throw new Error('Backend modules must be exactly 13 unique modules');
  return Object.freeze(modules);
}
/* Chỉ 5 module khóa/cận khóa còn registry ROUTES/createHandlers;
   8 module còn lại dispatch trực tiếp, đã gỡ registry chết 01/01/2027. */
const REGISTRY_MODULES = new Set(['kho','ship','thungan','ketoan','vandon']);
function loadHandlers() {
  const byModule = {};
  const seen = new Set();
  for (const id of MODULE_IDS) {
    const h = require('../modules/' + id + '/handlers');
    if (!Array.isArray(h.LEGACY_ENDPOINTS) ||
        (REGISTRY_MODULES.has(id) && (!Array.isArray(h.ROUTES) || typeof h.createHandlers !== 'function')))
      throw new Error('Handler contract thiếu ở module ' + id);
    for (const r of h.ROUTES || []) {
      const key = r.id + ' ' + (r.method || '*') + ' ' + String(r.path); /* route emergency trùng method+path route thường, id phân biệt */
      if (seen.has(key)) throw new Error('Route handler trích trùng: ' + key);
      seen.add(key);
    }
    byModule[id] = h;
  }
  if (Object.keys(byModule).length !== 13) throw new Error('Handler modules must be exactly 13');
  return Object.freeze(byModule);
}
function legacyEndpointsByDept(handlers) {
  const h = handlers || loadHandlers();
  const out = {};
  for (const id of MODULE_IDS) out[id] = h[id].LEGACY_ENDPOINTS;
  return Object.freeze(out);
}
module.exports = { MODULE_IDS, loadModules, loadHandlers, legacyEndpointsByDept };

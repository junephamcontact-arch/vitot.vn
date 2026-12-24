'use strict';
/* API Gateway (strangler): sổ đăng ký 13 module + phân loại chủ sở hữu route.
   Chưa đổi đường dispatch hiện tại của server.js/backend legacy — API giữ nguyên. */
const MODULE_IDS = ['giamdoc','mkt','shopee','quantri','thungan','ketoan','ketoan-th','vandon','sale','hcns','kho','ship','admin'];
function loadModules() {
  const modules = MODULE_IDS.map(id => require('../modules/' + id).register());
  if (modules.length !== 13 || new Set(modules.map(m => m.id)).size !== 13) throw new Error('Backend modules must be exactly 13 unique modules');
  return Object.freeze(modules);
}
function routeOwner(pathname, modules) {
  const p = String(pathname || '');
  let best = null;
  for (const m of modules || loadModules()) for (const prefix of m.routePrefixes) {
    if ((p === prefix || p.startsWith(prefix + '/')) && (!best || prefix.length > best.prefix.length)) best = { moduleId: m.id, prefix };
  }
  return best ? best.moduleId : 'core';
}
module.exports = { MODULE_IDS, loadModules, routeOwner };

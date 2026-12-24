'use strict';
/* Bootstrap: nạp core/shared/integrations/13 module/api-gateway trong cùng
   một tiến trình Render. Chỉ kiểm chứng đăng ký; legacy handler vẫn dispatch. */
const core = require('../core');
const shared = require('../shared');
const pos = require('../integrations/pos');
const gateway = require('../api-gateway');
function createBackend() {
  const modules = gateway.loadModules();
  return Object.freeze({ core, shared, integrations: { pos }, modules,
    routeOwner: pathname => gateway.routeOwner(pathname, modules) });
}
module.exports = { createBackend };

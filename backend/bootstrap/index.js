'use strict';
/* Bootstrap: nạp core/shared/integrations/13 module/handlers/api-gateway
   trong cùng một tiến trình Render. Legacy handler còn lại vẫn dispatch
   trong backend/app-cu/server.js tại vị trí cũ. */
const core = require('../core');
const shared = require('../shared');
const pos = require('../integrations/pos');
const gateway = require('../api-gateway');
function createBackend() {
  const modules = gateway.loadModules();
  const handlers = gateway.loadHandlers();
  return Object.freeze({ core, shared, integrations: { pos }, modules, handlers,
    legacyEndpoints: gateway.legacyEndpointsByDept(handlers),
    dispatchHandlers: gateway.dispatchHandlers,
    routeOwner: pathname => gateway.routeOwner(pathname, modules) });
}
module.exports = { createBackend };

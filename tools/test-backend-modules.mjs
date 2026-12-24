import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pass = 0; const ok = (name, fn) => { fn(); pass++; console.log('PASS', name); };
const backend = require('../backend/bootstrap').createBackend();
ok('đúng 13 module, không module 14', () => { assert.equal(backend.modules.length, 13); assert.equal(new Set(backend.modules.map(m => m.id)).size, 13); });
ok('thứ tự dependency thấp trước', () => assert.deepEqual(backend.modules.map(m => m.order), [1,2,3,4,5,6,7,8,9,10,11,12,13]));
ok('route owner ship/kho/sale/hcns/vandon/admin/core', () => {
  assert.equal(backend.routeOwner('/api/ship-pos/claim'), 'ship');
  assert.equal(backend.routeOwner('/api/kho/summary'), 'kho');
  assert.equal(backend.routeOwner('/api/sale/report'), 'sale');
  assert.equal(backend.routeOwner('/api/hrm'), 'hcns');
  assert.equal(backend.routeOwner('/api/ship-history/vandon-confirm'), 'vandon');
  assert.equal(backend.routeOwner('/api/admin/online'), 'admin');
  assert.equal(backend.routeOwner('/api/version'), 'core');
});
const { vitotInOperatingWindow } = require('../backend/core/operating-window');
ok('khung vận hành 08:00-21:00 Bangkok', () => {
  assert.equal(vitotInOperatingWindow(new Date('2026-12-24T01:00:00Z')), true);
  assert.equal(vitotInOperatingWindow(new Date('2026-12-24T14:00:00Z')), false);
});
const { parseDateKey, addDaysKey } = require('../backend/shared/time');
ok('shared/time', () => { assert.equal(parseDateKey('24/12/2026'), '2026-12-24'); assert.equal(addDaysKey('2026-12-24', -1), '2026-12-23'); });
ok('shared/number+version+csv', () => {
  assert.equal(require('../backend/shared/number').numVN('1.234,5'), 1234.5);
  assert.ok(require('../backend/shared/version').appVerCmp('v2.221226.120', 'v2.221226.119') > 0);
  assert.ok(require('../backend/shared/csv').rowsToCsvBuffer([['a"b', 1]]).toString('utf8').includes('"a""b",1'));
});
ok('integrations/pos status', () => {
  const p = require('../backend/integrations/pos/status');
  assert.equal(p.POS_STATUS_LABELS[8], 'Đang đóng hàng'); assert.equal(p.POS_STATUS_LABELS[2], 'Đã gửi hàng');
  assert.equal(p.posStatusLabel({ status: 3 }), 'Đã nhận');
});
ok('modules/ship cửa sổ COD 2 ngày', () => {
  const d = require('../backend/modules/ship/domain').createShipDomain({ todayKey: () => '2026-12-24', timezone: 'Asia/Bangkok' });
  assert.deepEqual(d.shipCodWindow(), { from: '2026-12-23', to: '2026-12-24', days: 2, timezone: 'Asia/Bangkok' });
  assert.equal(d.shipCodDateInWindow('2026-12-22'), false);
});
ok('modules/kho kg', () => { const d = require('../backend/modules/kho/domain'); assert.equal(d.weighIsKgUnit('Kg'), true); assert.equal(d.weighFmtKg(null), '—'); });
ok('modules/sale promo', () => { const d = require('../backend/modules/sale/domain'); assert.equal(d.promoStatusOf({ ends_on: '2026-12-23' }, '2026-12-24'), 'ended'); });
ok('modules/hcns thông báo', () => assert.equal(require('../backend/modules/hcns/domain').cleanNotificationContent('Đã lưu xong'), 'đã lưu.'));
console.log(`backend modules harness: ${pass} PASS, 0 FAIL`);

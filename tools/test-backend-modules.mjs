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
ok('core/scheduler Primary duy nhất', () => {
  const { schedulerDecision, resolveHomeRole } = require('../backend/core/scheduler');
  const pri = schedulerDecision({ VITOT_HOME_ROLE: 'primary' });
  assert.equal(pri.schedulerRunsHere, true); assert.equal(pri.writesEnabled, true); assert.equal(pri.parentBackground, true);
  const sec = schedulerDecision({ VITOT_HOME_ROLE: 'secondary', VITOT_LEGACY_BACKGROUND: '1', VITOT_BACKGROUND: '1' });
  assert.equal(sec.schedulerRunsHere, false); assert.equal(sec.legacyBackground, false); assert.equal(sec.parentBackground, false); assert.equal(sec.writesEnabled, false);
  const unset = schedulerDecision({});
  assert.equal(unset.role, 'unset'); assert.equal(unset.schedulerRunsHere, false); assert.equal(unset.writesEnabled, true);
  assert.equal(schedulerDecision({ VITOT_LEGACY_BACKGROUND: '1' }).schedulerRunsHere, true);
  assert.equal(resolveHomeRole({ VITOT_HOME_ROLE: ' PRIMARY ' }), 'primary');
});
ok('modules/admin domain đợt 01', () => {
  const d = require('../backend/modules/admin/domain');
  const labels = { 9: 'Chờ chuyển hàng', 3: 'Đã nhận', 16: 'Đã thu tiền', 15: 'Hoàn một phần', 5: 'Đang hoàn', 6: 'Đã hủy' };
  const rows = d.adminTodayStatusRows([{ stat_date: '2026-12-24', status: 3 }, { stat_date: '2026-12-24', status: 3 }, { stat_date: '2026-12-23', status: 3 }], '2026-12-24', 7, labels);
  assert.deepEqual(rows.map(x => [x.status, x.count]), [[9,7],[3,2],[16,0],[15,0],[5,0],[6,0]]);
  assert.equal(d.adminTodayStatusRows([], '2026-12-24', null, labels).length, 5);
  assert.deepEqual(d.adminOnlineCountsFrom([{ id: 1, active: true }, { id: 2, active: true }, { id: 3, active: false }], new Set([2, 3])), { online: 1, total: 2 });
  const att = d.adminAttentionItems({ sale: { saleStaff: 9, reportersToday: 7 }, kho: { negStock: 2, cmpMismatch: 1, cmpTotal: 10 } }, { count: 3, oldestHours: 4.5 }, { queueCod: 2, queueCodSum: 136387306 });
  assert.deepEqual(att.map(x => x.title), ['2 mặt hàng tồn âm', 'Đơn chờ chuyển hàng đã lâu', 'COD chưa thu tồn đọng', '2 Sale chưa nộp báo cáo', '1 mặt hàng lệch đối chiếu POS']);
  assert.ok(att[2].desc.includes('136.387.306đ')); assert.ok(att[1].desc.includes('4,5 giờ'));
  assert.deepEqual(d.adminAttentionItems({}, null, null), []);
});
console.log(`backend modules harness: ${pass} PASS, 0 FAIL`);

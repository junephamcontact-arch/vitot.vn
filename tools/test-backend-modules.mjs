import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pass = 0; const ok = (name, fn) => { fn(); pass++; console.log('PASS', name); };
const backend = require('../backend/bootstrap').createBackend();
ok('đúng 13 module, không module 14', () => { assert.equal(backend.modules.length, 13); assert.equal(new Set(backend.modules.map(m => m.id)).size, 13); });
ok('thứ tự dependency thấp trước', () => assert.deepEqual(backend.modules.map(m => m.order), [1,2,3,4,5,6,7,8,9,10,11,12,13]));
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
ok('modules/hcns domain đợt 02', () => {
  const d = require('../backend/modules/hcns/domain');
  assert.equal(d.hrmClean('  A   B ', 10), 'A B'); assert.equal(d.hrmDate('2026-12-24x'), '2026-12-24'); assert.equal(d.hrmDate('24/12/2026'), '');
  assert.equal(d.hrmDays('2026-12-23','2026-12-24'), 2); assert.deepEqual(d.hrmDates('2026-12-23','2026-12-24'), ['2026-12-23','2026-12-24']);
  assert.equal(d.hrmNum('x'), 0);
  assert.deepEqual(d.hrmInsuranceMoney(10000000,{configured:true,employeeTotalRate:10.5,employerTotalRate:21.5}), {employeeAmount:1050000,employerAmount:2150000,totalAmount:3200000});
  assert.deepEqual(d.hrmInsuranceMoney(10000000,{configured:false}), {employeeAmount:null,employerAmount:null,totalAmount:null});
  assert.equal(d.hrmKpiAchievement({targetValue:100,actualValue:80}), 80);
  assert.deepEqual(d.hrmKpiScore([{targetValue:100,actualValue:80,weight:1},{targetValue:100,actualValue:100,weight:1}]), {score:90,counted:2,totalItems:2});
  assert.equal(d.hrmTrainingResult(80,70),'pass'); assert.equal(d.hrmDaysUntil('2026-12-25','2026-12-24'),1);
  assert.equal(d.hrmMaintenanceState('2026-12-20','2026-12-24'),'overdue');
});
ok('modules/quantri domain đợt 03', () => {
  const d = require('../backend/modules/quantri/domain');
  const act = d.createQuantriActivity({ activityStartDay:'2026-12-23', activityNow:() => new Date('2026-12-24T03:00:00Z') });
  assert.deepEqual(act.activityParts(new Date('2026-12-24T03:00:00Z')), {day:'2026-12-24',hour:10,minute:0});
  assert.equal(act.activityInWindow(new Date('2026-12-24T03:00:00Z')), true);
  assert.equal(act.activityInWindow(new Date('2026-12-24T16:00:00Z')), false);
  assert.equal(d.activityClean('a@b',80),'a-b'); assert.equal(d.activityActionOf('POST','/api/attendance'),'attendance-punch');
  assert.equal(d.activityPercentile([0,10],50),100); assert.equal(d.activityPercentile([],95),0);
  assert.equal(d.archiveShouldRun({date:'2026-12-24',hm:'22:45'},{enabled:true,time:'22:45'},null),true);
  assert.equal(d.archiveShouldRun({date:'2026-12-24',hm:'22:45'},{enabled:true,time:'22:45'},{date:'2026-12-24'}),false);
  assert.equal(d.RETENTION_DAYS.auditImportant,90);
});
ok('modules/sale domain đợt 04', () => {
  const d = require('../backend/modules/sale/domain');
  assert.equal(d.saleReportDateNorm('24/12/2026'),'2026-12-24');
  const r = d.saleReportNorm({date:'2026-12-24',name:' A ',orders:'2',leads:10,newOrders:3,revenue:'1.000.000'});
  assert.equal(r.name,'A'); assert.equal(r.revenue,1000000);
  assert.deepEqual(d.saleAggReports([r]).total,{count:1,revenue:1000000,orders:2,leads:10});
  assert.equal(d.saleAggFor('errors',[{date:'2026-12-01',fine:100,paid:true}]).total.fine,100);
  assert.equal(d.saleCountFor('kpiPlan',{'2026-12':{rows:[1,2]}}),2);
  assert.equal(d.saleMirrorEmpty('reports',[]),true);
  assert.deepEqual(d.saleScheduleParts({shift:'2026-12-24: P'}),{date:'2026-12-24',code:'P'});
  assert.equal(d.saleKpiSpotCheck({'2026-12':{rows:[{name:'A',baseRev:0,kpiDT:2000000}]}},[r])['2026-12'][0].pctDT,50);
});
ok('modules/mkt domain đợt 05', () => {
  const d = require('../backend/modules/mkt/domain');
  assert.equal(d.inboxPageId({address:'https://pages.fm/api/public_api/v1/pages/123/conversations'}),'123');
  assert.throws(() => d.inboxPageId({address:'https://pages.fm/'}), /Page ID/);
  assert.deepEqual(d.MKT_SHARED_KEY_WRITE.mktLeads,['mkt','quantri','sale']);
  assert.deepEqual(d.MKT_SHARED_KEY_READ.mktCampaigns,['mkt','quantri','admin','giamdoc']);
});
ok('modules/shopee domain đợt 06', () => {
  const d = require('../backend/modules/shopee/domain');
  assert.equal(d.validScheduleTime('23:00'),true); assert.equal(d.validScheduleTime('24:00'),false);
  assert.equal(d.nextShopeeRunAt({enabled:false,time:'23:00'}),null);
  assert.equal(d.nextShopeeRunAt({enabled:true,time:'23:00'},new Date('2026-12-24T10:00:00Z')),'2026-12-24T16:00:00.000Z');
  assert.equal(d.isShopeeName('VITOT-Shopee'),true); assert.equal(d.isShopeeName('Vitot Food'),false);
  assert.equal(d.normScopeId(' 00430292047 '),'430292047');
  assert.equal(d.selectedScopeSnapshot({selectedScopes:[{id:'001',name:'A'}]}).get('1'),'A');
  assert.deepEqual(d.SHOPEE_SHARED_KEY_WRITE.spOrders,['shopee','kho']);
  assert.throws(() => d.shopeeCreds({secret:'{}'}), /Partner ID/);
});
ok('modules/kho domain đợt 07', () => {
  const d = require('../backend/modules/kho/domain');
  assert.equal(d.khoProposalPub({id:'3',product_code:'CUA',qty:'2.5'}).qty,2.5);
  assert.equal(d.khoThresholdOf(new Map([['khối lượng',5]]),'Kg'),5);
  assert.deepEqual(d.khoInventoryCounts([{stock:1},{stock:0,outStock:true,stockAlert:true},{stock:1,lowStock:true,stockAlert:true}]),
    {all:3,available:2,out:1,low:1,lowStock:1,mismatch:0,stockAlerts:2});
  assert.equal(d.khoSlipQty({lines:[{qty:2},{qty:3,voided:true}]}),2);
  assert.equal(d.weighRequestedText({sale_note:'ít',requested_qty:1.5}),'Note: ít · Cần cân: 1,5 Kg');
});
ok('đệm POS một variation một thẻ tồn Kho', () => {
  const c = require('../backend/shared/pos-catalog-cache');
  const warehouseNameById = { whHN:'Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân' };
  const raw = (id, sampleCode, variant, sellable, stock) => ({
    id, display_id:sampleCode, barcode:sampleCode, remain_quantity:sellable,
    fields:[{ name:'Loại', value:variant, keyValue:sampleCode }],
    product:{ display_id:'1027', name:'Ba Rọi Mắm Tỏi', measure_group_id:87 },
    variations_warehouses:[{ warehouse_id:'whHN', remain_quantity:sellable,
      actual_remain_quantity:stock, returning_quantity:stock-sellable }]
  });
  const pos400 = c.mapPosVariation(raw('v400','1027-LOAI 400G','Loại 400g',14,15), { 87:{ unit:'Gói' } }, warehouseNameById);
  const pos250 = c.mapPosVariation(raw('v250','1027-LOAI 250G','Loại 250g',24,25), { 87:{ unit:'Gói' } }, warehouseNameById);
  assert.equal(pos400.name, 'Ba Rọi Mắm Tỏi');
  assert.equal(pos400.label, 'Ba Rọi Mắm Tỏi');
  assert.equal(pos400.attribute, 'Loại 400g');
  assert.equal(pos400.sampleCode, '1027-LOAI 400G');
  assert.equal(pos400.stock, 15); assert.equal(pos400.posStock, 15);
  assert.equal(pos400.sellable, 14); assert.equal(pos400.posSellable, 14);
  assert.equal(pos250.stock, 25); assert.equal(pos250.sellable, 24);
  const posSize = c.mapPosVariation({ id:'vSize', display_id:'10165-6', barcode:'1021-2',
    fields:[{ name:'Size', value:'5-6', keyValue:'5-6' }],
    product:{ display_id:'1016', name:'Cua Cốm Rệu', measure_group_id:19652 },
    variations_warehouses:[] }, {}, warehouseNameById);
  assert.equal(posSize.attribute, 'Size: 5-6');
  assert.equal(c.normalizePosCatalogItem({ name:'Cua Cốm Rệu', variant:'5-6' }).attribute, '5-6');
  const catalog = [pos400, { ...pos400 }, pos250];
  assert.equal(c.dedupePosCatalogItems(catalog).length, 2);
  const fs = require('fs');
  const inventorySource = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  const rowsFn = inventorySource.slice(inventorySource.indexOf('async function khoInventoryRows()'),
    inventorySource.indexOf('/* Số tổng Kho một mốc:'));
  assert.equal(rowsFn.includes('computeLedger()'), false);
  assert.equal(rowsFn.includes('pendingPosIn: 0'), true);
  assert.equal(rowsFn.includes('mismatch: false'), true);
  const cardSource = fs.readFileSync('src/app/data/0451-phong-kho-can-ton-lich-su.js', 'utf8');
  assert.equal(cardSource.includes('Tồn app'), false);
  assert.equal(cardSource.includes('Chưa đẩy POS "+fmt(r.pendingPosIn)'), false);
  const viewerSource = fs.readFileSync('src/app/data/0400-drive-anh-app-xem-anh-gon.js', 'utf8');
  assert.equal(viewerSource.includes('lineIndex:lineIndex,photoType:"backup"'), true);
  assert.equal(viewerSource.includes('openViewer(items,title,sub,start)'), true);
  assert.equal(cardSource.includes('t.id+"|"+i+"|backup"'), true);
  assert.equal(cardSource.includes('t.id+"|"+i+"|photo"'), true);
  const acctSource = fs.readFileSync('src/app/data/0479-ke-toan-kiem-soat-kho-that.js', 'utf8');
  assert.equal(acctSource.includes('<th>Tồn thực tế Kho</th>'), false);
  assert.equal(acctSource.includes('<th>Chưa đẩy POS</th>'), false);
  assert.equal(acctSource.includes('<th>Chênh lệch</th>'), false);
});
ok('integrations/pos contract trước Vận đơn/Ship', () => {
  const c = require('../backend/integrations/pos/contract');
  assert.deepEqual([...c.POS_POOL_STATUSES],[8,9]); assert.deepEqual([...c.POS_READ_STATUSES],[8,9,2,6,7]);
  assert.equal(c.posCanConfirmReceived(2),true); assert.equal(c.posCanConfirmReceived(9),false);
  assert.equal(c.posPartnerFeeWritable('received'),true); assert.equal(c.posPartnerFeeWritable('cancel'),false);
  assert.equal(c.shipPosCanceledDeleted(6),true); assert.equal(c.shipPosStatusMessage(8),'Chờ đóng hàng.');
  assert.equal(c.shipPosStatusMessage(2),''); assert.equal(c.posMoneyOrNull(''),null); assert.equal(c.posMoneyOrNull('0'),0);
});
ok('modules/thungan domain đợt 08', () => {
  const d = require('../backend/modules/thungan/domain');
  assert.deepEqual(d.shipCodDepositPub({deposit_date:'2026-12-24',ship_id:1,amount:'500000',orders:2}),
    {date:'2026-12-24',shipId:'1',shipName:'',amount:500000,orders:2,at:'',byName:''});
  const t = d.createThunganDomain({todayKey:()=>'2026-12-24'});
  assert.equal(t.shipCodAgeDays('2026-12-22'),2);
  assert.equal(d.shipHistEffectiveCod({pos_status:3,cod:'100'}),100);
  assert.equal(d.shipHistEffectiveCod({pos_status:6,cod:100}),0);
  assert.equal(d.shipTodayEffectiveFee({pos_status:7,partner_fee:30}),0);
  assert.deepEqual(d.THUNGAN_SHARED_KEY_WRITE.tnTien,['thungan','ketoan','ketoan-th']);
});
ok('modules/vandon domain đợt 09', () => {
  const d = require('../backend/modules/vandon/domain');
  assert.equal(d.vandonOutcomeOf({pos_status:3,ship_confirmed_date:'2026-12-24'}).key,'success');
  assert.equal(d.vandonOutcomeOf({pos_status:6,ended_date:'2026-12-24'}).key,'cancelled');
  assert.equal(d.vandonOutcomeOf({unclaimed_at:'x',unclaimed_date:'2026-12-24'}).key,'unclaimed');
  assert.equal(d.vandonEffectiveFee({pos_status:6,partner_fee:30000}),0);
  assert.equal(d.vandonEffectiveFee({pos_status:3,partner_fee:'30000'}),30000);
  assert.equal(d.vandonIsHolding({claimed_at:'x'}),true);
  assert.equal(d.vandonIsHoldingAt({claimed_date:'2026-12-23'},'2026-12-24'),true);
  assert.equal(d.vandonRowMatchesQ({pos_order_id:252796,customer_name:'Nguyễn Văn A'},'nguyen van a',''),true);
  assert.equal(d.vandonZeroBucket('1','Sơn').success,0);
});
ok('modules/ship domain đợt 10', () => {
  const d = require('../backend/modules/ship/domain');
  assert.equal(d.shipPosClaimKey(20000801,252796),'20000801:252796');
  assert.equal(d.shipClaimResultReady({},2),true); assert.equal(d.shipClaimResultReady({},9),false);
  assert.equal(d.shipClaimResultGate({},2),null);
  assert.equal(d.shipClaimResultGate({},9).code,'POS_NOT_SHIPPED');
  assert.equal(d.shipClaimResultGate(null,2).code,'CLAIM_REQUIRED');
  assert.equal(d.shipInternalNoteHidesCommon({internalNote:'chú',internalNoteKnown:true}),true);
  assert.equal(d.shipInternalNoteHidesCommon({internalNote:'Hủy giữ lúc 14:32',internalNoteKnown:true}),false);
  assert.equal(d.shipInternalNoteHidesCommon({internalNote:'',internalNoteKnown:true}),false);
  assert.equal(d.shipNoteAppend('','Ship: Sơn - 090'),'Ship: Sơn - 090');
  assert.equal(d.shipNoteAppend('Ship: Sơn - 090','Ship: Sơn - 090'),'Ship: Sơn - 090');
  assert.equal(d.shipNoteReplaceLines('Ship: Cũ\nchú',['Ship: Cũ'],'Ship: Mới'),'Ship: Mới\nchú');
  assert.equal(d.shipNoteIsUnclaimedLine('Đã hủy giữ'),true);
  /* June 22:03 24/12/2026: mẫu ghi chú POS Ship/Vận đơn đủ ngày giờ VN. */
  const atNote='2026-12-24T14:55:00.000Z'; /* 21:55 Asia/Bangkok */
  assert.equal(d.shipNoteHoldLine({name:'Lê Tuấn Sơn',phone:'0901234567',method:'GIỮ',at:atNote}),'Ship: Lê Tuấn Sơn - 0901234567 - đã giữ 24/12/2026 21:55');
  assert.equal(d.shipNoteHoldLine({name:'Lê Tuấn Sơn',phone:'0901234567',method:'QUÉT',at:'2026-12-24T17:05:00.000Z'}),'Ship: Lê Tuấn Sơn - 0901234567 - đã quét 25/12/2026 00:05');
  assert.equal(d.shipNoteUnclaimedLine('Lê Tuấn Sơn',atNote),'Ship: Lê Tuấn Sơn - hủy giữ 24/12/2026 21:55');
  assert.equal(d.shipNoteConfirmedLine('Lê Tuấn Sơn',atNote),'Ship: Lê Tuấn Sơn - xác nhận đã nhận 24/12/2026 21:55');
  assert.equal(d.shipNoteVandonAssignedLine({name:'Lê Tuấn Sơn',phone:'0901234567',at:atNote}),'Lê Tuấn Sơn - 0901234567 - vận đơn gán 24/12/2026 21:55');
  assert.equal(d.shipNoteVandonCanceledLine({name:'Lê Tuấn Sơn',phone:'0901234567',at:atNote}),'Lê Tuấn Sơn - 0901234567 - vận đơn hủy 24/12/2026 21:55');
  assert.equal(d.shipNoteIsUnclaimedLine('Ship: Lê Tuấn Sơn - hủy giữ 24/12/2026 21:55'),true);
  assert.equal(d.shipNoteIsUnclaimedLine('Lê Tuấn Sơn - 0901234567 - vận đơn hủy 24/12/2026 21:55'),true);
  assert.equal(d.shipNoteIsVandonAssignedLine('Lê Tuấn Sơn - 0901234567 - vận đơn gán 24/12/2026 21:55'),true);
  assert.equal(d.shipNoteIsConfirmedLine('Ship: Lê Tuấn Sơn - xác nhận đã nhận 24/12/2026 21:55'),true);
  assert.equal(d.shipInternalNoteHidesCommon({internalNote:'Ship: Lê Tuấn Sơn - hủy giữ 24/12/2026 21:55',internalNoteKnown:true}),false);
  assert.equal(d.shipInternalNoteHidesCommon({internalNote:'Lê Tuấn Sơn - 0901234567 - vận đơn hủy 24/12/2026 21:55',internalNoteKnown:true}),false);
  assert.equal(d.shipInternalNoteHidesCommon({internalNote:'Ship: Lê Tuấn Sơn - 0901234567 - đã giữ 24/12/2026 21:55',internalNoteKnown:true}),true);
  assert.equal(d.shipInternalNoteHidesCommon({internalNote:'Lê Tuấn Sơn - 0901234567 - vận đơn gán 24/12/2026 21:55',internalNoteKnown:true}),true);
  assert.equal(d.shipNoteHasHoldLine('chú\nShip: Lê Tuấn Sơn - 0901234567 - đã giữ 24/12/2026 21:55','Ship: Lê Tuấn Sơn - 0901234567'),true);
  assert.equal(d.shipNoteHasHoldLine('Ship: Lê Tuấn Sơn - 0901234567 - đã quét 24/12/2026 21:55','Ship: Lê Tuấn Sơn - 0901234567'),true);
  assert.equal(d.shipNoteHasHoldLine('Lê Tuấn Sơn - 0901234567 - vận đơn gán 24/12/2026 21:55','Ship: Lê Tuấn Sơn - 0901234567'),true);
  assert.equal(d.shipNoteHasVandonAssignedLine('Ship: Lê Tuấn Sơn - 0901234567 - đã giữ 24/12/2026 21:55','Ship: Lê Tuấn Sơn - 0901234567'),false);
  assert.equal(d.shipNoteHasHoldLine('Ship: Lê Tuấn Sơn - 0901234567 · GIỮ 24/12/2026 21:55','Ship: Lê Tuấn Sơn - 0901234567'),true);
  assert.equal(d.shipNoteHasHoldLine('Ship: Lê Tuấn Sơn - 0901234567','Ship: Lê Tuấn Sơn - 0901234567'),false);
});
ok('modules/ketoan domain đợt 11', () => {
  const d = require('../backend/modules/ketoan/domain');
  assert.equal(d.isAccountantU({dept:'ketoanth'}),true); assert.equal(d.isAccountantU({dept:'sale',role:'Sale'}),false);
  assert.equal(d.hrmPayrollRound(1234567,1000),1235000);
  const line = d.hrmPayrollCalcLine(
    {workDays:20,paidLeaveDays:0,baseSalary:10000000,allowances:[],items:[{kind:'bonus',amount:500000}],insuranceBase:5000000},
    {standardWorkDays:20,attendanceBonusAmount:300000},
    {configured:true,employeeTotalRate:10.5,employerTotalRate:21.5});
  assert.equal(line.gross,10800000); assert.equal(line.net,10275000); assert.equal(line.employerCost,11875000);
  assert.deepEqual(line.warnings,[]);
  assert.deepEqual(d.KETOAN_SHARED_KEY_WRITE.ktDaily,['ketoan','ketoan-th']);
});
ok('modules/ketoan-th domain đợt 12', () => {
  const d = require('../backend/modules/ketoan-th/domain');
  const totals = d.hrmPayrollTotals([{gross:100,net:90},{gross:200.005,net:180}]);
  assert.equal(totals.people,2); assert.equal(totals.gross,300.01); assert.equal(totals.net,270);
  const rec = d.hrmPayrollReconcile([{staffId:1,name:'A',baseSalary:100,gross:100,net:90,employerCost:110,warnings:[]}],
    {gross:100,net:90,employerCost:110});
  assert.equal(rec.ok,true);
  const k = d.createKetoanthDomain({warehouseEntries:() => [{stock:1.23456},{stock:-5},{stock:2}]});
  assert.deepEqual(k.warehouseSummary(),{totalQty:3.235,productCount:2});
  assert.deepEqual(d.profitFeeDiff([
    {stat_date:'2026-12-01',status:3,shipping_fee:50000,partner_fee:30000},
    {stat_date:'2026-12-02',status:16,shipping_fee:40000,partner_fee:40000},
    {stat_date:'2026-11-01',status:3,shipping_fee:99999,partner_fee:1},
    {stat_date:'2026-12-03',status:3,shipping_fee:null,partner_fee:1}],'2026-12'),
    {value:20000,orders:2});
  assert.equal(require('../backend/integrations/pos/contract').POS_ST_PAID,16);
});
ok('modules/giamdoc domain đợt 13', () => {
  const d = require('../backend/modules/giamdoc/domain');
  assert.equal(d.isDirectorUser({dept:'giamdoc'}),true);
  assert.equal(d.isDirectorUser({dept:'giamdoc',admin:true}),false);
  assert.equal(d.isTrueAdmin({dept:'quantri',role:'Admin'}),true);
  assert.equal(d.isAdminLike({dept:'sale'}),false);
  assert.equal(d.isDirector({role:'Giám đốc'}),true); assert.equal(d.isDirector({role:'Sale'}),false);
  assert.equal(d.daysInMonthOf('2026-02'),28);
  assert.deepEqual(d.saleOverviewWeeks('2026-02')[3],{idx:3,label:'Tuần 4',range:'22–28',days:7,from:'2026-02-22',to:'2026-02-28'});
});

/* Handler trích Modular Monolith: registry 13 module, route không trùng,
   handler mock giữ nguyên status/body/quyền; Ship/Vận đơn đóng băng luồng. */
await (async () => {
  const sent = [];
  const send = (res, status, body, opts) => { sent.push({ status, body, opts }); return body; };
  assert.equal(Object.keys(backend.handlers).length, 13);
  assert.deepEqual(backend.legacyEndpoints.ship, ['/api/ship-pos/orders','/api/ship-pos/my-today','/api/ship-pos/my-stats','/api/ship-pos/cod-recon']);
  assert.deepEqual(backend.legacyEndpoints['ketoan-th'], ['/api/admin/profit','/api/dashboard']);
  const extracted = Object.values(backend.handlers).flatMap(h => (h.ROUTES || []).map(r => r.id + ' ' + (r.method || '*') + ' ' + String(r.path)));
  assert.equal(new Set(extracted).size, extracted.length);
  assert.equal(extracted.length, 114); /* 01/01/2027 gỡ registry chết 8 module ngoài vùng khóa */
  assert.deepEqual(Object.fromEntries(Object.entries(backend.handlers).filter(([,h])=>h.ROUTES).map(([k,h])=>[k,h.ROUTES.length])),
    { thungan:4, ketoan:4, vandon:12, kho:74, ship:20 });
  for (const m of ['admin','hcns','quantri','sale','mkt','shopee','ketoan-th','giamdoc'])
    assert.equal(backend.handlers[m].ROUTES, undefined, m + ' đã gỡ registry chết');
  // Marketing Ads daily report: save/list/delete with fake Neon Sale
  {
    const calls=[]; let body={action:'save',reportDate:'2026-12-24',groupKey:'cua-long',ib:38,dat:10,mua:8,spend:896794,revenue:3484500,profit:455550};
    const deps={audit:()=>{},isAdmin:u=>u.dept==='admin',isDirector:()=>false,nowText:()=>'31/12/2026 18:21',readBody:async()=>body,send,
      dbQuery:async(sql,params,dept)=>{calls.push({sql,dept});assert.equal(dept,'sale');
        if(sql.includes('INSERT INTO marketing_ads'))return{rows:[{id:9,report_date:params[0],group_key:params[1],ib:params[2],dat:params[3],mua:params[4],spend:params[5],revenue:params[6],profit:params[7]}]};
        if(sql.includes('UPDATE marketing_ads'))return{rows:[{report_date:'2026-12-24',group_key:'cua-long'}]};
        return{rows:[]};}};
    await backend.handlers.mkt.mktAdsReportsHandler(deps,{req:{},res:{},user:{name:'MKT',dept:'mkt'}});
    assert.equal(sent.at(-1).status,200);assert.equal(sent.at(-1).body.row.spend,896794);
    body={action:'delete',id:9,reason:'Nhập nhầm',confirm:true};
    await backend.handlers.mkt.mktAdsReportsHandler(deps,{req:{},res:{},user:{name:'MKT',dept:'mkt'}});
    assert.equal(sent.at(-1).status,200);
  }
  // Admin 410 pre-auth + POS metrics gate
  backend.handlers.admin.dbMigrationClosedHandler({ send }, { res: {} });
  assert.equal(sent.at(-1).status, 410);
  backend.handlers.admin.posMetricsHandler({ send, needAdmin: () => false, nowFull: () => 'x', posMcpMetricsSnapshot: () => ({}) }, { req: {}, res: {} });
  assert.equal(sent.at(-1).status, 410); // needAdmin tự trả 403, handler không gửi thêm
  // HCNS pin-reset options
  backend.handlers.hcns.pinResetOptionsHandler({ send, departmentNames: () => ['Sale','Kho'] }, { res: {} });
  assert.deepEqual(sent.at(-1).body, { ok: true, departments: ['Sale','Kho'] });
  // Kho summary: quyền, không ETag (304 rỗng làm KPI thành 0)
  await backend.handlers.kho.khoSummaryHandler(
    { send, canKhoApproveU: () => true, needFeature: () => false, refreshKho: async () => {}, khoSummaryCounts: async () => ({ asOf: 't', rev: 1 }) },
    { req: {}, res: {}, user: {} });
  assert.deepEqual(sent.at(-1), { status: 200, body: { asOf: 't', rev: 1 }, opts: undefined });
  // Sale gate 403 + payload part
  const saleDeps = { send, FEATURES: [{ key: 'sale-report' }], canDo: () => false, saleReadPrep: async () => {}, buildSalePayload: part => ({ sig: 's', part: part || '' }) };
  await backend.handlers.sale.saleVersionHandler(saleDeps, { res: {}, user: {} });
  assert.equal(sent.at(-1).status, 403);
  saleDeps.canDo = () => true;
  await backend.handlers.sale.salePayloadHandler(saleDeps, { res: {}, user: {}, url: new URL('http://x/api/sale?part=reports') });
  assert.deepEqual(sent.at(-1).body, { sig: 's', part: 'reports' });
  // Quản trị client-error: audit + thông báo Admin, cắt độ dài
  let audited = null, notified = null;
  await backend.handlers.quantri.clientErrorHandler(
    { send, readBody: async () => ({ title: 'T', message: 'M', view: 'V' }),
      audit: (req, user, action, detail) => { audited = [action, detail]; },
      state: { staff: [{ active: true, name: 'Admin A' }] }, isAdmin: () => true,
      insertNotifications: async rows => { notified = rows; }, nowVi: () => '24/12/2026' },
    { req: {}, res: {}, user: { name: 'NV', boPhan: 'Sale' } });
  assert.equal(audited[0], 'Lỗi nhân viên báo Admin');
  assert.equal(notified[0][2], 'Admin A');
  assert.deepEqual(sent.at(-1).body, { ok: true });
  // Vận đơn đọc: ships + lag; Ship telemetry ghi RAM dùng chung
  const shipLagSamples = {};
  await backend.handlers.ship.shipLagSampleHandler(
    { send, readBody: async () => ({ action: 'claim', ms: 120, ok: true }), shipLagSamples },
    { req: {}, res: {} });
  assert.equal(shipLagSamples.claim.length, 1);
  backend.handlers.vandon.vandonShipLagHandler(
    { send, canAct: () => true, isAdmin: () => false, shipLagSamples }, { res: {}, user: {} });
  assert.equal(sent.at(-1).body.lag.claim.medianMs, 120);
  backend.handlers.vandon.vandonShipsHandler(
    { send, isAdmin: () => false, canAct: () => true,
      state: { staff: [{ id: '1', name: 'Sơn', active: true, dept: 'ship' }, { id: '2', name: 'Sale', active: true, dept: 'sale' }] },
      shipPosKeyOfPerson: () => 'key' }, { res: {}, user: {} });
  assert.deepEqual(sent.at(-1).body.ships, [{ id: '1', name: 'Sơn', hasPosKey: true }]);
  // Đóng băng luồng Ship/Vận đơn: claim/confirm/assign không nằm route trích
  assert.equal(backend.handlers.ship.FROZEN_LEGACY_ROUTES.length, 0); assert.ok(backend.handlers.ship.ROUTES.some(r=>r.path==='/api/ship-pos/claim')); assert.equal(typeof backend.handlers.ship.shipClaimHandler,'function'); assert.equal(typeof backend.handlers.ship.shipConfirmHandler,'function');
  assert.equal(backend.handlers.vandon.FROZEN_LEGACY_ROUTES.length, 0); assert.ok(backend.handlers.vandon.ROUTES.some(r=>r.path==='/api/vandon/assign')); assert.equal(typeof backend.handlers.vandon.vandonAssignHandler,'function'); assert.equal(typeof backend.handlers.vandon.vandonPoolHandler,'function');
  pass++; console.log('PASS handlers trích 13 module + Ship/Vận đơn handler thật trong module');
})();


/* v89: Sale lịch tuần nhận roster + lịch đăng kí đủ bộ phận mình,
   không nhận bộ phận khác/trường nhạy cảm; HCNS giữ toàn công ty. */
await (async () => {
  const norm = v => String(v || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
  async function run(user) {
    let out = null;
    const datasets = {
      'hr.people': { rows: [
        { name:'Sale A', dept:'Sale', role:'Sale', phone:'x', baseSalary:1 },
        { name:'Sale B', dept:'sale', role:'Sale', phone:'y' },
        { name:'Kho A', dept:'Kho', role:'Kho', phone:'z' }] },
      'hr.schedule': { rows: [
        { name:'Sale A', dept:'Sale', date:'2026-12-28', form:'Online' },
        { name:'Sale B', dept:'', date:'2026-12-28', form:'Offline' },
        { name:'Kho A', dept:'Kho', date:'2026-12-28', form:'Offline' }],
        defaultModes: [
          { name:'Sale A', dept:'Sale', mode:'Online' },
          { name:'Kho A', dept:'Kho', mode:'Offline' }] },
      'hr.attendance': { rows: [] }
    };
    await backend.handlers.admin.handleData({
      DATA_CACHE_MS: 1, HR_DATA_KEYS: ['hr.people','hr.attendance','hr.schedule'],
      HR_READ_DEPTS: ['hcns','admin','giamdoc'],
      bangkokParts: () => ({ dateKey:'2026-12-27', hour:14, minute:48 }),
      collectDatasets: async () => ({ datasets, sources:[{ok:true}], metrics:{} }),
      connLoad: () => ({}), dataForceAt: new Map(),
      getSession: () => ({ rec:{ user } }),
      hrDatasetSummary: (k, ds) => { ds.total = (ds.rows || []).length; return ds; },
      hrNormKey: norm, isAdminLike: u => !!(u.admin || u.director),
      isTrueAdmin: u => !!u.admin,
      mergeHrWorkflow: (data, ds) => {
        ds['hr.people'].rows.push({ name:'Kho Workflow', dept:'Kho', phone:'w' });
      },
      mergeLegacyStaff: async () => {}, opsToday: () => ({}),
      resolveSessionUser: async () => user,
      sendJson: (req, res, status, body) => { out = { status, body }; return body; },
      wfState: () => ({}), wfSummary: () => ({})
    }, {}, {}, new URL('http://x/api/data?keys=hr.people,hr.schedule,hr.attendance'));
    return out;
  }
  const sale = await run({ name:'Sale A', dept:'sale', deptLabel:'Sale' });
  assert.deepEqual(sale.body.datasets['hr.people'].rows.map(r => r.name), ['Sale A','Sale B']);
  assert.ok(sale.body.datasets['hr.people'].rows.every(r => !('phone' in r) && !('baseSalary' in r)));
  assert.deepEqual(sale.body.datasets['hr.schedule'].rows.map(r => r.name), ['Sale A','Sale B']);
  assert.deepEqual(sale.body.datasets['hr.schedule'].defaultModes.map(r => r.name), ['Sale A']);
  const hcns = await run({ name:'HCNS A', dept:'hcns', deptLabel:'HCNS' });
  assert.equal(hcns.body.datasets['hr.people'].rows.length, 4);
  assert.equal(hcns.body.datasets['hr.schedule'].rows.length, 3);
  pass++; console.log('PASS lịch tuần Sale đủ bộ phận mình, HCNS toàn công ty');
})();


ok('phiếu chế biến chỉ lấy xuất Sang chế biến còn lượng dùng được', () => {
  const fs = require('fs');
  const backendSource = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  assert.equal(backendSource.includes("const PROC_EXPORT_TYPE = 'Sang chế biến';"), true);
  assert.equal(backendSource.includes("String(s.exportType || '').trim() !== PROC_EXPORT_TYPE"), true);
  assert.equal(backendSource.includes('exportType: PROC_EXPORT_TYPE, purpose: PROC_EXPORT_TYPE'), true);
  const formSource = fs.readFileSync('src/app/data/0450-phong-kho-dac-ta-221226.js', 'utf8');
  assert.equal(formSource.includes('j.exportType==="Sang chế biến"'), true);
  assert.equal(formSource.includes('(s.exportType||s.purpose)==="Sang chế biến"'), true);
  assert.equal(formSource.includes('Number(l.remaining)>0'), true);
  for (const path of [
    'src/departments/sale/chuc-nang/0136-bieu-mau-sale-kho.js',
    'src/departments/sale/chuc-nang/0220-bieu-mau-sale-kho.js',
    'src/departments/sale/chuc-nang/0137-thao-tac-sale-kho.js',
    'src/departments/sale/chuc-nang/0221-thao-tac-sale-kho.js'
  ]) {
    const src = fs.readFileSync(path, 'utf8');
    assert.equal(src.includes('(x.exportType||x.purpose||x.why)==="Sang chế biến"') || src.includes('(x.exportType||x.purpose||x.why)!=="Sang chế biến"'), true, path);
    assert.equal(src.includes('Xuất bán"&&x.status'), false, path);
  }
  const purposes = ['Sang chế biến', 'Xuất bán', 'Hủy hàng hỏng', 'Chuyển kho', ''];
  assert.deepEqual(purposes.filter(x => x === 'Sang chế biến'), ['Sang chế biến']);
});

ok('Kế toán trùng ID POS và xuất cân không chờ xác nhận', () => {
  const fs = require('fs');
  const kho = fs.readFileSync('backend/modules/kho/handlers.js', 'utf8');
  const legacy = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  assert.equal(kho.includes('không xác nhận trùng được'), false);
  assert.equal(kho.includes('cho phép Kế toán xác nhận trùng ID phiếu POS'), true);
  assert.equal(kho.includes('function isWeighSaleOutSlip'), true);
  assert.equal(kho.includes('pendingPos: state.khoSlips.filter(s => needsPosConfirm(s)'), true);
  assert.equal(kho.includes("posUnconfirmed') === '1') slips = slips.filter(s => needsPosConfirm(s)"), true);
  assert.equal(legacy.includes("status: 'not_required'"), true);
  const isWeigh = s => s.type === 'out' && (s.exportType === 'Bán hàng (yêu cầu cân)' || /^Phiếu cân\s+CAN-/.test(s.note || ''));
  const slips = [
    { type:'in' }, { type:'out', exportType:'Xuất bán' }, { type:'process' },
    { type:'out', exportType:'Bán hàng (yêu cầu cân)' },
    { type:'out', exportType:'', note:'Phiếu cân CAN-301226-1 · Dòng 2 · Mã đơn POS 123' }
  ];
  assert.deepEqual(slips.filter(s => ['in','out','process'].includes(s.type) && !isWeigh(s)).length, 3);
});

ok('Danh sách phiếu Kho tìm theo mục đích thay ô tìm kiếm', () => {
  const fs = require('fs');
  const ui = fs.readFileSync('src/app/data/0479-ke-toan-kiem-soat-kho-that.js', 'utf8');
  const kho = fs.readFileSync('backend/modules/kho/handlers.js', 'utf8');
  assert.equal(ui.includes('<span>Tìm theo mục đích</span>'), true);
  assert.equal(ui.includes('data-vt479-filter="purpose"'), true);
  assert.equal(ui.includes('data-vt479-q'), false);
  for (const purpose of ['Tất cả mục đích','Sang chế biến','Xuất bán','Hủy hàng hỏng','Chuyển kho','Bán hàng yêu cầu cân']) assert.equal(ui.includes(purpose), true, purpose);
  assert.equal(kho.includes("url.searchParams.get('purpose')"), true);
  assert.equal(kho.includes('isWeighSaleOutSlip(s)'), true);
});

ok('Chương trình Sale phản hồi tức thì, ảnh thật, không tải lại toàn bộ', () => {
  const fs = require('fs');
  const ui = fs.readFileSync('src/app/data/0398-chuong-trinh-sale-tao-that.js', 'utf8');
  const table = fs.readFileSync('src/departments/admin/chuc-nang/0087-man-chuyen-biet.js', 'utf8');
  const mkt = fs.readFileSync('backend/modules/mkt/handlers.js', 'utf8');
  const legacy = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  assert.equal((ui.match(/loadPromos\(true\)/g) || []).length, 1);
  assert.equal(ui.includes('promoBusy[key]'), true);
  assert.equal(ui.includes('state.promos.splice(idx,1)'), true);
  assert.equal(ui.includes('upsertPromo(j.promo,editing)'), true);
  assert.equal(ui.includes('Đang lưu…'), true);
  assert.equal(table.includes('promoThumbHTML(p)'), true);
  assert.equal(table.includes('&size=thumb'), true);
  assert.equal(table.includes('loading="lazy"'), true);
  assert.equal(table.includes('button type="button" class="promo-thumb has-img promo-thumb-view"'), true);
  assert.equal(table.includes('data-vt-photo-kind="sale-promo"'), true);
  assert.equal(table.includes('Bấm để xem ảnh phóng to'), true);
  const viewer = fs.readFileSync('src/app/data/0400-drive-anh-app-xem-anh-gon.js', 'utf8');
  assert.equal(viewer.includes('contentTop'), true);
  assert.equal(viewer.includes('size=view'), true);
  assert.equal((mkt.match(/clearCache\(\);/g) || []).length >= 6, true);
  assert.equal(mkt.includes('await attNotify'), false);
  assert.equal((legacy.match(/__set_salePromosCache39/g) || []).length >= 5, true);
});

ok('Gương RAM phiếu cân chỉ hôm nay, gộp phiếu bẩn', () => {
  const m = require('../backend/modules/kho/weigh-mirror');
  const range = { fromMs: 1000, toMs: 1999 };
  const cur = [
    { id: 1, code: 'CAN-1', createdMs: 1500, lines: [{ status: 'waiting' }] },
    { id: 2, code: 'CAN-2', createdMs: 500, lines: [{ status: 'ordered' }] },
    { id: 3, code: 'CAN-3', createdMs: 400, lines: [{ status: 'weighed' }] }
  ];
  const fresh = [
    { id: 1, code: 'CAN-1', createdMs: 1500, lines: [{ status: 'weighed' }] },
    { id: 4, code: 'CAN-4', createdMs: 1600, lines: [{ status: 'waiting' }] },
    { id: 5, code: 'CAN-5', createdMs: 300, lines: [{ status: 'cancelled' }] }
  ];
  const merged = m.weighMirrorMerge(cur, fresh, ['CAN-1', 'CAN-4', 'CAN-5'], range);
  assert.deepEqual(merged.map(r => r.code), ['CAN-4', 'CAN-1']);
  assert.equal(merged[1].lines[0].status, 'weighed');
  assert.deepEqual(m.weighMirrorAlert(merged), [{ id: 4, code: 'CAN-4' }]);
  assert.equal(m.weighLineWaitingAlert({ status: 'waiting', backupPhotoCode: '1,07', backupPhotoFileId: 'x' }), false);
  assert.equal(m.weighLineWaitingAlert({ status: 'waiting' }), true);
  const fs = require('fs');
  const legacy = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  const kho = fs.readFileSync('backend/modules/kho/handlers.js', 'utf8');
  const ui = fs.readFileSync('src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js', 'utf8');
  assert.equal(legacy.includes('weighRangeMs(todayKey(), todayKey())'), true);
  assert.equal(legacy.includes('Date.now() - 7 * 86400000'), false);
  assert.equal(legacy.includes("pgTablesFingerprint(['weigh_requests', 'weigh_lines'])"), true);
  assert.equal(legacy.includes('Phiếu cân · Xác nhận mua'), true);
  assert.equal(legacy.includes('Phiếu cân · Danh sách'), true);
  assert.equal(kho.includes('await loadKho();\n    await weighLoadDeductedMirror();'), false);
  assert.equal(kho.includes('khoSlipIncremental(KHO_TABS.out'), true);
  assert.equal(ui.includes('bounds=[today,today]'), true);
  const weighUi = fs.readFileSync('src/app/data/0405-phieu-can-ba-tab-loc-thoi-gian.js', 'utf8');
  assert.equal(weighUi.includes('["yesterday","Hôm qua"]'), false);
  assert.equal(weighUi.includes('data-vt-weigh-range'), false);
  assert.equal(weighUi.includes('["het-hang","Hết hàng"]'), true);
  assert.equal(weighUi.includes('raw==="backordered"||raw==="da-dat-hang")return "het-hang"'), true);
  assert.equal(weighUi.includes('/out|het|hết/.test(raw))return "het-hang"'), true);
  assert.equal(weighUi.includes('"het-hang":0'), true);
  assert.equal(legacy.includes('async function weighAutoCancelOverdue()'), true);
  assert.equal(legacy.includes("l.status IN ('waiting','weighed','out','backordered')"), true);
  assert.equal(legacy.includes("Tự hủy: phiếu cân qua ngày"), true);
  assert.equal(legacy.includes("OR r.id IN (SELECT request_id FROM weigh_lines WHERE status IN ('waiting','weighed'))"), false);
  const autoSeg = legacy.slice(legacy.indexOf('async function weighAutoCancelOverdue()'), legacy.indexOf('/* Quét ngoại lệ: đơn POS đã hủy'));
  assert.equal(autoSeg.includes("'ordered'"), false);
  assert.equal(autoSeg.includes('DELETE FROM weigh_'), false);
  assert.equal(legacy.includes('client_op_id'), true);
  assert.equal(legacy.includes('weigh_requests_client_op_uidx'), true);
  assert.equal(kho.includes("dbTxDept('kho'"), true);
  assert.equal(/khoApiWeighPostHandler\(deps, ctx\) \{[\s\S]*?const \{[^}]*\bdbTxDept\b[^}]*\} = deps;/.test(kho), true);
  assert.equal(kho.includes('ON CONFLICT (sale_id, client_op_id)'), true);
  assert.equal(kho.includes('khoSlipIncremental(KHO_TABS[type], rows)'), true);
  assert.equal(ui.includes('clientOpId:submitOpId'), true);
  assert.equal(legacy.includes('function khoRamPatch(kind, d)'), true);
  assert.equal(kho.includes("khoRamPatch('posConfirm'"), true);
  assert.equal(kho.includes("khoRamPatch('void'"), true);
  assert.equal(kho.includes("khoRamPatch('check'"), true);
  assert.equal(kho.includes('khoSlipIncremental(KHO_TABS.in, rows)'), true);

});

console.log(`backend modules harness: ${pass} PASS, 0 FAIL`);
ok('Cân Admin + ảnh dự phòng không khóa dòng + camera dự phòng quét kg', () => {
  const fs = require('fs');
  const kho = fs.readFileSync('src/app/data/0451-phong-kho-can-ton-lich-su.js', 'utf8');
  const weigh = fs.readFileSync('src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js', 'utf8');
  const scan = fs.readFileSync('src/app/data/0448-quet-so-can-opencv-gemini.js', 'utf8');
  assert.equal(kho.includes('me().dept==="kho"||isAdmin()'), true);
  assert.equal(weigh.includes('String(l.status||"").toLowerCase()==="weighed"'), true);
  assert.equal(scan.includes('fallbackCapture(kgInput,onDone)'), true);
  assert.equal(scan.includes('scanFileHit(file)'), true);
  const legacy = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  const khoHandlers = fs.readFileSync('backend/modules/kho/handlers.js', 'utf8');
  for (const dead of ['pgImportKho','mirrorPendingKhoVoids','khoVoidMirror','ensureKhoVoidTab','ensureKhoPosConfirmTab','ensureKhoCatalogTabs','ensurePosSyncTabs','ĐƠN_POS_ẨN','KHO_SHEET_ID','db-import-kho','db-void-mirror-retry']) assert.equal(legacy.includes(dead), false, dead);
  assert.equal(legacy.includes("kho: 'neon-kho'"), true);
  assert.equal(legacy.includes("out.kho = 'neon-kho'"), true);
  assert.equal(legacy.includes('function khoPgActive() { return deptEnvConfigured(\'kho\'); }'), true);
  assert.equal(legacy.includes('Kho không dùng Google Sheet'), true);
  assert.equal(khoHandlers.includes('sheetMirrored'), false);
  assert.equal(weigh.includes('backupPhotoCode') && weigh.includes('cho-xac-nhan'), true);
  const confirmSeg=khoHandlers.slice(khoHandlers.indexOf('Kiểm tra nguồn ghi TRƯỚC')); assert.equal(confirmSeg.indexOf('khoWriteGuardError') < confirmSeg.indexOf('UPDATE weigh_requests SET pos_order_id'), true);
  assert.equal(khoHandlers.includes("status IN ('weighed','waiting')"), true);
});
ok('Đăng xuất tắt sạch giao diện/loa + thông báo chỉ trong ngày', () => {
  const fs = require('fs');
  const auth = fs.readFileSync('src/app/auth/0384-dang-nhap-that-phan-quyen-route.js', 'utf8');
  const weigh = fs.readFileSync('src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js', 'utf8');
  const legacy = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  const quantri = fs.readFileSync('backend/modules/quantri/handlers.js', 'utf8');
  const sw = fs.readFileSync('src/sw.js', 'utf8');
  assert.equal(auth.includes('function clearAppSurface(opts)'), true);
  assert.equal(auth.includes('speechSynthesis.cancel()'), true);
  assert.equal(auth.lastIndexOf('clearAuthForLogin();') < auth.indexOf('vitotDisablePushOnLogout'), true);
  assert.equal(weigh.includes('if(!authed())return false; /* đăng xuất: loa/banner tắt ngay */'), true);
  assert.equal(weigh.includes('return k===today;'), true);
  assert.equal(quantri.includes("=== todayKey(); /* June 01/01/2027"), true);
  assert.equal(quantri.includes('unread: scoped85.filter'), true);
  assert.equal(legacy.includes('WHERE read = true AND ${dateKey}'), false);
  assert.equal(sw.includes('closeOldDayNotifications'), true);
});

ok('Đăng xuất xóa dấu vết nhận diện tab/cookie/cache máy dùng chung', () => {
  const fs = require('fs');
  const auth = fs.readFileSync('src/app/auth/0384-dang-nhap-that-phan-quyen-route.js', 'utf8');
  const admin = fs.readFileSync('backend/modules/admin/handlers.js', 'utf8');
  assert.equal(auth.includes('function purgeIdentityTraces()'), true);
  assert.equal(auth.includes('document.title="VITOT FOOD"'), true);
  assert.equal(auth.includes('shell.removeAttribute("data-view-dept")'), true);
  assert.equal(auth.includes('"vt-keep-screen-v2":1'), true);
  assert.equal(auth.includes('"vt-weigh-today-"'), true);
  assert.equal(auth.includes('"vt-ship-pos-wallet-cache-v75|"'), true);
  assert.equal(auth.includes('map[code].pending'), true);
  assert.equal(auth.includes('document.cookie="vh-device-id=; Path=/; Max-Age=0'), true);
  assert.equal(auth.includes('new BroadcastChannel("vitot-auth")'), true);
  assert.equal(auth.includes('api("/api/auth/logout"'), true);
  assert.equal(admin.includes("'vh-device-id=; Path=/; Max-Age=0; SameSite=Lax'"), true);
  assert.equal(admin.includes("p === '/api/auth/logout' && req.method === 'POST'"), true);
});

ok('Bỏ Cây vận hành khỏi tài khoản nhân viên, Admin/Giám đốc giữ', () => {
  const fs = require('fs');
  const layer = fs.readFileSync('src/app/data/0485-bo-cay-van-hanh-nhan-vien.js', 'utf8');
  const build = fs.readFileSync('tools/build-static.mjs', 'utf8');
  const registryGen = fs.readFileSync('tools/gen-screen-registry.mjs', 'utf8');
  assert.equal(build.includes('0485-bo-cay-van-hanh-nhan-vien.js'), true);
  assert.equal(layer.includes('var BLOCKED=["cay-luong-kin","cay-van-hanh","luong-kin-van-hanh"]'), true);
  assert.equal(layer.includes('dept==="admin"||dept==="giamdoc"'), true);
  assert.equal(layer.includes('delete S[dept+":"+screen]'), true);
  assert.equal(layer.includes('if(blocked(screen)&&!leaderAccount())'), true);
  assert.equal(layer.includes('if(blocked(state.screen)&&!leaderAccount())'), true);
  assert.equal(layer.includes('luong-kin-diem-nghen'), true); /* chỉ trong comment: Điểm nghẽn giữ */
  assert.equal(registryGen.includes("dept!=='admin'&&dept!=='giamdoc'"), true);
  for (const mod of ['sale','kho','van-don','ship','ke-toan-noi-bo','ke-toan-tong-hop','thu-ngan','mkt-ads','quan-tri-toi-uu']) {
    const meta = fs.readFileSync('src/departments/'+mod+'/module.json', 'utf8');
    assert.equal(meta.includes('/cay-van-hanh'), false, mod);
    assert.equal(meta.includes('/luong-kin-van-hanh'), false, mod);
  }
});

ok('Dọn code an toàn 01/01/2027 không tái phát', () => {
  const fs = require('fs');
  assert.equal(fs.existsSync('src/departments/shopee/chuc-nang/0193-shopee.js'), false);
  assert.equal(fs.readFileSync('docs/source-manifest.json', 'utf8').includes('0193-shopee'), false);
  const registry = fs.readFileSync('src/config/screen-registry.js', 'utf8');
  assert.ok(registry.length < 4000, 'registry runtime rút gọn');
  assert.equal(registry.includes('"screens":[]'), true);
  const seed = fs.readFileSync('src/departments/admin/chuc-nang/0085-sale-mot-nguon-du-lieu-cho-trang-chu-bao-cao-kpi-lich-cham-cong-.js', 'utf8');
  for (const key of ['staffList:[]','connections:[]','onlineUsers:[]','reminders:[]','myReports:{}'])
    assert.equal(seed.includes(key), true, key);
  for (const m of ['admin','hcns','sale','quantri','mkt','giamdoc','shopee','ketoan-th']) {
    const h = fs.readFileSync('backend/modules/' + m + '/handlers.js', 'utf8');
    assert.equal(h.includes('createHandlers'), false, m);
    assert.equal(/\bROUTES\b/.test(h), false, m);
  }
  const gateway = fs.readFileSync('backend/api-gateway/index.js', 'utf8');
  assert.equal(gateway.includes('REGISTRY_MODULES'), true);
  assert.equal(gateway.includes('dispatchHandlers'), false);
  assert.equal(gateway.includes('routeOwner'), false);
  const appCu = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  for (const dead of ['khoCatalogSearch','posItemIndex','khoLedgerEntriesFor','deleteDriveFile','msgSheetRowsToState','workingDaysOf'])
    assert.equal(appCu.includes(dead), false, dead);
});

ok('Neon Kho kẹt pool tự tái tạo, lỗi cân không hiện 0 giả', () => {
  const fs = require('fs');
  const appCu = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  assert.equal(appCu.includes('function dbPoolRecycle(dept, reason)'), true);
  assert.equal(appCu.includes('dbPoolRecycle(dept, e.message)'), true);
  assert.equal(appCu.includes('await dbPool(dept).query(text, params)'), true);
  const kho = fs.readFileSync('backend/modules/kho/handlers.js', 'utf8');
  assert.equal(kho.includes('send(res, 503, { ok: false, dbReady: false'), true);
  const fe = fs.readFileSync('src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js', 'utf8');
  assert.equal(fe.includes('__vtWeighErrAt'), true);
  assert.equal(fe.includes('}).catch(function(){}).then(function(){weighBusy=false;'), false);
});

ok('Cổng gọi server thống nhất + cổng Neon, backend đóng băng', () => {
  const fs = require('fs');
  const fe = fs.readFileSync('src/app/data/0486-cong-goi-server-thong-nhat.js', 'utf8');
  const build = fs.readFileSync('tools/build-static.mjs', 'utf8');
  const central = fs.readFileSync('src/app/data/0385-trang-thai-trong-chua-ket-noi.js', 'utf8');
  assert.equal(build.includes('0486-cong-goi-server-thong-nhat.js'), true);
  assert.equal(fe.includes('var MAX=4'), true);
  assert.equal(fe.includes('url.pathname.indexOf("/api/")!==0'), true);
  assert.equal(fe.includes('inFlightGet[key]'), true);
  assert.equal(fe.includes('clientOpId'), true);
  assert.equal(fe.includes('x-vitot-gateway-retry'), true);
  assert.equal(central.includes('"x-vitot-gateway-retry":"0"'), true);
  const appCu = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  assert.equal(appCu.includes('async function dbGateRun(dept, text, fn)'), true);
  assert.equal(appCu.includes('g.active < 4'), true);
  assert.equal(appCu.includes('job.pri === 1 ? 3 : 2'), true);
  assert.equal(appCu.includes("e.code = 'DB_GATE_TIMEOUT'"), true);
  assert.equal(appCu.includes('dbGateRun(dept, text, () => dbQueryUngated(text, params, dept))'), true);
  assert.equal(fs.existsSync('docs/dong-goi-phong-ban/CONG-GOI-SERVER-BACKEND-DONG-BANG-2027-01-01.md'), true);
});

ok('Phân quyền ma trận thật tùy chỉnh, cấu hình chỉ Admin, rollback', () => {
  const fs = require('fs');
  const appCu = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  for (const needle of ['PERM_ACTION_KEYS', 'function canAction(staff, feature, action)',
    'function permActionsOf(staff, feature)', 'function permActionForRequest(req)',
    'canAction(u, feature, action)'])
    assert.equal(appCu.includes(needle), true, needle);
  const admin = fs.readFileSync('backend/modules/admin/handlers.js', 'utf8');
  for (const needle of ["b.scope === 'matrix'", "b.scope === 'rollback'",
    "'perm_history'", 'Cấu hình hệ thống chỉ Admin',
    'Admin/Giám đốc giữ chuẩn khóa', 'Phân quyền ma trận', 'Khôi phục phân quyền'])
    assert.equal(admin.includes(needle), true, needle);
  const fe = fs.readFileSync('src/app/data/0487-vai-tro-phan-quyen-02.js', 'utf8');
  for (const needle of ['/api/legacy/permissions', 'data-vt-perm-action',
    'data-vt-perm-scope', 'Lưu ma trận', 'Khôi phục bản trước',
    'Giám sát độc lập', 'Cấu hình hệ thống chỉ Admin'])
    assert.equal(fe.includes(needle), true, needle);
  assert.equal(fe.includes('chỉ ánh xạ hiển thị'), false);
  /* June 01/01/2027: bỏ khối điều chỉnh mức quyền cũ cho gọn;
     dữ liệu mức Quản lí/Nhân viên + khôi phục ma trận giữ nguyên. */
  for (const gone of ['Điều chỉnh mức quyền hiện tại','vt-perm-current',
    'panelHTML(body.innerHTML)'])
    assert.equal(fe.includes(gone), false, gone);
  assert.equal(fe.includes('panel.querySelector(".set-foot")'), true);
  /* Thẻ Mẫu quyền gọn: tên+số người một hàng, mô tả/trạng thái toàn rộng. */
  for (const needle of ['vt-perm-template-top','vt-perm-template-sub',
    'vt-perm-template-state'])
    assert.equal(fe.includes(needle), true, needle);
  for (const gone of ['vt-perm-template-main','vt-perm-template-meta'])
    assert.equal(fe.includes(gone), false, gone);
  const permCss = fs.readFileSync(
    'src/styles/layout/0101-vai-tro-phan-quyen-02.css', 'utf8');
  for (const needle of ['grid-template-columns:276px',
    '.vt-perm-template{display:grid','.vt-perm-template-top{display:flex',
    '.vt-perm-template-state{display:flex'])
    assert.equal(permCss.includes(needle), true, needle);
  const rootServer = fs.readFileSync('server.js', 'utf8');
  assert.equal(rootServer.includes("permissions:{levels:{}}"), true);
  assert.equal(admin.includes("'perm_history'"), true);
});

ok('Tiêu đề màn chỉ một lần trên topbar PC/Mobile, không lặp tên', () => {
  const fs = require('fs');
  const js = fs.readFileSync(
    'src/app/data/0482-tieu-de-man-tren-topbar-pc.js', 'utf8');
  const css = fs.readFileSync(
    'src/styles/layout/0096-tieu-de-man-tren-topbar-pc.css', 'utf8');
  for (const needle of ['#content .set-head h3',
    '#content .panel-head h3', 'vt-duplicate-title-text',
    'vt-duplicate-title-empty', 'ensureMobileTitleEl',
    'm-screen-title', 'normalizedTitle'])
    assert.equal(js.includes(needle), true, needle);
  for (const needle of ['#content .vt-title-in-topbar',
    '#content .vt-duplicate-title-empty',
    '.m-header .m-screen-title:not([hidden])',
    '.m-header.vt-has-screen-title .m-brand-txt'])
    assert.equal(css.includes(needle), true, needle);
  const settings = fs.readFileSync(
    'src/common/cay-luong-kin/0377-man-gom-chuc-nang-theo-cay.js',
    'utf8');
  assert.equal(settings.includes('Tìm trong mục này…'), true);
  assert.equal(settings.includes('Tìm trong "+g.title'), false);
  const perm = fs.readFileSync(
    'src/app/data/0487-vai-tro-phan-quyen-02.js', 'utf8');
  assert.equal(perm.includes('<b>Ma trận quyền thật</b>'), true);
  assert.equal(perm.includes('<b>02 · Vai trò & phân quyền</b>'), false);
});

ok('Nhật ký thao tác bảng gọn, không tìm kiếm/lọc, giữ phân trang', () => {
  const fs = require('fs');
  const settings = fs.readFileSync(
    'src/common/cay-luong-kin/0377-man-gom-chuc-nang-theo-cay.js', 'utf8');
  const start = settings.indexOf('function vtLogHTML()');
  const end = settings.indexOf('/* 08 · Giao diện:', start);
  const log = settings.slice(start, end);
  for (const needle of ['vt-audit-panel',
    'vt-audit-table','Người thực hiện','Hành động','Bộ phận','Thời gian',
    'data-per-page="30"','data-audit-box','data-paged'])
    assert.equal(log.includes(needle), true, needle);
  for (const gone of ['<h3>Nhật ký thao tác</h3>','itemsPanel({search:',
    'vt-audit-toolbar','vt-audit-filters','data-audit-filter',
    'data-audit-search','data-audit-total','vt-audit-count',
    'Tìm theo tên tài khoản người thực hiện','listSearchHTML'])
    assert.equal(log.includes(gone), false, gone);
  const css = fs.readFileSync(
    'src/styles/layout/0102-nhat-ky-thao-tac-gon.css', 'utf8');
  for (const needle of ['.vt-audit-table thead th{position:sticky',
    'grid-template-areas:"stt actor dept detail"',
    '.vt-audit-action small'])
    assert.equal(css.includes(needle), true, needle);
  for (const gone of ['.vt-audit-toolbar','.vt-audit-filters',
    '.vt-audit-count'])
    assert.equal(css.includes(gone), false, gone);

  const vm = require('vm');
  const controller = fs.readFileSync(
    'src/app/data/0488-nhat-ky-thao-tac-loc-that.js', 'utf8');
  const sandbox = {
    window: { innerWidth: 1440, addEventListener() {} },
    document: {
      readyState: 'loading',
      addEventListener() {},
      querySelector() { return null; },
      querySelectorAll() { return []; },
      getElementById() { return null; },
    },
    setTimeout,
  };
  sandbox.window.window = sandbox.window;
  vm.runInNewContext(controller, sandbox);
  const f = sandbox.window.VitotAuditPager;
  assert.deepEqual(
    { ...f.pageSlice(100, 2, 30, true) },
    { page: 2, pages: 4, per: 30, start: 30, end: 60 });
  assert.deepEqual(
    { ...f.pageSlice(23, 9, 30, true) },
    { page: 1, pages: 1, per: 30, start: 0, end: 23 });
  for (const needle of ['data-page-size', 'data-page-go',
    'e.stopPropagation()'])
    assert.equal(controller.includes(needle), true, needle);
  for (const gone of ['data-audit-filter', 'data-audit-search',
    'VitotAuditFilter', 'syncChips', 'addEventListener("input"'])
    assert.equal(controller.includes(gone), false, gone);
});

ok('Kết nối & đồng bộ 5 nhóm, nút chuẩn chung', () => {
  const fs = require('fs');
  const js = fs.readFileSync('src/app/data/0489-ket-noi-dong-bo-5-nhom.js', 'utf8');
  const css = fs.readFileSync('src/styles/layout/0103-ket-noi-dong-bo-5-nhom.css', 'utf8');
  for (const x of ['Tổng quan','Neon & đường truyền','POS · Drive · Máy chủ','Key POS nhân viên','Cảnh báo & xử lí','data-vt-conn-tab','btn tinted sm','fchip'])
    assert.equal(js.includes(x), true, x);
  assert.equal(css.includes('.vt-conn-kpis'), true);
  assert.equal(css.includes('@media(max-width:767px)'), true);
});

ok('Key POS thêm/sửa/xóa, mã NV thật, kiểm tra sau lưu', () => {
  const fs = require('fs');
  const table = fs.readFileSync(
    'src/common/cay-luong-kin/0377-man-gom-chuc-nang-theo-cay.js', 'utf8');
  const js = fs.readFileSync(
    'src/departments/ship/chuc-nang/0412-key-pos-ship-luu-ben.js', 'utf8');
  const handler = fs.readFileSync('backend/modules/admin/handlers.js', 'utf8');
  for (const x of ['STT','Mã NV','p.employeeCode||"Chưa có mã"',
    '"Thêm key"','"Sửa key"','"Xóa key"','key-pos-delete','vt-kp-actions'])
    assert.equal(table.includes(x), true, x);
  for (const x of ['deleteRealKeyPos','clear:true',
    'Đã lưu bền, đang kiểm tra key vừa lưu trên POS',
    'Đã lưu và kiểm tra đạt Key POS','key-pos-delete'])
    assert.equal(js.includes(x), true, x);
  for (const x of ['Xoá key POS nhân viên','aliasIds','clearedAt'])
    assert.equal(handler.includes(x), true, x);
  assert.equal(js.includes('console.log'), false);
  const legacy = fs.readFileSync('backend/app-cu/server.js', 'utf8');
  for (const x of ['ship_pos_keys_backup_v1','mergeShipPosKeyMaps',
    'Bản sao lưu mã hóa','Neon cũ/các bộ phận',
    'Chỉ clearedAt tường minh mới xóa key'])
    assert.equal(legacy.includes(x), true, x);
});

ok('Bỏ thanh tab thừa, tab chính gọn, tìm kiếm cao bằng nút', () => {
  const fs = require('fs');
  const js = fs.readFileSync(
    'src/app/data/0490-bo-thanh-tab-thua-chuan-tab-chinh.js', 'utf8');
  const css = fs.readFileSync(
    'src/styles/layout/0104-chuan-tab-chinh-tim-kiem-bang-nut.css', 'utf8');
  for (const x of ['delete TREE_HUBS["app-ket-noi-links"]',
    'data-vt473-hub="app-ket-noi-links"','"cai-dat-ket-noi"',
    '"cai-dat-du-lieu"','"tong-quan-he-thong"',
    '"luong-kin-diem-nghen"','"van-de-he-thong"','"cai-tien"',
    'vt-main-tabs','vt-admin-pro','aria-current'])
    assert.equal(js.includes(x), true, x);
  for (const x of ['--vt-search-h:var(--vt-btn-h)',
    '--vt-search-h-sm:var(--vt-btn-h-sm)',
    'input[type="search"]','input[placeholder^="Tìm"]',
    '.vt-set-tools .vt-set-search','height:var(--vt-search-h)!important',
    'height:var(--vt-search-h-sm)!important','.vt-main-tabs',
    '.vt-conn-tabs','@media(max-width:767px)'])
    assert.equal(css.includes(x), true, x);
  const settings = fs.readFileSync(
    'src/common/cay-luong-kin/0377-man-gom-chuc-nang-theo-cay.js', 'utf8');
  for (const x of ['"Giám sát vận hành"','"tong-quan-he-thong"',
    '"luong-kin-diem-nghen"','"van-de-he-thong"','"cai-tien"',
    'screen:"cai-dat-ket-noi"','screen:"cai-dat-du-lieu"'])
    assert.equal(settings.includes(x), true, x);
});

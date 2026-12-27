'use strict';
/* Handler Ship thật (telemetry + giữ/quét/gán/xác nhận/COD) chuyển
   vào module 24/12/2026 theo phê duyệt June, giữ nguyên nghiệp vụ: hồ chung chỉ đơn không ghi chú nội bộ, chỉ POS Đã gửi hàng mới
   ấn Đã nhận, Ship lưu app không Neon. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/ship-pos/orders', '/api/ship-pos/my-today', '/api/ship-pos/my-stats', '/api/ship-pos/cod-recon']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'ship.lag-sample', method: 'POST', path: '/api/ship-pos/lag-sample', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipMyTodayHandler', method: 'GET', path: '/api/ship-pos/my-today', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipCodReconHandler', method: 'GET', path: '/api/ship-pos/cod-recon', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipCodDepositsHandler', method: 'GET', path: '/api/ship-pos/cod-deposits', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipCodDepositHandler', method: 'POST', path: '/api/ship-pos/cod-deposit', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipMyStatsHandler', method: 'GET', path: '/api/ship-pos/my-stats', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipHoldersHandler', method: 'GET', path: '/api/ship-pos/holders', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipPosNoteHandler', method: 'POST', path: '/api/ship-pos/pos-note', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipOrdersHandler', method: 'GET', path: '/api/ship-pos/orders', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipClaimHandler', method: 'POST', path: '/api/ship-pos/claim', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipUnclaimHandler', method: 'POST', path: '/api/ship-pos/unclaim', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipProofCapturedHandler', method: 'POST', path: '/api/ship-pos/proof-captured', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipBillPhotoHandler', method: 'POST', path: '/api/ship-pos/bill-photo', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipBillPhotosHandler', method: 'GET', path: '/api/ship-pos/bill-photos', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipBillPhotoDeleteHandler', method: 'POST', path: '/api/ship-pos/bill-photo-delete', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipBillPhotoFileHandler', method: 'GET', path: '/api/ship-pos/bill-photo-file', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipReorderHandler', method: 'POST', path: '/api/ship-pos/reorder', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipAdminConfirmSentHandler', method: 'POST', path: '/api/ship-pos/admin-confirm-sent', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipConfirmHandler', method: 'POST', path: '/api/ship-pos/confirm', phase: 'post-auth' }),
  Object.freeze({ id: 'ship.shipOutcomeHandler', method: 'POST', path: '/api/ship-pos/outcome', phase: 'post-auth' })
]);
const FROZEN_LEGACY_ROUTES = Object.freeze([]); /* handler thật đã chuyển vào module 24/12/2026, không còn route đóng băng legacy */
async function shipLagSampleHandler(deps, ctx) {
  const b = await deps.readBody(ctx.req).catch(() => ({}));
  const action = ['pool', 'claim', 'unclaim', 'confirm', 'outcome', 'scan'].includes(String(b.action || '')) ? String(b.action) : '';
  const ms = Math.round(Number(b.ms));
  if (!action || !Number.isFinite(ms) || ms < 0 || ms > 120000)
    return deps.send(ctx.res, 400, { error: 'Mẫu đo không hợp lệ.' });
  deps.shipLagSamples[action] = deps.shipLagSamples[action] || [];
  deps.shipLagSamples[action].push({ ms, at: Date.now(), ok: b.ok !== false });
  if (deps.shipLagSamples[action].length > 200) deps.shipLagSamples[action].splice(0, deps.shipLagSamples[action].length - 200);
  return deps.send(ctx.res, 200, { ok: true });
}
function createHandlers(deps = {}) {
  return Object.freeze([Object.freeze({ ...ROUTES[0], handle: ctx => shipLagSampleHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => shipMyTodayHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[2], handle: ctx => shipCodReconHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[3], handle: ctx => shipCodDepositsHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[4], handle: ctx => shipCodDepositHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[5], handle: ctx => shipMyStatsHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[6], handle: ctx => shipHoldersHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[7], handle: ctx => shipPosNoteHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[8], handle: ctx => shipOrdersHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[9], handle: ctx => shipClaimHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[10], handle: ctx => shipUnclaimHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[11], handle: ctx => shipProofCapturedHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[12], handle: ctx => shipBillPhotoHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[13], handle: ctx => shipBillPhotosHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[14], handle: ctx => shipBillPhotoDeleteHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[15], handle: ctx => shipBillPhotoFileHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[16], handle: ctx => shipReorderHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[17], handle: ctx => shipAdminConfirmSentHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[18], handle: ctx => shipConfirmHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[19], handle: ctx => shipOutcomeHandler(deps, ctx) })]);
}

/* Handler thật trích nguyên văn từ legacy api() (cấu trúc mới
   24/12/2026): giữ nguyên nghiệp vụ/API/thứ tự gate, dependency
   tiêm từ legacy, không đổi database/giao diện. */
async function shipMyTodayHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, POS_ST_CANCELED, POS_ST_DELETED, POS_ST_PAID, POS_ST_RECEIVED, TZ, addDaysKey, isAdmin, send, shipCodDateInWindow, shipCodOvernightExceptions, shipCodWindow, shipHistEffectiveCod, shipHistEnsureReady, shipHistNum, shipLocal119, shipPartnerFeeBackground102, shipPosKeyOfPerson, shipTodayEffectiveFee, shipTodayOutcomeOf, shipWalletAuditScan, todayKey } = deps;
    if (isAdmin(user)) return send(res, 403, { error: 'Admin chỉ theo dõi — tab Hôm nay là số riêng của từng ship, Admin xem ở Lịch sử giao hàng.' });
    if (user.dept !== 'ship') return send(res, 403, { error: 'Chỉ tài khoản Giao hàng mới xem được đơn hôm nay của mình.' });
    const dayParam = String(url.searchParams.get('day') || 'today');
    const dateParam = String(url.searchParams.get('date') || '');
    const codWin = shipCodWindow();
    let today;
    if (dateParam) {
      if (!shipCodDateInWindow(dateParam, codWin)) return send(res, 400, { error: `Chỉ xem đối soát COD trong Hôm nay/Hôm qua (2 ngày) ${codWin.from} → ${codWin.to} (Asia/Bangkok).` });
      today = dateParam;
    } else {
      if (dayParam !== 'today' && dayParam !== 'yesterday') return send(res, 400, { error: 'Tham số day không hợp lệ (chỉ today hoặc yesterday), hoặc dùng date trong Hôm nay/Hôm qua.' });
      today = dayParam === 'yesterday' ? addDaysKey(todayKey(), -1) : todayKey();
    }
    const exceptions = await shipCodOvernightExceptions(user.id).catch(() => []);
    try {
      await shipHistEnsureReady();
      const rows = shipLocal119.history.filter(r => String(r.ship_id) === String(user.id) && !r.unclaimed_at
        && (r.ship_confirmed_date === today
          || (r.ended_date === today && [POS_ST_RECEIVED, POS_ST_PAID, POS_ST_CANCELED, POS_ST_DELETED, 5, 15].includes(Number(r.pos_status))))
        /* v101 POS hủy sau Đã nhận: dòng ngày nhận gốc vẫn hiện Hủy */ 
        || (r.ship_confirmed_date === today && [POS_ST_CANCELED, POS_ST_DELETED, 5, 15].includes(Number(r.pos_status))))
        .sort((a,b)=>Number(b.id)-Number(a.id));
      const out = [];
      let totalCod = 0, totalPartnerFee = 0, pendingCount = 0, conflictCount = 0;
      for (const r of rows) {
        const oc = shipTodayOutcomeOf(r, today);
        if (!oc) continue; /* v101: Hủy/Hoàn hiện đúng ngày nhận gốc, COD/phí đã trừ */
        const cod = shipHistEffectiveCod(r);
        /* .76: đơn đang chờ ghi POS mà sổ chưa có phí book thì phí
           tạm tính = phí ship báo khách đã biết (số app sẽ điền khi
           ghi bù) để tổng của ship không bị thiếu trong lúc POS
           sập; ghi bù xong số thật tự thay. */
        let fee = shipTodayEffectiveFee(r);
        const qStatusRaw = String(r.pos_queue_status || '');
        const qStatus = (qStatusRaw === 'pending' || qStatusRaw === 'conflict') ? qStatusRaw : '';
        if (qStatus === 'pending') pendingCount++;
        if (qStatus === 'conflict') conflictCount++;
        if ((fee === null || fee === 0) && oc.key === 'success') {
          /* v102 ví tính phí ngay bằng shipping_fee dự kiến sẽ
             điền vào partner_fee; mở Ví kích hoạt ghi phí lại. */
          const sf = shipHistNum(r.shipping_fee);
          if (sf !== null && sf > 0) {
            fee = sf;
            const feeKey102 = shipPosKeyOfPerson(user.id, user.name);
            if (feeKey102) shipPartnerFeeBackground102({ shipId:user.id, shipName:user.name,
              apiKey:feeKey102, shopId:Number(r.shop_id) || POS_SHOP_VITOT,
              orderId:Number(r.pos_order_id),
              card:{ shippingFee:sf, partnerFee:shipHistNum(r.partner_fee) }, row:r });
          }
        }
        if (oc.key === 'cancelled' || oc.key === 'returned') fee = 0;
        else if (oc.key === 'partial' && fee !== null) fee = Math.round(fee / 2 / 1000) * 1000;
        if (oc.key === 'success' && cod !== null) totalCod += cod;
        if (fee !== null) totalPartnerFee += fee;
        out.push({
          orderId: Number(r.pos_order_id), shopId: Number(r.shop_id) || 0,
          customer: String(r.customer_name || ''), ...storedPhoneInfo(r.customer_phone), address: String(r.address || ''),
          saleCreatorName: String(r.sale_creator_name || ''), saleName: String(r.sale_creator_name || ''),
          claimedAt: String(r.claimed_at || ''),
          resultKey: oc.key, resultLabel: oc.label, resultAt: oc.at,
          endReason: String(r.end_reason || ''),
          cod, codPaid: Number(r.cod_paid_flag || 0) === 1,
          shippingFee: shipHistNum(r.shipping_fee),
          partnerFee: fee,
          posQueueStatus: qStatus
        });
      }
      out.sort((a, b) => String(b.resultAt || '').localeCompare(String(a.resultAt || '')) || b.orderId - a.orderId);
      const walletAudit = await shipWalletAuditScan(user.id);
      return send(res, 200, { ok: true, dbReady: true, date: today, day: dayParam, window: codWin, timezone: TZ,
        successOnly: false, total: out.length, totalCod, totalPartnerFee, pendingCount, conflictCount,
        walletAudit, walletAuditCount: walletAudit.length,
        exceptions, exceptionCount: exceptions.length, rows: out }, { etag: true });
    } catch (e) { console.error('[ship-pos/my-today] đọc sổ lịch sử lỗi:', e.message); return send(res, 500, { error: 'Không đọc được đơn hôm nay của bạn: ' + e.message }); }
}
async function shipCodReconHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canDo, isAdmin, isDirector, maybeShipHistPurge, send, shipCodReconciliation, shipHistRange, shipWalletAuditScan } = deps;
    if (!isAdmin(user) && !isDirector(user) && !canDo(user, 'cod-recon')) {
      return send(res, 403, { error: 'Tài khoản của bạn không xem được đối soát COD 2 ngày.' });
    }
    const range = shipHistRange(url);
    if (!range) return send(res, 400, { error: 'Khoảng ngày đối soát COD không hợp lệ.' });
    const shipId = String(url.searchParams.get('shipId') || '');
    try {
      maybeShipHistPurge();
      const recon = await shipCodReconciliation(range, shipId);
      recon.walletAudit = await shipWalletAuditScan(shipId);
      recon.walletAuditCount = recon.walletAudit.length;
      return send(res, 200, recon, { etag: true });
    } catch (e) {
      console.error('[ship-pos/cod-recon] đọc lỗi:', e.message);
      return send(res, 500, { error: 'Chưa đọc được đối soát COD 2 ngày — thử lại sau.' });
    }
}
async function shipCodDepositsHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { TZ, canDo, isAdmin, isDirector, send, shipCodDepositsFor, shipCodWindow, todayKey } = deps;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('date') || '')
      ? url.searchParams.get('date') : todayKey();
    const canSeeAll = isAdmin(user) || isDirector(user) || user.dept === 'vandon' || user.dept === 'thungan' || user.dept === 'ketoan' || user.dept === 'ketoanth' || user.dept === 'ketoannb' || canDo(user, 'cod-recon');
    if (!canSeeAll && user.dept !== 'ship') return send(res, 403, { error: 'Tài khoản của bạn không xem được trạng thái nộp COD.' });
    try {
      let rows = await shipCodDepositsFor(date);
      if (!canSeeAll) rows = rows.filter(r => r.shipId === String(user.id));
      return send(res, 200, { ok: true, date, window: shipCodWindow(), timezone: TZ, deposits: rows,
        mine: rows.find(r => r.shipId === String(user.id)) || null }, { etag: true });
    } catch (e) { console.error('[ship-pos/cod-deposits] đọc lỗi:', e.message); return send(res, 500, { error: 'Chưa đọc được trạng thái nộp COD — thử lại sau.' }); }
}
async function shipCodDepositHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, isAdmin, readBody, send, shipCodCollectedFor, shipCodDepositRecord, shipCodDepositsFor, state, todayKey } = deps;
    const bCod = await readBody(req).catch(() => ({}));
    const canConfirmOther = isAdmin(user) || user.dept === 'vandon' || user.dept === 'thungan';
    if (user.dept !== 'ship' && !canConfirmOther) return send(res, 403, { error: 'Chỉ ship / Vận đơn / Thu ngân / Admin mới xác nhận nộp COD được.' });
    const byNameCod = canConfirmOther && bCod.shipName
      ? state.staff.filter(x => x.active && x.dept === 'ship'
          && String(x.name || '').trim().toLowerCase() === String(bCod.shipName).trim().toLowerCase())
      : [];
    const targetShip = canConfirmOther && (bCod.shipId || bCod.shipName)
      ? (state.staff.find(x => x.active && String(x.id) === String(bCod.shipId || ''))
          || (byNameCod.length === 1 ? byNameCod[0] : null))
      : user;
    if (!targetShip) return send(res, 400, { error: 'Chưa chọn ship hợp lệ để đối soát COD.' });
    const date = todayKey();
    try {
      const existing = (await shipCodDepositsFor(date)).find(r => r.shipId === String(targetShip.id));
      if (existing) return send(res, 200, { ok: true, already: true, deposit: existing });
      const collected = await shipCodCollectedFor(targetShip.id, date);
      if (!collected) return send(res, 503, { error: 'Chưa đọc được số COD hôm nay — báo Vận đơn đối soát tay giúp nhé.' });
      const { deposit, already } = await shipCodDepositRecord(targetShip, date, collected);
      if (!already) audit(req, user, 'Ship xác nhận đã nộp COD',
        `${targetShip.name} nộp COD ngày ${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}: ${deposit.amount.toLocaleString('vi-VN')}đ · ${deposit.orders} đơn đã giao thành công (phí ship trả riêng, không trừ vào COD)`);
      return send(res, 200, { ok: true, already, deposit });
    } catch (e) { console.error('[ship-pos/cod-deposit] ghi lỗi:', e.message); return send(res, 500, { error: 'Chưa ghi được xác nhận nộp COD — thử lại sau.' }); }
}
async function shipMyStatsHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, POS_ST_CANCELED, fetchShipPosOrderById, isoToBkkDateKey, send, shipClaimOwnedBy, shipDeliveriesList, shipHistIsFailed, shipHistRowsInRange, shipPosClaimKey, shipPosClaims, shipPosKeyOf, todayKey } = deps;
    if (user.dept !== 'ship') return send(res, 403, { error: 'Chỉ tài khoản Giao hàng mới xem được số liệu của mình — Admin xem ở màn Số liệu ship.' });
    const date = todayKey();
    const myDeliveries = shipDeliveriesList().filter(d => shipClaimOwnedBy(d, user) && isoToBkkDateKey(d.at) === date);
    const apiKey = shipPosKeyOf(user.id);
    if (!apiKey) return send(res, 200, { date, connected: false, confirmed: myDeliveries.length, cod: 0, codMissing: myDeliveries.length, failed: 0, failedUnknown: 0 });
    /* Hợp các đơn cần đọc trạng thái/COD: bản ghi giao hôm nay (cờ
       delivered để cộng COD) ∪ claim hôm nay của ship này. */
    const targets = new Map();
    for (const d of myDeliveries) {
      targets.set(shipPosClaimKey(d.shopId, d.orderId), { shopId: d.shopId, orderId: d.orderId, delivered: true });
    }
    for (const c of Object.values(shipPosClaims())) {
      if (!shipClaimOwnedBy(c, user)) continue;
      if (isoToBkkDateKey(c.at) !== date) continue;
      const k = shipPosClaimKey(c.shopId, c.orderId);
      if (!targets.has(k)) targets.set(k, { shopId: c.shopId, orderId: c.orderId, delivered: false });
    }
    /* .20: đơn ship TỰ ĐẶT kết quả thất bại trong ngày (POST
       /api/ship-pos/outcome) — claim đã bị xóa và không có bản ghi
       giao nên hai nguồn trên không còn dấu. Bổ sung ứng viên từ
       dòng lịch sử KẾT THÚC HÔM NAY của chính ship này kèm trạng
       thái POS đã lưu: POS đọc lại được thì phân loại theo trạng
       thái hiện tại như thường; không đọc lại được thì trạng thái
       đã lưu là căn cứ (không tính failedUnknown). */
    {
      try {
        const hrows = await shipHistRowsInRange(date, date);
        for (const r of hrows) {
          if (String(r.ship_id) !== String(user.id)) continue;
          if (String(r.ended_date || '') !== date) continue;
          if (!shipHistIsFailed(r)) continue;
          const shopId = Number(r.shop_id) || POS_SHOP_VITOT, orderId = Number(r.pos_order_id);
          if (!orderId) continue;
          const k = shipPosClaimKey(shopId, orderId);
          const prev = targets.get(k);
          if (prev) prev.histStatus = Number(r.pos_status);
          else targets.set(k, { shopId, orderId, delivered: false, histStatus: Number(r.pos_status) });
        }
      } catch (e) { console.error('[my-stats] đọc lịch sử hôm nay lỗi:', e.message); }
    }
    /* .19: phân loại LOẠI TRỪ LẪN NHAU theo trạng thái POS HIỆN TẠI —
       đơn thuộc nhóm thất bại (6 hủy / 5 hoàn / 15 hoàn một phần) thì
       chỉ tính failed, KHÔNG tính confirmed và KHÔNG cộng COD (kể cả
       khi bản ghi giao nói đã xác nhận). Không đọc được trạng thái →
       giữ hành vi unknown cũ, không tự kết luận. */
    let cod = 0, codMissing = 0, failed = 0, failedUnknown = 0, confirmedCount = 0;
    await Promise.all([...targets.values()].map(async t => {
      let card = null;
      try { card = await fetchShipPosOrderById(apiKey, t.shopId, t.orderId); } catch { card = null; }
      if (!card) {
        if ([POS_ST_CANCELED, 5, 15].includes(Number(t.histStatus))) { failed++; return; }
        failedUnknown++; if (t.delivered) codMissing++; return;
      }
      if ([POS_ST_CANCELED, 5, 15].includes(Number(card.status))) { failed++; return; }
      if (t.delivered) { confirmedCount++; cod += Number(card.cod) || 0; }
    }));
    return send(res, 200, { date, connected: true, confirmed: confirmedCount, cod, codMissing, failed, failedUnknown });
}
async function shipHoldersHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, POS_STATUS_LABELS, POS_ST_RECEIVED, canSeeShipGeo, fetchShipPosOrderById, isoToBkkDateKey, needFeature, parseDateKey, send, shipClaimMethod, shipDeliveriesList, shipHistEffectiveCod, shipHistIsFailed, shipHistNum, shipHistPub, shipHistShipsList, shipHistValidDate, shipLocal119, shipPoolReaderKey, shipPosClaims, shipPosKeyOf, state, todayKey } = deps;
    if (!needFeature(req, res, 'ship-holders')) return;
    const today = todayKey();
    const dateRaw = String(url.searchParams.get('date') || '').trim();
    const date = dateRaw ? parseDateKey(dateRaw) : today;
    if (!date || !shipHistValidDate(date)) return send(res, 400, { error: 'Ngày không hợp lệ.' });
    const shipFilter = String(url.searchParams.get('ship') || '').trim();

    let dbReady = true, note = '';
    let histRows = shipLocal119.history.filter(r =>
      r.ship_confirmed_date === date || r.claimed_date === date
      || (r.claimed_date && r.claimed_date < date
        && (!r.ship_confirmed_date || r.ship_confirmed_date > date)
        && (!r.unclaimed_date || r.unclaimed_date > date)
        && (!r.ended_date || r.ended_date > date))
      || (r.claimed_date && r.claimed_date <= date && [5,6,7,15].includes(Number(r.pos_status))
        && !r.unclaimed_at && (!r.ended_date || r.ended_date <= date)));
    if (!histRows) {
      histRows = [];
      for (const c of Object.values(shipPosClaims())) {
        const at = String(c.at || '');
        histRows.push({
          id: 0, shop_id: Number(c.shopId) || POS_SHOP_VITOT, pos_order_id: Number(c.orderId),
          ship_id: c.shipId || '', ship_name: c.shipName || '',
          claimed_at: at, claimed_date: isoToBkkDateKey(at),
          ship_confirmed_at: '', ship_confirmed_date: '', vandon_confirmed_at: '', vandon_confirmed_by_name: '',
          unclaimed_at: '', unclaimed_date: '', ended_at: '', ended_date: '',
          pos_status: null, pos_status_name: '', customer_name: '', customer_phone: '', address: '', tracking_code: '',
          hold_from_status: c.holdFromStatus == null ? null : Number(c.holdFromStatus), picked_at: String(c.pickedAt || ''), picked_date: isoToBkkDateKey(c.pickedAt), claim_method: shipClaimMethod(c), proof_photo_id: c.proofPhotoId == null ? null : Number(c.proofPhotoId), proof_file_id: String(c.proofFileId || ''), proof_at: String(c.proofAt || ''), proof_date: isoToBkkDateKey(c.proofAt),
          cod: null, shipping_fee: null, partner_fee: null, source: 'fallback-claim'
        });
      }
      for (const d of shipDeliveriesList()) {
        const at = String(d.at || '');
        if (isoToBkkDateKey(at) !== date) continue;
        histRows.push({
          id: 0, shop_id: Number(d.shopId) || POS_SHOP_VITOT, pos_order_id: Number(d.orderId),
          ship_id: d.shipId || '', ship_name: d.shipName || '',
          claimed_at: '', claimed_date: '',
          ship_confirmed_at: at, ship_confirmed_date: date, vandon_confirmed_at: '', vandon_confirmed_by_name: '',
          unclaimed_at: '', unclaimed_date: '', ended_at: '', ended_date: '',
          pos_status: POS_ST_RECEIVED, pos_status_name: POS_STATUS_LABELS[POS_ST_RECEIVED],
          customer_name: '', customer_phone: '', address: '', tracking_code: '',
          cod: null, shipping_fee: null, partner_fee: null, source: 'fallback-delivery'
        });
      }
    }

    const isHoldingAt = r => !!r.claimed_date && r.claimed_date <= date
      && (!r.ship_confirmed_date || r.ship_confirmed_date > date)
      && (!r.unclaimed_date || r.unclaimed_date > date)
      && (!r.ended_date || r.ended_date > date);
    const isSuccessAt = r => r.ship_confirmed_date === date;
    const isReceivedAt = r => (r.claimed_date === date && !r.unclaimed_at)
      || (!r.claimed_date && r.ship_confirmed_date === date);

    /* .24: SQL đã thu hẹp theo ngày (ở trên) có thể thiếu DÒNG GỐC
       của claim hiện hành trong các ca lệch (dòng đã xác nhận/kết
       thúc từ ngày trước nhưng claim vẫn còn) — tra bổ sung đúng các
       bộ (shop, đơn, ship) của claim mà tập đã nạp không có, để phần
       đối chiếu bên dưới vẫn tìm thấy dòng gốc như trước. */
    if (date === today && dbReady && histRows) {
      const present = new Set(histRows.map(r => `${Number(r.shop_id) || 0}:${Number(r.pos_order_id)}:${r.ship_id}`));
      const missingPairs = [];
      const seenPair = new Set();
      for (const c of Object.values(shipPosClaims())) {
        const shopId = Number(c.shopId) || POS_SHOP_VITOT, orderId = Number(c.orderId);
        const key = `${shopId}:${orderId}:${c.shipId}`;
        if (!orderId || !c.shipId || present.has(key) || seenPair.has(key)) continue;
        seenPair.add(key);
        missingPairs.push({ shopId, orderId, shipId: String(c.shipId) });
      }
      if (missingPairs.length) {
        try {
          const extra = shipLocal119.history.filter(r => missingPairs.some(x =>
            Number(r.shop_id) === x.shopId && Number(r.pos_order_id) === x.orderId && String(r.ship_id) === x.shipId));
          histRows.push(...extra);
        } catch (e) { console.error('[ship-holders] tra dòng gốc cho claim đối chiếu lỗi:', e.message); }
      }
    }

    /* Đối chiếu claim hiện hành cho hôm nay: claim còn trong sổ là
       đang giữ thật, kể cả khi dòng lịch sử tương ứng đã bị ghi
       kết thúc/hủy nhận lệch hoặc chưa kịp ghi. */
    if (date === today) {
      const holdingKeys = new Set(histRows.filter(isHoldingAt).map(r => `${Number(r.shop_id) || 0}:${Number(r.pos_order_id)}:${r.ship_id}`));
      for (const c of Object.values(shipPosClaims())) {
        const shopId = Number(c.shopId) || POS_SHOP_VITOT, orderId = Number(c.orderId);
        const key = `${shopId}:${orderId}:${c.shipId}`;
        if (!orderId || !c.shipId || holdingKeys.has(key)) continue;
        const base = histRows.filter(r => Number(r.shop_id) === shopId && Number(r.pos_order_id) === orderId && String(r.ship_id) === String(c.shipId))
          .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))[0] || {};
        histRows.push({
          ...base, id: base.id || 0, shop_id: shopId, pos_order_id: orderId,
          ship_id: c.shipId, ship_name: c.shipName || base.ship_name || '',
          claimed_at: String(c.at || base.claimed_at || ''), claimed_date: isoToBkkDateKey(c.at) || base.claimed_date || today,
          ship_confirmed_at: '', ship_confirmed_date: '', unclaimed_at: '', unclaimed_date: '', ended_at: '', ended_date: '',
          source: base.source || 'claim-reconcile'
        });
        holdingKeys.add(key);
      }
    }

    let ships = [];
    try { ships = await shipHistShipsList(); }
    catch (e) {
      console.error('[ship-holders] đọc danh sách ship lỗi:', e.message);
      ships = state.staff.filter(s => s.active && s.dept === 'ship').map(s => ({ id: s.id, name: s.name }));
    }
    const groups = new Map();
    const groupOf = (id, name) => {
      const sid = String(id || '');
      if (!groups.has(sid)) groups.set(sid, {
        shipId: sid, shipName: String(name || sid),
        holding: 0, success: 0, received: 0, failed: 0,
        holdingCod: 0, holdingCodMissing: 0, successCod: 0, successCodMissing: 0,
        feeMissing: 0, pendingVandon: 0, posNoteRecorded: 0, posNotePending: 0, holdingOrders: [], successOrders: [], failedOrders: []
      });
      const g = groups.get(sid);
      if (!g.shipName && name) g.shipName = String(name);
      return g;
    };
    for (const s of ships) groupOf(s.id, s.name);
    for (const r of histRows) if (r.ship_id) groupOf(r.ship_id, r.ship_name);

    /* "Nhận đi" giữ định nghĩa .16 — đếm trên toàn bộ dòng của ship. */
    for (const r of histRows) {
      if (!r.ship_id) continue;
      if (isReceivedAt(r)) groupOf(r.ship_id, r.ship_name).received++;
    }

    /* .19 (June chốt 06/12/2026): phân loại LOẠI TRỪ LẪN NHAU theo
       trạng thái POS HIỆN TẠI: failed (POS 5/6/7/15 hoặc đã kết thúc
       với trạng thái đó) > success > holding. Đơn bị hủy NGOÀI app thì
       pos_status trong sổ có thể cũ và không có ended_at — vì vậy phải
       ENRICH trạng thái POS hiện tại cho ứng viên TRƯỚC khi phân loại:
       • date === hôm nay: mọi ứng viên đều đọc POS, có thẻ thì
         pos_status lấy theo POS hiện tại (ghi đè số đã lưu);
       • ngày quá khứ: chỉ enrich dòng còn thiếu pos_status như cũ —
         trạng thái POS của ngày quá khứ không truy hồi được, dùng
         pos_status/ended đã lưu (giới hạn đã biết). */
    const isFailedAt = r => shipHistIsFailed(r) && !r.unclaimed_at
      && (!r.ended_date || r.ended_date <= date);
    const isCandidateAt = r => !!r.ship_id && (
      isHoldingAt(r) || isSuccessAt(r)
      || (!!r.claimed_date && r.claimed_date <= date && isFailedAt(r)));
    const candidateRows = histRows.filter(isCandidateAt);

    /* Bổ sung snapshot từ POS (chỉ các đơn ứng viên). */
    const needsPos = r => !r.customer_name || !r.customer_phone || !r.address || !r.tracking_code
      || shipHistNum(r.cod) === null || shipHistNum(r.shipping_fee) === null || shipHistNum(r.partner_fee) === null
      || r.pos_status === null || r.pos_status === undefined;
    const cardCache = new Map();
    const syncKey = shipPoolReaderKey(); /* v56 chỉ đọc */
    const fetchCardFor = r => {
      const shopId = Number(r.shop_id) || POS_SHOP_VITOT, orderId = Number(r.pos_order_id);
      const ck = `${shopId}:${orderId}`;
      if (!cardCache.has(ck)) {
        cardCache.set(ck, (async () => {
          const candidates = [];
          if (syncKey) candidates.push(syncKey);
          const shipKey = shipPosKeyOf(r.ship_id);
          if (shipKey && !candidates.includes(shipKey)) candidates.push(shipKey);
          for (const key of candidates) {
            try {
              const card = await fetchShipPosOrderById(key, shopId, orderId);
              if (card) return card;
            } catch { /* thử key tiếp theo / giữ snapshot */ }
          }
          return null;
        })());
      }
      return cardCache.get(ck);
    };
    const enrichTargets = [...new Set(date === today ? candidateRows : candidateRows.filter(needsPos))];
    for (let i = 0; i < enrichTargets.length; i += 5) await Promise.all(enrichTargets.slice(i, i + 5).map(async r => {
      const card = await fetchCardFor(r);
      if (!card) return;
      if (!r.customer_name && card.customer) r.customer_name = card.customer;
      if (!r.customer_phone && card.phone) r.customer_phone = card.phone;
      if (!r.address && card.address) r.address = card.address;
      if (!r.tracking_code && card.trackingCode) r.tracking_code = card.trackingCode;
      if (shipHistNum(r.cod) === null && shipHistNum(card.cod) !== null) r.cod = shipHistNum(card.cod);
      if (shipHistNum(r.shipping_fee) === null && shipHistNum(card.shippingFee) !== null) r.shipping_fee = shipHistNum(card.shippingFee);
      if (shipHistNum(r.partner_fee) === null && shipHistNum(card.partnerFee) !== null) r.partner_fee = shipHistNum(card.partnerFee);
      const cardStatus = (card.status === null || card.status === undefined || card.status === '') ? null : Number(card.status);
      if (cardStatus !== null && (date === today || r.pos_status === null || r.pos_status === undefined)) {
        r.pos_status = cardStatus;
        r.pos_status_name = card.statusName || POS_STATUS_LABELS[cardStatus] || r.pos_status_name || '';
      }
    }));

    /* Phân loại SAU enrich — mỗi ứng viên rơi vào đúng một nhóm. */
    const detailRows = [];
    for (const r of candidateRows) {
      const g = groupOf(r.ship_id, r.ship_name);
      if (isFailedAt(r)) { g.failed++; g.failedOrders.push(r); detailRows.push(r); continue; }
      if (isSuccessAt(r)) {
        g.success++; g.successOrders.push(r); detailRows.push(r);
        if (!r.vandon_confirmed_at) g.pendingVandon++;
        continue;
      }
      if (isHoldingAt(r)) { g.holding++; g.holdingOrders.push(r); detailRows.push(r); }
    }

    /* .26: chi tiết đơn ở holders dùng shipHistPub — vị trí thao
       tác ship CHỈ đính kèm cho Admin/Giám đốc, Vận đơn không nhận geo. */
    const pubDetail = r => shipHistPub(r, canSeeShipGeo(user)); /* v153: holders Vận đơn không nhận geo, Admin/Giám đốc mới có */
    for (const g of groups.values()) {
      g.holdingOrders.sort((a, b) => String(a.claimed_at || '').localeCompare(String(b.claimed_at || '')) || Number(a.pos_order_id) - Number(b.pos_order_id));
      g.successOrders.sort((a, b) => String(b.ship_confirmed_at || '').localeCompare(String(a.ship_confirmed_at || '')) || Number(b.pos_order_id) - Number(a.pos_order_id));
      g.failedOrders.sort((a, b) => String(a.claimed_at || '').localeCompare(String(b.claimed_at || '')) || Number(a.pos_order_id) - Number(b.pos_order_id));
      for (const r of g.holdingOrders) {
        const cod = shipHistEffectiveCod(r);
        if (cod === null) g.holdingCodMissing++; else g.holdingCod += cod;
        if (shipHistNum(r.shipping_fee) === null || shipHistNum(r.partner_fee) === null) g.feeMissing++;
      }
      for (const r of g.successOrders) {
        const cod = shipHistEffectiveCod(r);
        if (cod === null) g.successCodMissing++; else g.successCod += cod;
        if (shipHistNum(r.shipping_fee) === null || shipHistNum(r.partner_fee) === null) g.feeMissing++;
      }
      /* .18 bổ sung: số đơn đã/chưa ghi POS (Vận đơn ghi tên ship vào
         ghi chú nội bộ POS) — tính trên đúng tập đơn chi tiết đang
         giao + thành công của nhóm, tách riêng với Vận đơn xác nhận.
         .19: đơn THẤT BẠI không tính vào hai số này. */
      for (const r of [...g.holdingOrders, ...g.successOrders]) {
        if (r.pos_note_recorded_at) g.posNoteRecorded++; else g.posNotePending++;
      }
      g.holdingOrders = g.holdingOrders.map(pubDetail);
      g.successOrders = g.successOrders.map(pubDetail);
      g.failedOrders = g.failedOrders.map(pubDetail);
    }
    const allGroups = [...groups.values()]
      .sort((a, b) => b.holding - a.holding || b.success - a.success || b.received - a.received || a.shipName.localeCompare(b.shipName, 'vi'));
    const groupedShips = shipFilter ? allGroups.filter(g => g.shipId === shipFilter) : allGroups;
    const sumGroups = list => list.reduce((t, g) => {
      for (const k of ['holding', 'success', 'received', 'failed', 'holdingCod', 'holdingCodMissing', 'successCod', 'successCodMissing', 'feeMissing', 'pendingVandon', 'posNoteRecorded', 'posNotePending']) t[k] += g[k] || 0;
      return t;
    }, { holding: 0, success: 0, received: 0, failed: 0, holdingCod: 0, holdingCodMissing: 0, successCod: 0, successCodMissing: 0, feeMissing: 0, pendingVandon: 0, posNoteRecorded: 0, posNotePending: 0 });
    const teamTotal = sumGroups(allGroups);
    const total = sumGroups(groupedShips);
    /* .24: GỠ mảng `rows` tương thích ngược khỏi payload — đã grep
       toàn bộ client: màn Ship đang giữ đơn chỉ dùng groupedShips /
       total / teamTotal / ships / dbReady / note, không nơi nào đọc
       `rows` của endpoint này nữa (mảng này trùng dữ liệu với
       groupedShips nên chỉ làm payload nặng gấp đôi). */
    return send(res, 200, { ok: true, date, today, dbReady, note, ships, groupedShips, total, teamTotal });
}
async function shipPosNoteHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, canAct, isoToBkkDateKey, readBody, send, shipHistById119, shipHistEnsureReady, shipHistPatch, shipHistPub } = deps;
    if (!canAct(user, 'vandon')) return send(res, 403, { error: 'Chỉ Vận đơn (hoặc Admin) mới đánh dấu đã ghi POS được.' });
    const b = await readBody(req);
    const rawIds = Array.isArray(b.ids) ? b.ids : (b.id !== undefined ? [b.id] : []);
    const ids = [...new Set(rawIds.map(Number).filter(n => Number.isInteger(n) && n > 0))];
    if (!ids.length) return send(res, 400, { error: 'Hãy chọn ít nhất một đơn để đánh dấu đã ghi POS.' });
    const recorded = b.recorded !== false;
    try { await shipHistEnsureReady(); }
    catch (e) { console.error('[ship-pos] chuẩn bị sổ lịch sử lỗi:', e.message); return send(res, 500, { error: 'Không mở được sổ lịch sử giao hàng: ' + e.message }); }
    const results = [];
    let marked = 0, unmarked = 0, already = 0, skipped = 0;
    for (const id of ids) {
      const row = shipHistById119(id);
      if (!row) { skipped++; results.push({ id, ok: false, error: 'Không tìm thấy dòng lịch sử này.' }); continue; }
      if (!row.ship_id || (!row.claimed_at && !row.ship_confirmed_at)) { skipped++; results.push({ id, orderId: Number(row.pos_order_id), ok: false, error: 'Đơn chưa có ship nhận — chưa đánh dấu ghi POS được.' }); continue; }
      if (row.unclaimed_at) { skipped++; results.push({ id, orderId: Number(row.pos_order_id), ok: false, error: 'Đơn đã hủy nhận — không đánh dấu ghi POS.' }); continue; }
      if (recorded) {
        if (row.pos_note_recorded_at) {
          already++;
          results.push({ id, orderId: Number(row.pos_order_id), ok: true, already: true, posNoteRecordedAt: row.pos_note_recorded_at, posNoteRecordedByName: row.pos_note_recorded_by_name });
          continue;
        }
        const at = new Date().toISOString();
        const updated = await shipHistPatch(row.id, {
          pos_note_recorded_at: at, pos_note_recorded_date: isoToBkkDateKey(at),
          pos_note_recorded_by_id: user.id, pos_note_recorded_by_name: user.name
        });
        marked++;
        audit(req, user, 'Ship đang giữ đơn — đánh dấu đã ghi POS',
          `Đơn ${row.pos_order_id} (shop ${row.shop_id}) · ship ${row.ship_name || row.ship_id} · ${user.name} đánh dấu đã ghi tên ship vào ghi chú nội bộ POS`);
        results.push({ id, orderId: Number(row.pos_order_id), ok: true, already: false, row: updated ? shipHistPub(updated) : null });
      } else {
        if (!row.pos_note_recorded_at) {
          already++;
          results.push({ id, orderId: Number(row.pos_order_id), ok: true, already: true });
          continue;
        }
        const updated = await shipHistPatch(row.id, {
          pos_note_recorded_at: '', pos_note_recorded_date: '',
          pos_note_recorded_by_id: '', pos_note_recorded_by_name: ''
        });
        unmarked++;
        audit(req, user, 'Ship đang giữ đơn — bỏ đánh dấu đã ghi POS',
          `Đơn ${row.pos_order_id} (shop ${row.shop_id}) · ship ${row.ship_name || row.ship_id} · ${user.name} bỏ đánh dấu đã ghi POS (ghi nhầm)`);
        results.push({ id, orderId: Number(row.pos_order_id), ok: true, already: false, row: updated ? shipHistPub(updated) : null });
      }
    }
    return send(res, 200, { ok: true, recorded, marked, unmarked, already, skipped, results });
}
async function shipOrdersHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, POS_STATUS_LABELS, POS_ST_CANCELED, POS_ST_DELETED, POS_ST_PACKING, POS_ST_SHIPPED, POS_ST_WAITING, TZ, emergencyActive, enrichShipPoolCards, fetchShipPackingOrdersCachedStale, fetchShipPoolOrdersCachedStale, isAdminLikeU, isPosConnError, isoToBkkDateKey, mergeShipCardInfo, posDownActive, posDownClear, posDownMark, posFullPhone, posStatusLabel, recoverPosSyncCfg, recoverShipPosKeys, send, shipClaimCleanupCanceledDeleted, shipClaimDeleteOne, shipClaimDirectCard, shipClaimLegacyStage, shipClaimOwnedBy, shipClaimPubFields, shipClaimRepairProof, shipClaimStage, shipClaimsRefresh, shipHistEffectiveCod, shipHistEnqueue, shipHistNum, shipHistRecordClaim, shipHistSnapSeen, shipInternalNoteHidesCommon, shipLocal119, shipMineAuxCached, shipNoteOwnerRepair, shipOrphanVandonClaimCleanup109, shipOutcomeOrderIds, shipOutcomeRemembered, shipPoolAssemble85, shipPoolCacheEvictOrder, shipPoolClassify79, shipPoolReaderKey, shipPoolReaderPub, shipPoolSnapshotNow116, shipPosCanceledDeleted, shipPosClaimKey, shipPosClaims, shipPosErrMsg, shipPosKeyOf, shipPosKeyOfPerson, shipPosShopOf, shipPosStatusSnapshotOrLastGood109, shipUnclaimRemembered, todayKey, vtDeltaCompute, vtDeltaRemember } = deps;
    /* v95 GỐC HỒ TRỐNG: từ v66 Admin ở nguyên giao diện Admin
       (state.dept='admin', màn don-ship-admin) và Vận đơn ở dept
       'vandon', nhưng endpoint này chặn cả hai 403 còn client chỉ
       nạp khi dept='ship' → hồ trống dù POS có đơn 8/9, trong khi
       app cũ/Ship tự xem vẫn được. Nay Ship xem đơn của mình;
       Admin/Vận đơn ĐỌC hồ chung bằng key đồng bộ (không giữ/thay
       Ship, ghi POS vẫn theo endpoint nghiệp vụ riêng). */
    const viewerShip = user.dept === 'ship';
    const viewerPool = viewerShip || user.dept === 'vandon' || isAdminLikeU(user);
    if (!viewerPool) return send(res, 403, { error: 'Chỉ Ship, Vận đơn hoặc Admin mới xem được hồ đơn Ship.' });
    /* v3.171226.106: trước lượt đọc hồ Ship, bù pos_sync thiếu từ
       nguồn cũ (throttle/flight trong hàm; đủ cấu hình thì trả ngay
       không chạm nguồn cũ) để hồ gộp được key đồng bộ ngay lượt này. */
    const keyOwner = user;
    const ownApiKey = viewerShip ? shipPosKeyOfPerson(keyOwner.id, keyOwner.name) : ''; /* v110 hồ Ship như v104-v106: Vận đơn/Admin đọc qua reader Ship, không chen key Vận đơn */
    let apiKey = ownApiKey || shipPoolReaderKey();
    /* v53: đã có key đọc hồ thì khôi phục cấu hình thiếu chạy nền,
       không chặn lượt hiển thị; chỉ chờ khi chưa có key nào. */
    if (apiKey) {
      recoverPosSyncCfg('trước lượt đọc hồ Ship', false).catch(() => {});
      recoverShipPosKeys('trước lượt đọc hồ Ship', false).catch(() => {});
    } else {
      try { await recoverPosSyncCfg('trước lượt đọc hồ Ship', false); await recoverShipPosKeys('trước lượt đọc hồ Ship', false); }
      catch (e) { console.error('[pos-sync-key] Khôi phục cấu hình đồng bộ POS trước lượt đọc hồ Ship lỗi:', e.message); }
      apiKey = (viewerShip ? shipPosKeyOfPerson(keyOwner.id, keyOwner.name) : (user.dept === 'vandon' ? shipPosKeyOf(keyOwner.id) : '')) || shipPoolReaderKey();
    }
    if (!apiKey) return send(res, 200, { connected: false, complete: false, keySource: 'none', shopId: POS_SHOP_VITOT, viewer: { dept: user.dept, ship: viewerShip, hasPosKey: !!ownApiKey, readOnly: viewerShip && !ownApiKey }, emergency: emergencyActive('ship'), pool: [], packing: [], waiting: [], mine: [], assignable: [], autoReleased: [], exceptions: [], exceptionCount: 0, today: todayKey(), timezone: TZ, owner: { id: keyOwner.id, name: keyOwner.name },
      message: emergencyActive('ship') ? 'Chưa kết nối được tài khoản POS — vui lòng liên hệ Admin.' : '' });
    try {
      const fiveShipNames = ['Lê Tuấn Sơn','Đỗ Văn Chiến','Nguyễn Bá Dần','Nguyễn Gia Bảo','Nguyễn Xuân Hoàng'];
      const shopId = (!viewerShip || fiveShipNames.includes(keyOwner.name)) ? POS_SHOP_VITOT : shipPosShopOf(keyOwner.id); /* v91/v95: hồ chung VITOT FOOD */
      /* Hồ chờ: đơn status 9 trên POS. Đơn rời 9 (Kho bấm Đã gửi hàng,
         đơn bị huỷ…) là tự mất khỏi hồ — giữ nguyên hành vi cũ.
         .24: qua ĐỆM NGẮN 10 giây theo key (poll 15 giây không lật
         lại 10 trang POS mỗi lượt).
         .73: MCP lỗi mà đã có payload tốt gần nhất → dùng payload
         đó + cờ stale (client hiện banner vàng thay modal chết).
         .74: MCP lỗi kết nối mà CHƯA có đệm (app vừa khởi động lại
         trong lúc POS sập) → không còn trả lỗi: hồ chung rỗng (đúng
         sự thật, không bịa đơn) + đơn đang giữ của chính ship dựng
         từ snapshot sổ lịch sử ở vòng dưới + stale:true, staleAt:
         null (client đổi câu banner). Chỉ khi dựng từ DB cũng không
         làm được mới giữ lỗi cũ (ném lại poolErr ở dưới). Lỗi không
         phải lỗi kết nối (403 quyền…) giữ nguyên hành vi cũ. */
      let waiting = [], packingAll = [], shippedAll = [], poolErr = null;
      const poolDiag = { waiting:null, packing:null };
      const staleState = { stale: false, staleAt: null };
      /* v3.53: đọc song song hồ Chờ chuyển hàng (9) + Đang đóng
         hàng (8), mỗi hồ đệm riêng theo trạng thái. Một hồ lỗi kết
         nối không làm sập hồ còn lại/đơn của tôi. */
      /* v3.58: claim biết trước từ sổ app — khởi động đọc snapshot +
         ảnh bằng chứng SONG SONG với danh sách POS, không xếp hàng sau. */
      const freshPool = url.searchParams.get('fresh') === '2' ? 2 : (url.searchParams.get('fresh') === '1' ? 1 : 0); /* v18 fresh=1 gộp 6s, fresh=2 tay bấm đi ngay */
      const snapshotPromise79 = Promise.resolve(shipPoolSnapshotNow116()); /* v116 tra ngay lastGood, snapshot/probe nen */
      const poolPromise = Promise.allSettled([
        fetchShipPoolOrdersCachedStale(apiKey, shopId, POS_ST_WAITING, freshPool),
        fetchShipPackingOrdersCachedStale(apiKey, shopId, freshPool),
        /* v19 June 22/12/2026: đơn ĐÃ GỬI HÀNG (2) có dòng Ship
           trong ghi chú mà claim Neon thiếu phải trả về Đơn của
           tôi để Ship xác nhận 4 nút. Trước đây chỉ quét hồ 8/9
           nên đơn 2 không claim biến mất khỏi cả hồ lẫn mine.
           Quét giới hạn 3 trang mới nhất, đệm như hồ, chỉ dùng
           nhận diện chủ — không hiện vào hồ chung. */
        Promise.race([fetchShipPoolOrdersCachedStale(apiKey, shopId, POS_ST_SHIPPED, freshPool, 3), new Promise(r=>setTimeout(()=>r({cards:[]}),6000))]) /* v24 quét phụ không chặn hồ */
      ]);
      /* v71 khôi phục hiển thị: nạp gương claim từ Neon trước khi phân
         luồng (đệm/vân tay trong refresh), reconcile sửa lệch chạy nền.
         Trước đây restart/mirror rỗng làm hố chờ mất khỏi Đơn của tôi. */
      const claims = await shipClaimsRefresh(false).catch(() => shipPosClaims()); /* v85 claim một nguồn, không reconcile ở endpoint hồ */
      let myClaims = Object.values(claims).filter(c => Number(c.shopId) === shopId && (!viewerShip || shipClaimOwnedBy(c, keyOwner)))
        .sort((a, b) => {
          const sa = Number(a.seq), sb = Number(b.seq);
          const ha = Number.isFinite(sa) && sa > 0, hb = Number.isFinite(sb) && sb > 0;
          if (ha && hb) return sa - sb;
          if (ha) return -1;
          if (hb) return 1;
          return String(a.at).localeCompare(String(b.at));
        });
      /* v23: claim của đơn đã có kết quả là claim ma — xóa đúng
         dòng và loại khỏi Đơn của tôi, bất kể POS còn trạng thái nào. */
      {
        /* v82: tombstone kết quả loại claim ma ngay cả khi Neon Ship sập. */
        myClaims = myClaims.filter(c => !shipOutcomeRemembered(shopId, c.orderId));
        const doneIds = await shipOutcomeOrderIds(shopId, myClaims.map(c => c.orderId));
        if (doneIds.size) {
          for (const c of myClaims.filter(c => doneIds.has(Number(c.orderId))))
            shipClaimDeleteOne(c.shopId, c.orderId).catch(() => {}); /* v24 xóa nền */
          myClaims = myClaims.filter(c => !doneIds.has(Number(c.orderId)));
        }
      }
      const myClaimIds = [...new Set(myClaims.map(c => Number(c.orderId)).filter(n => Number.isInteger(n) && n > 0))];
      /* Admin/Vận đơn xem hồ của MỌI ship: snapshot/ảnh bằng chứng
         phải tra theo ship ĐANG GIỮ từng đơn, không theo tài khoản
         người xem (trước đây ship_id = Admin/Vận đơn nên luôn rỗng,
         thẻ thiếu snapshot/ảnh so với màn Ship). */
      const claimShipIds = [...new Set(myClaims.map(c => String(c.shipId || '')).filter(Boolean))];
      const claimOwnerByOrder = new Map(myClaims.map(c => [Number(c.orderId), String(c.shipId || '')]));
      const snapPromise = shipMineAuxCached('snap:' + shopId + ':' + claimShipIds.slice().sort().join(',') + ':' + myClaimIds.slice().sort((a,b)=>a-b).join(','), async () => {
        const map = new Map(); let failed = false;
        if (myClaimIds.length) {
          try {
            const srows = shipLocal119.history.filter(r => Number(r.shop_id) === shopId
              && claimShipIds.includes(String(r.ship_id)) && myClaimIds.includes(Number(r.pos_order_id))
              && !r.ship_confirmed_at && !r.unclaimed_at && !r.ended_at)
              .sort((a,b)=>Number(b.id)-Number(a.id));
            for (const sr of srows) {
              if (claimOwnerByOrder.get(Number(sr.pos_order_id)) !== String(sr.ship_id || '')) continue;
              if (!map.has(Number(sr.pos_order_id))) map.set(Number(sr.pos_order_id), sr);
            }
          } catch (e) { failed = true; console.error('[ship-pos] đọc snapshot dự phòng (.73) lỗi:', e.message); }
        }
        return { map, failed };
      });
      const evidencePromise = shipMineAuxCached('ev:' + shopId + ':' + claimShipIds.slice().sort().join(',') + ':' + myClaimIds.slice().sort((a,b)=>a-b).join(','), async () => {
        const map = new Map();
        if (myClaimIds.length) {
          try {
            const rows = shipLocal119.billPhotos.filter(r => Number(r.shop_id) === shopId
              && claimShipIds.includes(String(r.ship_id)) && myClaimIds.includes(Number(r.pos_order_id)))
              .sort((a,b)=>(Number(b.captured_ms)||Number(b.created_ms)||0)-(Number(a.captured_ms)||Number(a.created_ms)||0) || Number(b.id)-Number(a.id))
              .slice(0,500);
            for (const r of rows) {
              const oid = Number(r.pos_order_id);
              if (claimOwnerByOrder.get(oid) !== String(r.ship_id || '')) continue;
              if (!map.has(oid)) map.set(oid, []);
              map.get(oid).push({ id: Number(r.id), orderId: oid, fileId: r.file_id, createdMs: Number(r.created_ms) || 0, capturedMs: Number(r.captured_ms) || Number(r.created_ms) || 0, at: r.created_at_text || '' });
            }
          } catch (e) { console.error('[ship-pos] đọc ảnh bằng chứng lỗi:', e.message); }
        }
        return map;
      });
      const [poolSettled, packingSettled, shippedSettled] = await poolPromise;
      if (poolSettled.status === 'fulfilled') {
        waiting = poolSettled.value.cards;
        poolDiag.waiting = poolSettled.value.sourceDiag || null;
        if (poolSettled.value.stale) { staleState.stale = true; staleState.staleAt = poolSettled.value.staleAt || Date.now(); }
      } else {
        if (!isPosConnError(poolSettled.reason)) throw poolSettled.reason;
        poolErr = poolSettled.reason; waiting = [];
        staleState.stale = true; staleState.staleAt = null;
        posDownMark();
      }
      if (packingSettled.status === 'fulfilled') {
        packingAll = packingSettled.value.cards;
        poolDiag.packing = packingSettled.value.sourceDiag || null;
        if (packingSettled.value.stale && !staleState.stale) { staleState.stale = true; staleState.staleAt = packingSettled.value.staleAt || Date.now(); }
      } else if (isPosConnError(packingSettled.reason)) {
        packingAll = []; staleState.stale = true; posDownMark();
      } else throw packingSettled.reason;
      if (shippedSettled && shippedSettled.status === 'fulfilled') shippedAll = shippedSettled.value.cards || [];
      /* v71 canonical POS: cùng mã có thể nằm đệm 8 và 9/2 khi Kho
         vừa chuyển trạng thái. Chọn thẻ updated_at mới nhất (hòa thì
         2 > 9 > 8) rồi mới phân luồng, không hiện trùng/sai trạng thái. */
      {
        const canon = new Map();
        const rank = st => st === POS_ST_SHIPPED ? 3 : st === POS_ST_WAITING ? 2 : st === POS_ST_PACKING ? 1 : 0;
        for (const card of [...packingAll, ...waiting, ...shippedAll]) {
          const id = Number(card.id); if (!id) continue;
          const prev = canon.get(id);
          const at = Date.parse(card.updatedAt || '') || 0;
          const prevAt = prev ? (Date.parse(prev.updatedAt || '') || 0) : -1;
          /* v77: thẻ thiếu updated_at không thắng thẻ POS 2 chỉ vì
             thẻ còn lại cũng thiếu mốc; cùng/không mốc thì 2 > 9 > 8.
             Chỉ khi cả hai có mốc POS thật mới lấy mốc mới nhất. */
          const wins = !prev
            || (at && prevAt && (at > prevAt || (at === prevAt && rank(Number(card.status)) > rank(Number(prev.status)))))
            || ((!at || !prevAt) && rank(Number(card.status)) > rank(Number(prev.status)));
          if (wins) canon.set(id, card);
        }
        packingAll = [...canon.values()].filter(c => Number(c.status) === POS_ST_PACKING);
        waiting = [...canon.values()].filter(c => Number(c.status) === POS_ST_WAITING);
        shippedAll = [...canon.values()].filter(c => Number(c.status) === POS_ST_SHIPPED);
      }
      /* v79 MỘT ĐƯỜNG: snapshot hợp key Ship là danh sách mã/trạng
         thái chuẩn. Thẻ list key đọc hồ chỉ là nội dung; mã snapshot
         thấy mà thẻ thiếu thì đọc bù đúng mã; POS 6/7 mới nhất là
         tombstone loại thẻ + claim/hố chờ ngay trong lượt này. */
      const autoReleased79 = [];
      let snapshot79 = await snapshotPromise79;
      const assembled85 = await shipPoolAssemble85({
        cards: [...packingAll, ...waiting, ...shippedAll],
        snapshot: snapshot79, viewerKey: apiKey,
        allowedStatuses: [POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED],
        claimOrderIds: myClaims.map(c => c.orderId),
        onTerminal: async (orderId, status) => {
          const key = shipPosClaimKey(shopId, orderId);
          const claim = claims[key];
          if (claim && Number(claim.shopId) === shopId) {
            const visible = !viewerShip || shipClaimOwnedBy(claim, keyOwner);
            await shipClaimCleanupCanceledDeleted(claim,
              { id: Number(orderId), status: Number(status) }).catch(() => false);
            delete claims[key];
            myClaims = myClaims.filter(c => Number(c.orderId) !== Number(orderId));
            if (visible && !autoReleased79.some(x => Number(x.claim.orderId) === Number(orderId)))
              autoReleased79.push({ claim, card: { id: Number(orderId), status: Number(status) } });
          }
        }
      });
      const canceledDeletedIds79 = assembled85.canceledDeletedIds;
      const snapshotMissingIds79 = assembled85.snapshotMissingIds;
      const directRecoveredIds79 = assembled85.directRecoveredIds;
      packingAll = [...assembled85.byId.values()].filter(c => Number(c.status) === POS_ST_PACKING);
      waiting = [...assembled85.byId.values()].filter(c => Number(c.status) === POS_ST_WAITING);
      shippedAll = [...assembled85.byId.values()].filter(c => Number(c.status) === POS_ST_SHIPPED);
      /* v109 hoàn claim mồ côi Vận đơn gán (252770): đơn quay hồ
         chung/danh sách gán, rời Đơn của tôi của Ship chưa nhận. */
      const orphanReleased109 = await shipOrphanVandonClaimCleanup109({
        shopId, cards: [...packingAll, ...waiting], claims, viewerKey: apiKey }).catch(() => []);
      if (orphanReleased109.length)
        myClaims = myClaims.filter(c => !orphanReleased109.includes(Number(c.orderId)));
      /* v71: kết quả cũ chỉ ẩn hồ chung khi chưa có claim hiện hành.
         Claim/hố chờ mới không bị lọc khỏi cả 3 luồng. */
      let poolDoneIds = [];
      try {
        const poolDone = await shipOutcomeOrderIds(shopId, [...waiting, ...packingAll, ...shippedAll].map(c => c.id));
        poolDoneIds = [...poolDone];
        if (poolDone.size) {
          /* v83: kết quả cũ ở POS 8/9 không loại thẻ trước classify
             (252645/252641 tìm Vận đơn ra 0): giữ thẻ, classify
             flow=done/hiddenReason=outcome, Vận đơn thấy/tìm kèm
             lý do, hồ chung/assignable loại. Chỉ quét POS 2 lọc. */
          const keepClaimed = c => !poolDone.has(Number(c.id)) || !!claims[shipPosClaimKey(shopId, c.id)];
          shippedAll = shippedAll.filter(keepClaimed);
        }
      } catch (e) { console.error('[ship-pos] lọc đơn đã có kết quả lỗi, vẫn hiện hồ:', e.message); }
      /* v71: note Ship là chủ đơn. Sửa claim thiếu/lệch và đồng bộ
         myClaims trước khi dựng mine; note không nhận diện được vẫn
         ẩn hồ chung, diag để Admin xử lí, không trả nhầm người. */
      const noteOwnerByOrder = await Promise.race([shipNoteOwnerRepair(shopId, [...waiting, ...packingAll, ...shippedAll], claims),
        new Promise(r=>setTimeout(()=>r(new Map()),3000))])
        .catch(e => { console.error('[ship-pos] đối chiếu chủ theo ghi chú lỗi:', e.message); return new Map(); }); /* v24 */
      /* v35: don vua huy giu (tombstone RAM) ma ghi chu POS/dern con
         dong Ship cu: KHONG an khoi ho chung 8/9. Truoc day pool loc
         !noteOwnerByOrder.has nen 252467/252432 bien mat khoi ho
         Ship lan Giam sat Admin du POS da ghi Da huy giu. Chi an khi
         chu ghi chu con hieu luc / ship ngoai / khong nhan dien. */
      const noteHiddenIds = new Set();
      for (const [orderId, info] of noteOwnerByOrder) {
        if (info.owner && shipUnclaimRemembered(shopId, orderId, info.owner.id)) continue;
        noteHiddenIds.add(Number(orderId));
      }
      /* v68 June chốt: chỉ đơn KHÔNG ghi chú nội bộ mới hiện hồ
         chung 8/9; mọi ghi chú không rỗng (kể cả "chú") đều ẩn.
         Đúng chủ/hố chờ vẫn mine vì mine dựng từ claim, không qua
         lọc này. Đã hủy giữ không còn dòng Ship quay hồ chung. */
      const noteNonEmptyIds = [];
      const partnerHiddenIds = [];
      for (const card of [...waiting, ...packingAll]) {
        /* v71: partner trên POS không tự ẩn đơn. June chốt hồ chung
           theo ghi chú nội bộ + claim; partner có thể xuất hiện khi
           Kho/ĐVVC đã tạo khối giao hàng nhưng Ship nhà chưa nhận.
           Chỉ ghi diag partnerPresentIds, không lọc. */
        if (card.partnerPresent && !claims[shipPosClaimKey(shopId, card.id)]
            && !partnerHiddenIds.includes(Number(card.id)))
          partnerHiddenIds.push(Number(card.id));
        if (!shipInternalNoteHidesCommon(card)) continue;
        const oid = Number(card.id);
        if (noteOwnerByOrder.get(oid)?.owner
            && shipUnclaimRemembered(shopId, oid, noteOwnerByOrder.get(oid).owner.id)) continue;
        noteHiddenIds.add(oid);
        if (!noteNonEmptyIds.includes(oid)) noteNonEmptyIds.push(oid);
      }
      for (const [orderId, info] of noteOwnerByOrder) {
        if (!info.owner) continue;
        if (shipUnclaimRemembered(shopId, orderId, info.owner.id)) continue; /* v18 không hồi sinh sau hủy giữ */
        const key = shipPosClaimKey(shopId, orderId);
        const rec = claims[key] || { shipId: info.owner.id, shipName: info.owner.name,
          at: new Date().toISOString(), shopId, orderId, holdFromStatus: null,
          pickedAt: '', claimMethod: 'reserve', proofPhotoId: null, proofFileId: '', proofAt: '' };
        claims[key] = rec;
        const idx = myClaims.findIndex(c => Number(c.orderId) === orderId);
        const visibleMine = !viewerShip || shipClaimOwnedBy(rec, keyOwner);
        if (visibleMine && idx < 0) myClaims.push(rec);
        else if (visibleMine && idx >= 0) myClaims[idx] = rec;
        else if (!visibleMine && idx >= 0) myClaims.splice(idx, 1);
      }
      /* .76: đọc hồ tươi thành công sau khi POS sập → đóng cửa sổ
         sập + kích hoạt ghi bù hàng chờ ngay, không chờ tick phút. */
      if (!staleState.stale && posDownActive()) posDownClear(); /* v18 không kích hoạt ghi bù */
      /* Thứ tự mine theo seq đã sắp ở trên (v3.58). */
      /* v80 June đính chính: Ship chỉ NHẬN MỚI ở Đang đóng hàng (8)
         và Chờ chuyển hàng (9), sau đó xác nhận kết quả. Đơn đã giữ
         CHỈ tự nhả và biến mất khỏi Đơn của tôi khi POS sang ĐÃ THU
         TIỀN (16). Mọi trạng thái khác (kể cả Đã gửi hàng 2, Đã nhận
         3, Hủy 6, Hoàn 5/15) KHÔNG tự nhả. Lỗi kết nối/stale cũng
         giữ nguyên claim + thẻ snapshot, không kết luận oan. */
      let claimsDirty = false;
      const cleanedClaims = []; /* claim chạm trạng thái cuối/không còn POS → ghi ended */
      const autoReleased = []; /* v80: chỉ claim sang Đã thu tiền (16) → tự nhả, báo ngắn cho Ship */
      /* .73: snapshot dòng đang mở trong DB cho các claim của ship —
         dự phòng dựng thẻ khi MCP lỗi kết nối (không đọc được thẻ
         POS trực tiếp): dùng số đã chụp trong sổ + cờ stale, TUYỆT
         ĐỐI không tự dọn claim vì lỗi kết nối. Lỗi đọc DB chỉ log. */
      const snapRes = await Promise.race([snapPromise, new Promise(r=>setTimeout(()=>r({map:new Map(),failed:false}),2000))]); /* v24 snapshot phụ chậm không chặn hồ */
      const snapByOrder = snapRes.map;
      let snapDbFailed = snapRes.failed;
      /* .74: POS sập + chưa đệm mà dựng thẻ từ DB cũng không làm
         được (ship đang giữ đơn) → giữ lỗi cũ như trước .74. */
      if (poolErr && snapDbFailed && myClaims.length) throw poolErr;
      const snapshotCardOf = c => {
        const sr0 = snapByOrder.get(Number(c.orderId));
        const qFlag = sr0 && String(sr0.pos_queue_status || '') === 'pending' ? 'pending' : '';
        const poolCard = [...packingAll, ...waiting, ...shippedAll].find(o => Number(o.id) === Number(c.orderId)); /* v70 đơn Đang đóng hàng không rơi snapshot sai trạng thái */
        if (poolCard) return { ...poolCard, staleSnapshot: true, posQueue: qFlag, infoMissing: false, infoStaleAt: staleState.staleAt ? new Date(staleState.staleAt).toISOString() : null };
        const sr = sr0;
        if (sr) return {
          id: Number(sr.pos_order_id), code: String(sr.pos_order_id), createdAt: '',
          customer: String(sr.customer_name || ''), phone: posFullPhone(sr.customer_phone),
          address: String(sr.address || ''),
          cod: shipHistEffectiveCod(sr),
          shippingFee: shipHistNum(sr.shipping_fee), partnerFee: shipHistNum(sr.partner_fee),
          prepaid: null, partnerName: '', trackingCode: String(sr.tracking_code || ''),
          printNote: '', items: [], itemsLength: 0,
          status: sr.pos_status === null || sr.pos_status === undefined ? POS_ST_WAITING : Number(sr.pos_status),
          statusName: String(sr.pos_status_name || ''), staleSnapshot: true,
          posQueue: qFlag, infoMissing: !(String(sr.customer_name || '') || String(sr.address || '') || shipHistNum(sr.cod) !== null),
          infoStaleAt: sr.updated_at ? new Date(sr.updated_at).toISOString() : null
        };
        return {
          id: Number(c.orderId), code: String(c.orderId), createdAt: '',
          customer: '', phone: '', address: '', saleCreatorName: '', saleName: '', cod: null,
          shippingFee: null, partnerFee: null, prepaid: null, partnerName: '',
          trackingCode: '', printNote: '', items: [], itemsLength: 0,
          status: POS_ST_WAITING, statusName: '', staleSnapshot: true,
          posQueue: qFlag, infoMissing: true, infoStaleAt: null
        };
      };
      /* .24: đọc thẻ từng claim theo LÔ 5 (như holders) thay vì mở
         song song không giới hạn — kết quả giữ ĐÚNG thứ tự claim đã
         sắp (map theo chỉ số trong từng lô), hành vi không đổi. */
      const mineCards = [];
      /* v25: Đơn của tôi dựng từ thẻ quét POS 8/9/2 + snapshot
         claim trong app. Claim không còn thấy ở 8/9/2 thì giữ
         thẻ snapshot (không nút kết quả) để Ship liên hệ Kho,
         tuyệt đối không đọc lẻ trạng thái khác. Đơn ghi chú tên
         Ship ở trạng thái 2 đã được shipNoteOwnerRepair đưa vào
         myClaims từ shippedAll; không claim + rời 8/9 thì không hiện. */
      const poolCardById = new Map();
      for (const o of [...packingAll, ...waiting, ...shippedAll]) if (!poolCardById.has(Number(o.id))) poolCardById.set(Number(o.id), o);
      /* v77: claim thiếu thẻ quét 8/9/2 đọc trực tiếp đúng mã POS
         trước mọi snapshot. Đây là điểm 252587: POS 2, partner rỗng
         nên list key Ship/key đọc hồ hụt, app lấy holdFromStatus=8
         làm hiện tại. Đọc trực tiếp bằng key Ship đang giữ thắng;
         snapshot trạng thái dùng chung chỉ dự phòng khi đọc trực
         tiếp không thấy. Không tăng polling nền. */
      const mineStatusById = new Map();
      const mineStatusSourceById = new Map();
      const missingClaims77 = myClaims.filter(c => {
        const pooled = poolCardById.get(Number(c.orderId));
        /* v80 thẻ POS 2 trong đệm list có thể cũ hơn hủy POS;
           claim Đã gửi hàng luôn đọc trực tiếp đúng mã (đệm 15s)
           để 6/7 thắng, không kẹt Đơn của tôi. */
        return !pooled || Number(pooled.status) === POS_ST_SHIPPED;
      });
      for (let i = 0; i < missingClaims77.length; i += 5) {
        await Promise.all(missingClaims77.slice(i, i + 5).map(async c => {
          const direct = await shipClaimDirectCard(c, apiKey).catch(() => null);
          if (!direct) return;
          const pooled80 = poolCardById.get(Number(c.orderId));
          poolCardById.set(Number(c.orderId), pooled80
            ? { ...pooled80, ...direct,
                customer: direct.customer || pooled80.customer || '',
                phone: direct.phone || pooled80.phone || '',
                address: direct.address || pooled80.address || '',
                items: (direct.items && direct.items.length) ? direct.items : (pooled80.items || []) }
            : direct);
          mineStatusById.set(Number(c.orderId), Number(direct.status));
          mineStatusSourceById.set(Number(c.orderId), 'direct-pos');
        }));
      }
      /* v79 claim thiếu thẻ đọc trực tiếp thấy POS 6/7: dọn claim/
         hố chờ, loại khỏi mine, không dựng thẻ Chụp ảnh. */
      for (const c of [...myClaims]) {
        const direct = poolCardById.get(Number(c.orderId));
        if (!direct || !shipPosCanceledDeleted(direct.status)) continue;
        canceledDeletedIds79.add(Number(c.orderId));
        poolCardById.delete(Number(c.orderId));
        shipPoolCacheEvictOrder(c.orderId);
        await shipClaimCleanupCanceledDeleted(c, direct).catch(() => false);
        delete claims[shipPosClaimKey(shopId, c.orderId)];
        myClaims = myClaims.filter(x => Number(x.orderId) !== Number(c.orderId));
        if (!autoReleased79.some(x => Number(x.claim.orderId) === Number(c.orderId)))
          autoReleased79.push({ claim: c, card: direct });
      }
      if (myClaims.some(c => !poolCardById.has(Number(c.orderId)))) {
        try {
          const snap69 = await shipPosStatusSnapshotOrLastGood109(2500); /* v109 giữ lastGood */
          for (const r of (snap69 && snap69.orders) || [])
            if ([POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED, POS_ST_CANCELED, POS_ST_DELETED].includes(Number(r.status))
                && !mineStatusById.has(Number(r.id))) {
              mineStatusById.set(Number(r.id), Number(r.status));
              mineStatusSourceById.set(Number(r.id), 'status-snapshot');
            }
        } catch (e) { console.error('[ship-pos] bù trạng thái đơn đang giữ lỗi, giữ snapshot:', e.message); }
      }
      for (const c of [...myClaims]) {
        const st79 = mineStatusById.get(Number(c.orderId));
        if (!shipPosCanceledDeleted(st79)) continue;
        canceledDeletedIds79.add(Number(c.orderId));
        shipPoolCacheEvictOrder(c.orderId);
        await shipClaimCleanupCanceledDeleted(c,
          { id: Number(c.orderId), status: Number(st79) }).catch(() => false);
        delete claims[shipPosClaimKey(shopId, c.orderId)];
        myClaims = myClaims.filter(x => Number(x.orderId) !== Number(c.orderId));
        if (!autoReleased79.some(x => Number(x.claim.orderId) === Number(c.orderId)))
          autoReleased79.push({ claim: c, card: { id: Number(c.orderId), status: Number(st79) } });
      }
      for (const c of myClaims) {
        const pooled = poolCardById.get(Number(c.orderId));
        const srQ0 = snapByOrder.get(Number(c.orderId));
        const posQueue = srQ0 && String(srQ0.pos_queue_status || '') === 'pending' ? 'pending' : '';
        if (pooled && !staleState.stale) {
          mineCards.push({ ...pooled, claimedAt: c.at, claimedBy: { id: c.shipId, name: c.shipName }, posQueue });
        } else {
          const snap = snapshotCardOf(c);
          const knownStatus69 = mineStatusById.get(Number(c.orderId));
          if ([POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED].includes(knownStatus69)) {
            mineCards.push({ ...snap, status: knownStatus69,
              statusName: POS_STATUS_LABELS[knownStatus69],
              claimedAt: c.at, claimedBy: { id: c.shipId, name: c.shipName }, posQueue });
          } else if (mineStatusById.has(Number(c.orderId))) {
            /* Đọc trực tiếp thấy trạng thái ngoài 8/9/2: hiện đúng
               trạng thái POS đó, không suy về lúc giữ và không mở
               kết quả. Claim vẫn giữ để Ship/Vận đơn xử lí. */
            const directStatus77 = Number(mineStatusById.get(Number(c.orderId)));
            mineCards.push({ ...snap, status: directStatus77,
              statusName: POS_STATUS_LABELS[directStatus77] || 'Chưa rõ trạng thái',
              resultReady: false, claimedAt: c.at,
              claimedBy: { id: c.shipId, name: c.shipName }, posQueue });
          } else {
            /* Snapshot cũ có thể ghi 8/9; đơn đã rời hồ quét 8/9/2
               và snapshot trạng thái cũng không biết thì không
               khẳng định trạng thái POS, không mở nút. */
            mineCards.push({ ...snap, status: null, statusName: 'Chưa rõ trạng thái',
              resultReady: false, claimedAt: c.at, claimedBy: { id: c.shipId, name: c.shipName }, posQueue });
          }
        }
      }
      const mine = mineCards.filter(Boolean);
      const evidenceByOrder = await Promise.race([evidencePromise, new Promise(r=>setTimeout(()=>r(new Map()),1500))]); /* v24 ảnh bằng chứng phụ, chậm thì hồ vẫn hiện */
      await Promise.all(mine.map(async card => {
       try {
        const c = claims[shipPosClaimKey(shopId, card.id)];
        if (c) {
          await shipClaimLegacyStage(c, snapByOrder.get(Number(card.id)) || null, true).catch(() => {});
          await shipClaimRepairProof(c, snapByOrder.get(Number(card.id)) || null).catch(() => {}); /* v190 chụp muộn */
          /* v69: sổ còn vandon-wait + chưa proofAt thì claim vẫn là
             hố chờ, dù ghi chú POS/note-repair đã dựng reserve.
             Chưa chụp tuyệt đối không mở 4 nút, kể cả POS 2. */
          const histClaim69 = snapByOrder.get(Number(card.id));
          if (histClaim69 && String(histClaim69.claim_method || '') === 'vandon-wait'
              && !String(c.proofAt || histClaim69.proof_at || '')
              && c.proofPhotoId == null && histClaim69.proof_photo_id == null
              && !String(c.proofFileId || histClaim69.proof_file_id || ''))
            c.claimMethod = 'vandon-wait';
          card.holdFromStatus = c.holdFromStatus == null ? null : Number(c.holdFromStatus);
          card.pickedAt = String(c.pickedAt || '');
          card.holdStage = shipClaimStage(c);
          Object.assign(card, shipClaimPubFields(c, card.status));
        }
        /* v3.59: quét trực tiếp không hiện yêu cầu/ảnh bằng chứng;
           chỉ đường giữ bằng nút mới mang evidencePhotos lên thẻ. */
        card.evidencePhotos = (card.claimMethod === 'reserve' || card.claimMethod === 'vandon-wait') ? (evidenceByOrder.get(Number(card.id)) || []) : [];
        /* v3.58: cờ COD dùng lại snapshot đã đọc song song ở trên,
           bỏ lượt query DB trùng thứ hai của bản cũ. */
        const hr = snapByOrder.get(Number(card.id));
        /* v153: vị trí nhận/xác nhận + khoảng cách chỉ Admin/Giám
           đốc thấy — hồ Đơn của tôi của Ship KHÔNG đính tọa độ/km,
           chỉ giữ mốc giờ thao tác như cũ. */
        if (hr) {
          if (!card.claimedAt && hr.claimed_at) card.claimedAt = String(hr.claimed_at);
          card.confirmedAt = String(hr.ship_confirmed_at || hr.ended_at || '');
        }
        if (hr) {
          if (String(hr.pos_queue_status || '') === 'pending') card.posQueue = 'pending';
          card.codRefreshedAt = String(hr.cod_refreshed_at || '');
          if (Number(hr.cod_paid_flag || 0) === 1) { card.codPaid = true; card.cod = shipHistEffectiveCod(hr); }
        }
       } catch (e) { console.error('[ship-pos] bổ sung thẻ đơn đang giữ lỗi, vẫn hiện hồ:', e.message); }
      }));
      /* .15: bổ sung snapshot khách/COD/phí cho dòng lịch sử đang giữ
         (claim cũ backfill thiếu số) — patch rỗng thì không ghi.
         .72: vòng này cũng là đường DUY TRÌ snapshot pos_status của
         dòng đang mở theo thẻ POS mới nhất trên trục 9 ↔ 2 (dấu
         "Đã xuất kho") — shipHistRecordClaim chỉ patch trường khác
         số đã lưu nên không ghi thừa. */
      for (const o of mine) {
        /* .73/v95: thẻ snapshot lúc POS sập không ghi ngược vào sổ;
           Admin/Vận đơn chỉ đọc hồ, không ghi snapshot claim. */
        if (o.staleSnapshot || !viewerShip) continue;
        /* v39: chỉ ghi bổ sung khi thẻ đổi (trạng thái/COD/khách/
           địa chỉ/phí) hoặc quá 10 phút — trước đây mỗi lượt poll
           mỗi đơn mine 1 SELECT history (+UPDATE nếu lệch). */
        const sig39 = [o.status, o.cod, o.customer, o.phone, o.address,
          o.shippingFee, o.partnerFee, o.trackingCode, o.holdFromStatus,
          o.pickedAt, o.claimMethod, o.proofPhotoId, o.proofAt].join('|');
        const key39 = shopId + ':' + Number(o.id) + ':' + keyOwner.id;
        const prev39 = shipHistSnapSeen.get(key39);
        if (prev39 && prev39.sig === sig39 && Date.now() - prev39.at < 600000) continue;
        shipHistSnapSeen.set(key39, { sig: sig39, at: Date.now() });
        if (shipHistSnapSeen.size > 2000) shipHistSnapSeen.delete(shipHistSnapSeen.keys().next().value);
        shipHistEnqueue('bổ sung snapshot claim (tải đơn)', () => shipHistRecordClaim({ shopId, orderId: Number(o.id), shipId: keyOwner.id, shipName: keyOwner.name, at: o.claimedAt, card: o, holdFromStatus: o.holdFromStatus, pickedAt: o.pickedAt, claimMethod: o.claimMethod, proofPhotoId: o.proofPhotoId, proofFileId: o.proofFileId, proofAt: o.proofAt }));
      }
      /* Hồ: đơn 9 CHƯA ai giữ + không trùng đơn của chính ship này
         (đơn của mình đã nằm ở mine). Đơn ship khác giữ → ẩn hẳn. */
      const myIds = new Set(mine.map(o => Number(o.id)));
      let pool = waiting.filter(o => {
        if (myIds.has(Number(o.id))) return false;
        const c = claims[shipPosClaimKey(shopId, o.id)];
        return !c && !noteHiddenIds.has(Number(o.id));
      });
      /* Tab ĐANG ĐÓNG HÀNG/CHỜ CHUYỂN HÀNG: mã đơn POS, khách,
         SĐT đầy đủ bấm gọi, địa chỉ, ghi chú in, COD, sản phẩm —
         không mã sàn (June 17/12: thông tin thẻ đủ mọi trạng thái). Đơn đã có ship giữ
         (kể cả chính mình) ẩn khỏi hồ. */
      for (const o of mine) {
        const sr0 = snapByOrder.get(Number(o.id));
        if (sr0) mergeShipCardInfo(o, { phone: posFullPhone(sr0.customer_phone), customer: String(sr0.customer_name || ''), address: String(sr0.address || ''), saleCreatorName: String(sr0.sale_creator_name || '') });
      }
      /* v85 June 27/12: Đơn của tôi thiếu SĐT phải bù trước hồ chờ
         và chờ đủ lâu cho chi tiết POS trả số (trước đây race 1 giây
         chung cả hồ nên thẻ mine trả về vẫn Chưa có SĐT). Chỉ chờ
         thêm khi mine thật sự thiếu số; có cache thì về ngay. */
      if (mine.some(o => o && !o.phone))
        await Promise.race([enrichShipPoolCards(mine, apiKey, shopId, { parallelKeys85: true }).catch(e => console.error('[ship-pos] bù SĐT Đơn của tôi lỗi, vẫn hiện hồ:', e.message)), new Promise(r => setTimeout(r, 4000))]);
      await Promise.race([enrichShipPoolCards([...mine, ...packingAll, ...waiting], apiKey, shopId).catch(e => console.error('[ship-pos] bù thông tin thẻ lỗi, vẫn hiện hồ:', e.message)), new Promise(r => setTimeout(r, 1000))]); /* v56 enrich phụ không chặn hồ quá 1 giây */
      /* v70 chốt claim ở thời điểm gửi payload: claim/unclaim có thể
         xảy ra trong lúc đọc POS/enrich. Hồ 8/9 chỉ còn đơn chưa ai
         nhận; đơn vừa hủy giữ quay lại hồ, đơn vừa nhận bị loại ngay
         trong chính payload này, không chờ SSE/poll lượt sau. */
      const latestClaims = shipPosClaims();
      /* v19: claim vừa sửa từ ghi chú Ship trong chính lượt này là
         nguồn chủ hiển thị; gương claim đọc lại có thể chưa kịp
         bền (Neon chập/ghi nền) làm mineFinal lọc mất đơn khỏi
         Đơn của tôi dù ghi chú POS đã có tên Ship. Gộp claim đã
         đối chiếu theo ghi chú vào latestClaims; lượt sau ghi chú
         vẫn dựng lại bền qua tải lại/đăng nhập lại. */
      for (const [orderId, info] of noteOwnerByOrder) {
        if (!info.owner) continue;
        if (shipUnclaimRemembered(shopId, orderId, info.owner.id)) continue; /* v35 */
        const k = shipPosClaimKey(shopId, orderId);
        if (claims[k] && shipClaimOwnedBy(claims[k], info.owner)) latestClaims[k] = claims[k];
      }
      /* v71: Đơn của tôi tin claim chụp ở đầu lượt. Gương claim đổi
         trong lúc enrich/reconcile nền không được làm đơn biến mất;
         chỉ tombstone hủy giữ/kết quả đúng chủ mới loại. Ghi chú cũ
         khác chủ cũng không cướp claim/hố chờ hiện hành. */
      const mineFinal = mine.filter(o => {
        if (shipPosCanceledDeleted(o.status)) return false; /* v79 */
        const c = claims[shipPosClaimKey(shopId, o.id)];
        if (!c) return false;
        if (shipOutcomeRemembered(shopId, o.id)) return false;
        if (shipUnclaimRemembered(shopId, o.id, c.shipId)) return false;
        return true;
      });
      const mineFinalIds = new Set(mineFinal.map(o => Number(o.id)));
      const commonClaims = { ...claims, ...latestClaims };
      /* v79 phân loại MỘT LẦN: common cho hồ chung Ship, assignable
         cho Vận đơn gán, dispatch-blocked kèm lý do. Client không
         lọc ghi chú/claim/đối tác lại. */
      const outcomeSet79 = new Set(poolDoneIds.map(Number));
      const classifyById79 = new Map();
      for (const o of [...packingAll, ...waiting]) {
        const info = noteOwnerByOrder.get(Number(o.id)) || null;
        const noteInfo = info && info.owner
          && shipUnclaimRemembered(shopId, o.id, info.owner.id) ? null : info;
        classifyById79.set(Number(o.id), shipPoolClassify79(o, {
          claim: commonClaims[shipPosClaimKey(shopId, o.id)] || null,
          outcome: outcomeSet79.has(Number(o.id)), noteInfo }));
      }
      const compact79 = (o, cls) => ({ id: o.id, code: o.code,
        customer: o.customer || '', phone: o.phone || '',
        phoneStatus: o.phoneStatus || (o.phone ? 'full' : 'missing'),
        address: o.address || '',
        saleCreatorName: o.saleCreatorName || o.saleName || '',
        saleName: o.saleName || o.saleCreatorName || '',
        printNote: o.printNote || '', cod: o.cod === undefined ? null : o.cod,
        items: o.items || [], itemsLength: o.itemsLength || (o.items || []).length,
        status: Number(o.status), statusName: POS_STATUS_LABELS[Number(o.status)] || o.statusName || '',
        createdAt: o.createdAt || '',
        ...(cls ? { assignable: !!cls.assignable, dispatchOnly: !!cls.dispatchOnly,
          hiddenReason: cls.hiddenReason || '', flow: cls.flow,
          internalNote: String(o.internalNote || ''),
          partnerName: String(o.partnerName || '') } : {}) });
      pool = waiting.filter(o => !mineFinalIds.has(Number(o.id))
        && classifyById79.get(Number(o.id))?.common);
      poolDiag.hidden = {
        waitingClaimed: waiting.filter(o => !!commonClaims[shipPosClaimKey(shopId, o.id)]).length,
        packingClaimed: packingAll.filter(o => !!commonClaims[shipPosClaimKey(shopId, o.id)]).length,
        claimedIds: [...waiting, ...packingAll].filter(o => !!commonClaims[shipPosClaimKey(shopId, o.id)]).map(o => Number(o.id)).slice(0, 50),
        outcomeIds: poolDoneIds.slice(0, 50),
        noteOwnedIds: [...noteOwnerByOrder.keys()].slice(0, 50),
        noteUnknownIds: [...noteOwnerByOrder].filter(([, v]) => !v.owner && !v.external).map(([id]) => id).slice(0, 50),
        noteExternalIds: [...noteOwnerByOrder].filter(([, v]) => v.external).map(([id]) => id).slice(0, 50),
        noteNonEmptyIds: noteNonEmptyIds.slice(0, 50),
        partnerHiddenIds: [], partnerPresentIds: partnerHiddenIds.slice(0, 50),
        rawWaitingIds: waiting.map(o => Number(o.id)).filter(Boolean).slice(0, 50),
        rawPackingIds: packingAll.map(o => Number(o.id)).filter(Boolean).slice(0, 50),
        emptyNoteIds: [...waiting, ...packingAll]
          .filter(o => o.internalNoteKnown !== false && !String(o.internalNote || '').trim())
          .map(o => Number(o.id)).filter(Boolean).slice(0, 50),
        noteHiddenIds: [...noteHiddenIds].slice(0, 50),
        canceledDeletedIds: [...canceledDeletedIds79].slice(0, 50),
        snapshotMissingIds: snapshotMissingIds79.slice(0, 50),
        directRecoveredIds: directRecoveredIds79.slice(0, 50),
        orphanReleasedIds: orphanReleased109.slice(0, 50),
        shippedScanned: shippedAll.length
      };
      /* v81 thẻ hồ chung cũng mang classify như assignable: client
         không phải mặc định assignable=true/dispatchOnly=false rồi
         lệch counts/search khi delta chỉ còn một danh sách. */
      const packing = packingAll
        .filter(o => classifyById79.get(Number(o.id))?.common)
        .map(o => compact79(o, classifyById79.get(Number(o.id))));
      const waitingCompact = pool.map(o =>
        compact79(o, classifyById79.get(Number(o.id))));
      /* Vận đơn/Admin thấy đủ 8/9 chưa claim: gán được + bị chặn
         kèm lý do. Ship thường không nhận danh sách dispatch-only. */
      const assignableCards = viewerShip ? [] : [...packingAll, ...waiting]
        .filter(o => { const c = classifyById79.get(Number(o.id));
          return c && (c.assignable || c.flow === 'dispatch-blocked' || c.flow === 'done'); })
        .sort((a, b) => Number(b.id) - Number(a.id))
        .map(o => compact79(o, classifyById79.get(Number(o.id))));
      /* pool như waiting: đủ thông tin giao hàng, không mã sàn. */
      for (const o of mine) { delete o.trackingCode; delete o.sourceName; delete o.marketplace; delete o.customerId; delete o.internalNote; delete o.updatedAt; }
      /* v192 (June báo 19/12/2026): Đơn của tôi HÔM NAY chỉ gồm đơn
         ship giữ/đang giao trong hôm nay Asia/Bangkok. Đơn giữ từ
         hôm trước trở về trước mà chưa xác nhận kết quả KHÔNG lẫn
         vào mine/count hôm nay; chuyển nguyên thẻ sang exceptions
         (tab Ngoại lệ qua ngày) để Ship/Vận đơn vẫn xử lí được.
         Mốc phân loại là ngày GIỮ đơn (claimedAt/claimed_date),
         không phải ngày tạo đơn: đơn tạo hôm qua nhưng hôm nay mới
         giữ/đang giao vẫn ở Đơn của tôi hôm nay. Đối soát COD 5
         ngày là màn riêng, không dùng danh sách này. */
      const shipToday = todayKey();
      for (const o of mineFinal) {
        const sr0 = snapByOrder.get(Number(o.id));
        o.claimedDate = String((sr0 && sr0.claimed_date) || isoToBkkDateKey(o.claimedAt || '') || '');
        /* v71: hố chờ/chưa chụp qua ngày vẫn ở Đơn của tôi để Ship xử
           lí, không bị đẩy sang Ngoại lệ làm tưởng mất đơn. */
        o.overnightException = !!(o.claimedDate && o.claimedDate < shipToday
          && o.claimMethod !== 'vandon-wait'
          && (o.proofAt || o.proofPhotoId || o.pickedAt));
        o.exceptionWarning = o.overnightException
          ? 'Giữ qua ngày chưa xác nhận kết quả — không tính vào Đơn của tôi hôm nay/COD hôm nay, cần xử lí ở Ngoại lệ qua ngày.'
          : '';
      }
      const mineToday = mineFinal.filter(o => !o.overnightException);
      const exceptionCards = mineFinal.filter(o => o.overnightException);
      poolDiag.flows = {
        rawByStatus: {
          packing: packingAll.map(o => Number(o.id)).slice(0, 50),
          waiting: waiting.map(o => Number(o.id)).slice(0, 50),
          shipped: shippedAll.map(o => Number(o.id)).slice(0, 50)
        },
        commonPackingIds: packing.map(o => Number(o.id)).slice(0, 50),
        commonWaitingIds: waitingCompact.map(o => Number(o.id)).slice(0, 50),
        vandonWaitIds: mineToday.filter(o => o.claimMethod === 'vandon-wait').map(o => Number(o.id)).slice(0, 50),
        mineIds: mineToday.map(o => Number(o.id)).slice(0, 50),
        mineStatusById: Object.fromEntries(mineToday.map(o => [Number(o.id), o.status == null ? null : Number(o.status)])),
        mineStatusSourceById: Object.fromEntries(mineStatusSourceById),
        exceptionIds: exceptionCards.map(o => Number(o.id)).slice(0, 50),
        noteHiddenIds: [...noteHiddenIds].slice(0, 50),
        claimedIds: Object.values(commonClaims).filter(c => Number(c.shopId) === shopId).map(c => Number(c.orderId)).slice(0, 50),
        outcomeIds: poolDoneIds.slice(0, 50),
        partnerPresentIds: partnerHiddenIds.slice(0, 50),
        rawCounts: { packing: packingAll.length, waiting: waiting.length,
          shipped: shippedAll.length },
        assignableIds: assignableCards.filter(o => o.assignable).map(o => Number(o.id)).slice(0, 50),
        dispatchOnlyIds: assignableCards.filter(o => o.dispatchOnly).map(o => Number(o.id)).slice(0, 50),
        blocked: assignableCards.filter(o => !o.assignable)
          .map(o => ({ id: Number(o.id), reason: o.hiddenReason })).slice(0, 50),
        canceledDeletedIds: [...canceledDeletedIds79].slice(0, 50),
        snapshotMissingIds: snapshotMissingIds79.slice(0, 50),
        directRecoveredIds: directRecoveredIds79.slice(0, 50),
        keyDiag: (snapshot79 && snapshot79.keyDiag) || [],
        coverage: (snapshot79 && snapshot79.coverage) || null,
        background: (snapshot79 && snapshot79.background) || null,
        probe: (snapshot79 && snapshot79.probe) || null,
        keySource: 'ship-keys-union',
        reader: shipPoolReaderPub()
      };
      /* v150: không gửi trùng waiting ở cả pool + waiting. */
      const complete = !staleState.stale && !!snapshot79
        && poolSettled.status === 'fulfilled'
        && packingSettled.status === 'fulfilled';
      /* v22 delta hồ Ship: snapshot hash theo viewer+shop, trả
         poolRev mọi lượt. Client đã có bản đầy đủ gửi
         since=<poolRev> → chỉ delta upsert/remove từng danh sách
         + counts/autoReleased/stale đầy đủ, không gửi mảng đầy
         đủ. Rev lệch/không snapshot/lần đầu/fresh=2 tay bấm →
         đầy đủ như cũ. */
      const poolLists = { packing, waiting: waitingCompact, mine: mineToday, exceptions: exceptionCards, assignable: assignableCards };
      const poolViewerKey = String(keyOwner.id || keyOwner.name || '') + '|' + shopId;
      const poolRev = vtDeltaRemember('ship', poolViewerKey, poolLists, c => c.id);
      const sinceRev = String(url.searchParams.get('since') || '');
      const poolDelta = (freshPool !== 2 && sinceRev)
        ? vtDeltaCompute('ship', poolViewerKey, sinceRev, poolLists, c => c.id) : null;
      const poolBase = { connected: true, complete, keySource: 'ship-keys-union', reader: shipPoolReaderPub(), poolDiag, shopId, viewer: { dept: user.dept, ship: viewerShip, hasPosKey: !!ownApiKey, readOnly: viewerShip && !ownApiKey },
        counts: { packing: packing.length, waiting: waitingCompact.length,
          mine: mineToday.length, exceptions: exceptionCards.length,
          assignable: assignableCards.length,
          assignableReady: assignableCards.filter(o => o.assignable).length,
          common: packing.length + waitingCompact.length,
          commonWaiting: waitingCompact.length,
          blocked: assignableCards.filter(o => !o.assignable).length,
          rawPacking: packingAll.length, rawWaiting: waiting.length,
          canceledDeleted: canceledDeletedIds79.size },
        fetchedAt: new Date().toISOString(), poolRev,
        autoReleased: [...autoReleased, ...autoReleased79].map(ar => ({ orderId: Number(ar.claim.orderId), code: String(ar.claim.orderId), status: ar.card ? Number(ar.card.status) : null, statusName: ar.card ? posStatusLabel(ar.card) : 'không còn trên POS' })),
        exceptionCount: exceptionCards.length,
        today: shipToday, timezone: TZ,
        total: pool.length + mineToday.length, owner: { id: keyOwner.id, name: keyOwner.name }, stale: staleState.stale, staleAt: staleState.stale && staleState.staleAt ? new Date(staleState.staleAt).toISOString() : null };
      if (poolDelta) return send(res, 200, { ...poolBase, delta: true, deltaLists: poolDelta }, { etag: true });
      return send(res, 200, { ...poolBase, packing, waiting: waitingCompact, mine: mineToday, exceptions: exceptionCards, assignable: assignableCards }, { etag: true });
    } catch (e) { return send(res, 400, { error: shipPosErrMsg(e) }); }
}
async function shipClaimHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_ST_PACKING, POS_ST_PAID, POS_ST_SHIPPED, POS_ST_WAITING, audit, emergencyActive, enrichShipPoolCards, fetchShipReserveCard, fmtClaimTime, isAdmin, isPosConnError, isSixDigitPosOrderId, posDownClear, posDownMark, posStatusLabel, readBody, send, shipClaimCleanupCanceledDeleted, shipClaimDeleteOne, shipClaimMethod, shipClaimOwnedBy, shipClaimPicked, shipClaimRace118, shipClaimStage, shipGeoSanitize, shipHistRecordClaim, shipHistRecordEnded, shipHistTouchOpenSnapshot, shipNotifyKhoToShipped, shipOutcomeRemember, shipOutcomeRemembered, shipOutcomeRowOf, shipPgActive, shipPoolCacheEvictOrder, shipPosCanceledDeleted, shipPosClaimInsertAtomic, shipPosClaimKey, shipPosClaims, shipPosClaimsSave, shipPosErrMsg, shipPosKeyForShip113, shipPosQueueRowFor, shipPosShopOf, shipPosStatusMessage, shipPosWriteErrMsg, shipReserveCardCached118, shipSync117Enqueue, shipUnclaimForget, shipnoteAfterHold, shipnoteAfterPicked, state } = deps;
    if (isAdmin(user)) return send(res, 403, { error: 'Admin chỉ theo dõi, không nhận đơn thay ship.' });
    if (user.dept !== 'ship') return send(res, 403, { error: 'Chỉ tài khoản Giao hàng mới nhận được đơn.' });
    const ownApiKey = shipPosKeyForShip113(user.id, user.name); /* v113 key chung dự phòng */
    /* v2.201226.25: thiếu Key POS riêng vẫn giữ/quét được bằng key
       đồng bộ để đọc hồ + ghi nhận claim/sổ; ghi POS dùng key đồng
       bộ/hàng chờ. Trước đây chặn 400 nên Ship không key chỉ nhận
       đơn qua gán, rồi kẹt không xác nhận được. */
    const apiKey = ownApiKey; /* v55 key Admin/sync chỉ đọc hồ được phép, không kéo/thao tác claim thay Ship */
    if (!apiKey) return send(res, 403, { error: 'Chưa có Key POS, liên hệ quản lí.', code: 'SHIP_POS_KEY_REQUIRED' });
    const b = await readBody(req);
    const orderId = Number(b.orderId);
    if (!isSixDigitPosOrderId(orderId)) return send(res, 400, { error: 'Ship chỉ nhận đơn POS có mã 6 số.', code: 'ORDER_CODE_NOT_6_DIGITS' });
    /* .26: điểm vị trí lúc nhận đơn do client gửi kèm (trường geo) —
       chuẩn hoá an toàn, sai/thiếu không bao giờ chặn claim. */
    const geo = shipGeoSanitize(b.geo);
    const reserveOnly = b.reserve === true || b.fromPacking === true; /* v3.59: nút Giữ đơn chờ ảnh bằng chứng; quét trực tiếp đơn chưa giữ xác nhận ngay */
    const fromPacking = reserveOnly;
    const shopId = shipPosShopOf(user.id);
    const key = shipPosClaimKey(shopId, orderId);
    /* v23: đơn đã có kết quả trong sổ thì không nhận lại được,
       kể cả POS còn 8/9. */
    const reserveCardPromise93 = fetchShipReserveCard(apiKey, shopId, orderId).catch(e => ({ __err93: e }));
    {
      /* v118: tombstone RAM thắng ngay; tra sổ Neon chỉ chờ 600ms,
         Neon chậm thì claim đi tiếp, kết quả tra muộn tự dọn claim. */
      if (shipOutcomeRemembered(shopId, orderId)) {
        shipClaimDeleteOne(shopId, orderId).catch(() => {});
        return send(res, 409, {
          error: 'Đơn đã được Ship xác nhận kết quả rồi — không nhận lại được.',
          code: 'ORDER_ALREADY_DONE', status: null, statusName: ''
        });
      }
      const outcomePromise118 = shipOutcomeRowOf(shopId, orderId).catch(() => null);
      outcomePromise118.then(doneRow => {
        if (!doneRow) return;
        shipOutcomeRemember(shopId, orderId, doneRow.ship_id || '');
        shipClaimDeleteOne(shopId, orderId).catch(() => {});
      }).catch(() => {});
      const doneRow = await shipClaimRace118(outcomePromise118, 600, null);
      if (doneRow && !doneRow.__err118) {
        shipOutcomeRemember(shopId, orderId, doneRow.ship_id || '');
        shipClaimDeleteOne(shopId, orderId).catch(() => {});
        return send(res, 409, {
          error: `Đơn đã được Ship ${doneRow.ship_name || ''} xác nhận kết quả rồi — không nhận lại được.`,
          code: 'ORDER_ALREADY_DONE',
          status: Number(doneRow.pos_status) || null,
          statusName: doneRow.pos_status_name || ''
        });
      }
    }
    /* .30: SAU KHI claim thành công → CHỈ đánh dấu 'pending' cho
       cơ chế ghi tên ship vào khối ĐVVC (partner.delivery_name):
       lúc claim đơn thường CHƯA có khối partner trên POS nên chưa
       ghi được tên; việc ghi diễn ra ở confirm + mỗi lượt đồng bộ
       POS nền khi partner xuất hiện (shipDvvcRetryScan). Claim
       KHÔNG gọi ghi POS nào cho việc này — và cơ chế marketer của
       .29 đã gỡ hẳn (test live 06/12: marketer không điền được). */
    const dvvcAfterClaim = async (histRow) => {
      /* .75 B1: ngừng cơ chế ghi partner.delivery_name (POS không
         lưu — kiểm chứng .30); kênh chính là ghi chú nội bộ .31. */
      return;
    };
    /* .31: SAU KHI claim thành công → GHI NGAY dòng ship vào GHI
       CHÚ NỘI BỘ POS (kênh chính — khác ĐVVC, note luôn có sẵn
       trên đơn nên ghi được ngay từ claim, không phải chờ khối
       partner): đánh dấu pending trước, rồi thử ghi bằng key của
       ship (POS từ chối quyền thì key đồng bộ), đọc lại kiểm
       chứng; chưa ghi được thì trạng thái pending/failed để
       confirm + đồng bộ nền thử lại. Mọi lỗi chỉ log — claim
       KHÔNG bao giờ hỏng vì việc ghi chú này. */
    const shipnoteAfterClaim = async (histRow, card) => { if (emergencyActive('ship') && !ownApiKey) return; return shipnoteAfterPicked({ req, user, shopId, orderId, histRow, card }); };
    /* v174: quét nhận hàng trả lời NGAY khi claim đã ghi sổ — ghi
       POS 9→2 + ghi chú ship chạy nền, lỗi đã có hàng chờ ghi bù.
       Trước đây claim chờ tuần tự ghi trạng thái + đọc lại + ghi
       chú (mỗi lượt MCP tới 10 giây) nên điện thoại timeout 30
       giây và báo chưa nhận dù claim đã vào Đơn của tôi. */
    const shipnoteAfterClaimBg = async (histRow, card) => {
      try { return await shipnoteAfterClaim(histRow, card); }
      catch (e) {
        console.error('[ship-pos] ghi chú POS sau quét nhận lỗi:', e.message);
        return { status: 'failed', error: shipPosErrMsg(e).slice(0, 200), viaKey: 'ship', verified: false };
      }
    };
    /* v178: giữ bằng nút ở Đang đóng hàng/Chờ chuyển hàng ghi NGAY
       dòng Ship vào ghi chú nội bộ POS (nền, không chặn đáp giữ
       đơn), nhưng không chuyển trạng thái POS — 9->2 vẫn chờ ảnh
       bằng chứng. */
    const shipnoteAfterHoldBg = async (histRow, card) => {
      if (emergencyActive('ship') && !ownApiKey)
        return { status: 'failed', error: 'Ship chưa có Key POS riêng', viaKey: '', verified: false };
      try { return await shipnoteAfterHold({ req, user, shipId: user.id, shipName: user.name, shopId, orderId, histRow, card }); }
      catch (e) {
        console.error('[ship-pos] ghi chú ship khi giữ đơn lỗi:', e.message);
        return { status: 'failed', error: shipPosErrMsg(e).slice(0, 200), viaKey: 'ship', verified: false };
      }
    };
    const posNotePub = (note, card) => ({
      posNoteStatus: note && note.status ? note.status : 'failed',
      posNoteVerified: !!(note && note.verified),
      posNoteViaKey: note && note.viaKey ? note.viaKey : '', posSyncStatus: note && note.posSyncStatus ? note.posSyncStatus : '',
      posStatus: Number(card && card.status) || null,
      posStatusMessage: shipPosStatusMessage(card && card.status)
    });
    /* v18 June bỏ hàng chờ: POS lỗi thì báo lỗi ngắn, không giữ ngoại tuyến. */
    try {
      let card = null;
      {
        let direct = null;
        /* v174: quét trực tiếp cũng dùng fallback hồ 8/9 như Giữ đơn —
           key ship không thấy đơn partner null ở Chờ chuyển hàng thì
           thẻ hồ gộp (đường đã hiện đơn cho ship) vẫn nhận được, không
           kết luận 'Không thấy đơn trên POS'. */
        /* v118: thẻ RAM trả ngay; chưa có thẻ thì đọc POS tối đa
           4 giây, quá trần báo lỗi nhanh để Ship bấm lại, không
           chờ tới timeout 20 giây của điện thoại. */
        direct = shipReserveCardCached118(shopId, orderId)
          || await shipClaimRace118(reserveCardPromise93, 4000, { __timeout118: true });
        if (direct && direct.__timeout118) {
          return send(res, 502, { error: 'Chưa giữ được, thử lại.', code: 'POS_READ_SLOW' });
        }
        if (direct && direct.__err118) direct = { __err93: direct.__err118 };
        if (direct && direct.__err93) {
          if (!/not found|không tìm thấy/i.test(direct.__err93.message || '')) throw direct.__err93;
          direct = null;
        }
        /* v75 June chốt: Ship chỉ NHẬN MỚI ở 8 Đang đóng hàng
           hoặc 9 Chờ chuyển hàng. Status 2 chỉ mở lại nếu chính
           ship này đã giữ từ trước; ship khác giữ thì báo người giữ. */
        if (direct && shipPosCanceledDeleted(direct.status)) {
          const claims0 = shipPosClaims();
          const existing0 = claims0[key];
          if (existing0) shipClaimCleanupCanceledDeleted(existing0, direct).catch(() => false); /* v118 dọn nền */
          shipPoolCacheEvictOrder(orderId);
          return send(res, 409, { error: shipPosStatusMessage(direct.status),
            code: 'POS_CANCELED_DELETED', posStatus: Number(direct.status),
            status: Number(direct.status), statusName: posStatusLabel(direct),
            proofRequired: false, resultReady: false });
        }
        const allowed = [POS_ST_PACKING, POS_ST_WAITING];
        if (direct && allowed.includes(Number(direct.status))) {
          card = direct;
        } else {
          const activeClaims = shipPosClaims();
          const activeClaim = activeClaims[key] || null;
          if (activeClaim && !shipClaimOwnedBy(activeClaim, user)) {
            return send(res, 409, {
              error: `Đơn đang được Ship ${activeClaim.shipName} giữ.`,
              code: 'HELD_BY_OTHER_SHIP',
              holder: { id: activeClaim.shipId, name: activeClaim.shipName, at: activeClaim.at },
              status: direct ? Number(direct.status) : null,
              statusName: direct ? posStatusLabel(direct) : ''
            });
          }
          if (activeClaim && shipClaimOwnedBy(activeClaim, user)
              && direct && Number(direct.status) === POS_ST_SHIPPED) {
            card = direct;
          }
          if (!card) {
          const stale = shipPosClaims();
          const staleClaim = stale[key] || null;
          if (staleClaim && direct && Number(direct.status) === POS_ST_SHIPPED) {
            shipHistTouchOpenSnapshot({ claim: staleClaim, card: direct }).catch(() => {}); /* v118 nền */
          } else if (staleClaim && direct && Number(direct.status) === POS_ST_PAID) {
            const qRowStale = await shipClaimRace118(shipPosQueueRowFor(shopId, orderId, staleClaim.shipId), 600, null);
            if (!qRowStale || qRowStale.__err118) {
              delete stale[key]; shipPosClaimsSave(stale).catch(() => {});
              shipHistRecordEnded({ claim: staleClaim, card: direct, at: new Date().toISOString() }).catch(() => {});
            }
          }
          if (direct) {
            audit(req, user, reserveOnly ? 'Ship POS — giữ đơn thất bại' : 'Ship POS — quét không thấy đơn', `Đơn ${orderId} (shop ${shopId}) · ship ${user.name} · tra trực tiếp: đơn ở trạng thái ${posStatusLabel(direct)}`);
            return send(res, 400, {
              /* v88: POS 2 không hiện thông báo trạng thái; nếu đơn
                 không thuộc Ship này/không còn ở Đơn chờ lấy thì
                 báo đúng việc để không trả lỗi trống. */
              error: Number(direct.status) === POS_ST_SHIPPED
                ? 'Đơn không còn ở Đơn chờ lấy.' : shipPosStatusMessage(direct.status),
              code: 'ORDER_OTHER_STATUS',
              posStatus: Number(direct.status),
              status: Number(direct.status),
              statusName: posStatusLabel(direct)
            });
          }
          audit(req, user, reserveOnly ? 'Ship POS — giữ đơn thất bại' : 'Ship POS — quét không thấy đơn', `Đơn ${orderId} (shop ${shopId}) · ship ${user.name} · tra trực tiếp: không thấy đơn`);
          return send(res, 400, { error: 'Không tìm thấy đơn trên POS.', code: 'ORDER_NOT_FOUND', posStatus: null });
          }
        }
      }
      /* v174: quét trực tiếp không đọc lại POS chỉ vì SĐT bị che —
         fetchShipPosOrderVisible đã thử cả hai key, enrich đọc lại
         tuần tự làm claim chậm/timeout phía điện thoại. Chỉ bù khi
         thiếu khách/địa chỉ/COD/sản phẩm thật. */
      if (!card.customer || !card.address || card.cod === null || card.cod === undefined || !(card.items || []).length) {
        enrichShipPoolCards([card], apiKey, shopId).catch(() => {}); /* v56 bổ sung nền, không chặn giữ/quét */
      }
      const claims = shipPosClaims();
      const cur = claims[key];
      if (cur && !shipClaimOwnedBy(cur, user)) {
        return send(res, 409, {
          error: `Đơn này ship ${cur.shipName} đã nhận lúc ${fmtClaimTime(cur.at)}.`,
          holder: { id: cur.shipId, name: cur.shipName, at: cur.at }
        });
      }
      if (cur && shipClaimOwnedBy(cur, user)) {
        const wasPicked = shipClaimPicked(cur);
        /* v48: POS 8/9 được quét cầm hàng + báo Kho, chưa mở kết quả. */
        if (!reserveOnly && !wasPicked
            && [POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED].includes(Number(card.status))) {
          cur.claimMethod = 'scan';
          cur.pickedAt = new Date().toISOString();
          claims[key] = cur;
          if (shipPgActive()) { if (!state.shipClaimsPg) state.shipClaimsPg = {}; state.shipClaimsPg[key] = cur; }
          shipPosClaimsSave(claims).catch(() => {}); /* v118 lưu nền, claim trả ngay */
        }
        let pickedAt = String(cur.pickedAt || '');
        if (!reserveOnly && !wasPicked && shipClaimPicked(cur)) shipNotifyKhoToShipped({ orderId, shipName: user.name, posStatus: Number(card.status), action: 'quét cầm hàng' }).catch(() => {});
        posDownClear();
        /* v111 giữ tức thì: sổ Neon và ghi POS chạy SONG SONG,
           không chờ sổ xong mới ghi POS như trước. */
        const histJob111 = shipHistRecordClaim({ shopId, orderId, shipId: user.id, shipName: user.name, at: cur.at, card, geo, holdFromStatus: cur.holdFromStatus, pickedAt, claimMethod: shipClaimMethod(cur), proofPhotoId: cur.proofPhotoId, proofFileId: cur.proofFileId, proofAt: cur.proofAt }).catch(() => null);
        shipSync117Enqueue({ kind:'shipnote', shopId, orderId, shipId:user.id, shipName:user.name, method: reserveOnly ? 'GIỮ' : 'QUÉT', eventAt: cur.at }); const posNote = { status:'pending', verified:false, viaKey:'ship', posSyncStatus:'CHỜ ĐỒNG BỘ' }; /* v117 hang doi ben */
        histJob111.catch(() => {});
        shipUnclaimForget(shopId, orderId);
        return send(res, 200, { ok: true, already: wasPicked, picked: shipClaimPicked(cur), pickedAt, ...posNotePub(posNote, card), ...shipClaimPubFields(cur, card.status), order: { ...card, claimedAt: cur.at, claimedBy: { id: cur.shipId, name: cur.shipName }, holdFromStatus: cur.holdFromStatus, pickedAt, holdStage: shipClaimStage(cur), flow: 'mine', mine: true, ...shipClaimPubFields(cur, card.status) } });
      }
      const at = new Date().toISOString();
      /* seq: đơn mới nhận vào CUỐI danh sách đang giao của ship (sau
         seq lớn nhất ship đang có ở shop này) — thứ tự kéo thẻ đã lưu
         không bị xáo trộn khi có đơn mới (.52). */
      const mySeqs = Object.values(claims).filter(c => shipClaimOwnedBy(c, user) && Number(c.shopId) === shopId).map(c => Number(c.seq) || 0);
      const seq = (mySeqs.length ? Math.max(...mySeqs) : 0) + 1;
      /* .76: chèn claim NGUYÊN TỬ theo khoá chính ship_claims —
         hai ship quét cùng mã đồng thời chỉ một người thắng. */
      const pickedAt = reserveOnly ? '' : at;
      const claimMethod = reserveOnly ? 'reserve' : 'scan';
      /* v118: insert claim nguyên tử chỉ chờ 2,5 giây. Neon chậm
         thì gương RAM giữ claim ngay (chống trùng trong tiến trình
         nhà chính), insert tiếp tục nền + thử lại một lần; nếu nền
         phát hiện Ship khác đã thắng, gương tự sửa theo existing. */
      const insPromise118 = shipPosClaimInsertAtomic({ shopId, orderId, shipId: user.id, shipName: user.name, at, seq, holdFromStatus: Number(card.status), pickedAt, claimMethod });
      let insClaim = await shipClaimRace118(insPromise118, 2500, { __timeout118: true });
      if (insClaim && insClaim.__timeout118) {
        const rec118 = { shipId: user.id, shipName: user.name, at, shopId: Number(shopId), orderId: Number(orderId), seq, holdFromStatus: Number(card.status), pickedAt, claimMethod, proofPhotoId: null, proofFileId: '', proofAt: '', assignedById: '', assignedByName: '' };
        if (!state.shipClaimsPg) state.shipClaimsPg = {};
        const mirror118 = state.shipClaimsPg[key];
        if (mirror118 && !shipClaimOwnedBy(mirror118, user)) {
          insClaim = { inserted: false, existing: mirror118 };
        } else {
          state.shipClaimsPg[key] = rec118;
          insPromise118.then(r => {
            if (r && !r.inserted && r.existing && !shipClaimOwnedBy(r.existing, user))
              console.error('[ship-claim118] Neon báo Ship khác đã thắng đơn', orderId);
          }).catch(e => {
            console.error('[ship-claim118] insert claim nền lỗi, thử lại:', e.message);
            setTimeout(() => shipPosClaimInsertAtomic({ shopId, orderId, shipId: user.id, shipName: user.name, at, seq, holdFromStatus: Number(card.status), pickedAt, claimMethod }).catch(e2 => console.error('[ship-claim118] thử lại insert claim lỗi:', e2.message)), 5000);
          });
          insClaim = { inserted: true, existing: null, pending118: true };
        }
      } else if (insClaim && insClaim.__err118) throw insClaim.__err118;
      if (!insClaim.inserted) {
        const holder = insClaim.existing;
        if (holder && shipClaimOwnedBy(holder, user)) {
          if (!reserveOnly && !shipClaimPicked(holder)
              && [POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED].includes(Number(card.status))) {
            holder.claimMethod = 'scan';
            holder.pickedAt = new Date().toISOString();
            claims[key] = holder;
            if (shipPgActive()) { if (!state.shipClaimsPg) state.shipClaimsPg = {}; state.shipClaimsPg[key] = holder; }
            shipPosClaimsSave(claims).catch(() => {}); /* v118 lưu nền */
          }
          let racePickedAt = String(holder.pickedAt || '');
          {
            const raceHistJob111 = shipHistRecordClaim({ shopId, orderId, shipId: user.id, shipName: user.name, at: holder.at, card, geo, holdFromStatus: holder.holdFromStatus, pickedAt: racePickedAt, claimMethod: shipClaimMethod(holder), proofPhotoId: holder.proofPhotoId, proofFileId: holder.proofFileId, proofAt: holder.proofAt }).catch(() => null);
            shipSync117Enqueue({ kind:'shipnote', shopId, orderId, shipId:user.id, shipName:user.name, method: reserveOnly ? 'GIỮ' : 'QUÉT', eventAt: holder.at }); var racePosNote = { status:'pending', verified:false, viaKey:'ship', posSyncStatus:'CHỜ ĐỒNG BỘ' }; /* v117 */
            raceHistJob111.catch(() => {});
            shipUnclaimForget(shopId, orderId);
          }
          return send(res, 200, { ok: true, already: shipClaimPicked(holder), picked: shipClaimPicked(holder), pickedAt: racePickedAt, ...posNotePub(racePosNote, card), ...shipClaimPubFields(holder, card.status), order: { ...card, claimedAt: holder.at, claimedBy: { id: holder.shipId, name: holder.shipName }, holdFromStatus: holder.holdFromStatus, pickedAt: racePickedAt, holdStage: shipClaimStage(holder), flow: 'mine', mine: true, ...shipClaimPubFields(holder, card.status) } });
        }
        return send(res, 409, {
          error: `Đơn này ship ${holder ? holder.shipName : 'khác'} đã nhận lúc ${holder ? fmtClaimTime(holder.at) : ''}.`,
          holder: holder ? { id: holder.shipId, name: holder.shipName, at: holder.at } : null
        });
      }
      posDownClear();
      /* v111 giữ tức thì như v104-v106 June test mượt: claim nguyên
         tử xong là ghi POS ngay, sổ Neon chạy song song nền; chỉ
         chờ ghi POS + đọc kiểm chứng mới báo đã giữ, lỗi hoàn
         claim, thẻ ở lại hồ chung, Ship bấm lại được. */
      const histJob111 = shipHistRecordClaim({ shopId, orderId, shipId: user.id, shipName: user.name, at, card, geo, holdFromStatus: Number(card.status), pickedAt, claimMethod }).catch(() => null);
      shipSync117Enqueue({ kind:'shipnote', shopId, orderId, shipId:user.id, shipName:user.name, method: reserveOnly ? 'GIỮ' : 'QUÉT', eventAt: at }); const posNote = { status:'pending', verified:false, viaKey:'ship', posSyncStatus:'CHỜ ĐỒNG BỘ' }; /* v117 hang doi ben, claim xong thanh cong ngay */
      histJob111.catch(() => {});
      shipUnclaimForget(shopId, orderId);
      if (!reserveOnly) shipNotifyKhoToShipped({ orderId, shipName: user.name, posStatus: Number(card.status), action: 'quét cầm hàng' }).catch(() => {}); /* v111 báo Kho nền, không chặn đáp giữ */
      audit(req, user, reserveOnly ? 'Ship POS — giữ đơn chờ ảnh bằng chứng' : 'Ship POS — quét trực tiếp nhận hàng', `Đơn ${orderId} (shop ${shopId}): ${user.name} ${reserveOnly ? 'giữ bằng nút từ ' + posStatusLabel(card) + ' — đã ghi thông tin ship vào ghi chú nội bộ POS trực tiếp, chụp ảnh rồi báo Kho chuyển Đã gửi hàng' : 'quét cầm hàng khi POS ' + posStatusLabel(card) + ' — đã ghi ghi chú POS trực tiếp + báo Kho chuyển Đã gửi hàng, chưa mở kết quả/ví tới POS 2'}`);
      return send(res, 200, { ok: true, picked: !reserveOnly, pickedAt, claimMethod, proofRequired: false, resultReady: Number(card.status)===POS_ST_SHIPPED, proofPhotoId: null, proofAt: '', posQueue: '', ...posNotePub(posNote, card), order: { ...card, claimedAt: at, claimedBy: { id: user.id, name: user.name }, holdFromStatus: Number(card.status), pickedAt, holdStage: reserveOnly ? 'reserved' : 'picked', flow: 'mine', mine: true, claimMethod, proofRequired: false, resultReady: Number(card.status)===POS_ST_SHIPPED, /* v103 quét 8/9 vào Đơn của tôi, chỉ POS 2 xác nhận */ proofPhotoId: null, proofAt: '', posQueue: '' } });
    } catch (e) {
      /* v18: lỗi kết nối POS → lỗi ngắn, không giữ ngoại tuyến/hàng chờ. */
      if (isPosConnError(e)) {
        posDownMark();
        return send(res, 502, { error: 'Chưa giữ được, thử lại.', code: 'POS_WRITE_FAILED' });
      }
      return send(res, 400, { error: shipPosWriteErrMsg(e) });
    }
}
async function shipUnclaimHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, POS_STATUS_LABELS, POS_ST_PACKING, POS_ST_SHIPPED, POS_ST_WAITING, audit, cachedShipPoolCard, canAct, dbConfigured, emergencyActive, emergencyShipRecord, fetchShipPosOrderVisible, insertNotifications, isAdmin, isAdminLikeU, nowVi, readBody, send, shipBackgroundOrders90, shipClaimDeleteOne, shipClaimMethod, shipClaimOwnedBy, shipHistRecordUnclaim, shipHistSetShipnoteResult, shipNoteBumpOrderGen, shipPoolReaderKey, shipPosClaimKey, shipPosClaims, shipPosClearShipNote, shipPosKeyForShip113, shipPosKeyOfPerson, shipPosOrderWriteLock, shipPosQueueCancelForUnclaim, shipPosShopOf, shipPosStatusMessage, shipUnclaimRemember } = deps;
    const b = await readBody(req);
    const orderId = Number(b.orderId);
    if (!Number.isInteger(orderId) || orderId <= 0) return send(res, 400, { error: 'Mã đơn không hợp lệ.' });
    const claims = shipPosClaims();
    /* .21 (June chốt 06/12/2026): ship KHÔNG còn quyền gỡ nhận — đã
       quét nhận là đơn của mình rồi. Phần gỡ nhận thuộc về Admin hoặc
       Vận đơn (tài khoản có quyền Thao tác 'vandon'). */
    /* v3.30 (June chốt 13/12/2026): ship tự hủy giữ đơn CỦA MÌNH
       khi thay đổi tuyến (icon X đỏ góc thẻ); Admin/Vận đơn gỡ hộ
       như cũ. Ship không đụng được đơn ship khác. */
    if (user.dept === 'ship' || isAdminLikeU(user) || canAct(user, 'vandon')) {
      /* Admin/Vận đơn gỡ nhận hộ: body kèm shopId của dòng claim (từ
         bảng theo dõi). Không có shopId thì chỉ gỡ khi đơn đang được
         giữ ở đúng một cửa hàng — tránh gỡ nhầm đơn trùng mã ở shop
         khác. */
      let key = null, target = null;
      const shopId = user.dept === 'ship' ? shipPosShopOf(user.id) : (Number(b.shopId) || 0);
      if (shopId) { key = shipPosClaimKey(shopId, orderId); target = claims[key] || null; }
      else {
        const matches = Object.keys(claims).filter(k => Number(claims[k].orderId) === orderId);
        if (matches.length > 1) return send(res, 400, { error: 'Đơn này đang được giữ ở nhiều cửa hàng — hãy gỡ từ bảng theo dõi để đúng cửa hàng.' });
        if (matches.length === 1) { key = matches[0]; target = claims[key]; }
      }
      if (user.dept === 'ship' && (!target || !shipClaimOwnedBy(target, user))) {
        const ownMatches = Object.keys(claims).filter(k => Number(claims[k].orderId) === orderId && shipClaimOwnedBy(claims[k], user));
        if (ownMatches.length === 1) { key = ownMatches[0]; target = claims[key]; }
        else if (ownMatches.length > 1) return send(res, 409, { error: 'Đơn này bạn đang giữ ở nhiều cửa hàng — báo Admin gỡ đúng cửa hàng.' });
      }
      if (user.dept === 'ship' && target && !shipClaimOwnedBy(target, user)) return send(res, 403, { error: `Đơn này đang được Ship ${target.shipName} giữ — bạn chỉ hủy giữ đơn của mình.` });
      if (!target) return send(res, 404, { error: user.dept === 'ship' ? 'Máy chủ không thấy bạn đang giữ đơn này — đơn có thể đã được gỡ hoặc đã kết thúc.' : 'Đơn này hiện không có ship nào đang giữ.' });
      /* v90 June: Đơn của tôi đã Đã gửi hàng thì không thay đổi/
         hủy giữ được nữa, kể cả Ship/Admin/Vận đơn/đổi Ship. POS
         là nguồn trạng thái duy nhất: nền 250 trước, chưa biết thì
         đọc trực tiếp đúng mã bằng key Ship đang giữ/key đọc hồ.
         Chặn trước mọi xóa claim/ghi ghi chú/Neon. */
      {
        const bg90 = shipBackgroundOrders90.get(orderId) || cachedShipPoolCard(Number(target.shopId) || shopId || POS_SHOP_VITOT, orderId);
        let status90 = [b.posStatusCode, bg90 && bg90.status].map(Number)
          .find(x => [POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED].includes(x));
        if (status90 == null) {
          const reads90 = [...new Set([shipPosKeyOfPerson(target.shipId, target.shipName), shipPoolReaderKey()].filter(Boolean))]
            .map(k => fetchShipPosOrderVisible(k, Number(target.shopId) || shopId || POS_SHOP_VITOT, orderId));
          const card90 = reads90.length ? await Promise.any(reads90).catch(() => null) : null;
          if (card90 && card90.status != null) status90 = Number(card90.status);
        }
        target.__status93 = status90;
        if (status90 === POS_ST_SHIPPED)
          return send(res, 409, { error: 'Trạng thái Đã gửi hàng không hủy giữ được.',
            code: 'POS_SHIPPED_UNCLAIM_LOCKED', posStatus: POS_ST_SHIPPED,
            orderId, claimKept: true,
            wasShip: { id: target.shipId, name: target.shipName } });
      }
      /* v60 hủy hố chờ trước chụp: chưa ghi POS nên chỉ nhả claim,
         không cần Key POS, không ghi Đã hủy giữ; đơn 8/9 quay hồ
         chung. Sau chụp claim đã reserve nên đi luồng hủy cũ. */
      if (shipClaimMethod(target) === 'vandon-wait') {
        const waitShopId = Number(target.shopId) || shopId || POS_SHOP_VITOT;
        const waitAt = new Date().toISOString();
        const waitStatus = target.holdFromStatus == null ? POS_ST_WAITING : Number(target.holdFromStatus);
        delete claims[key];
        const waitJobs = await Promise.allSettled([
          shipClaimDeleteOne(waitShopId, orderId, { keepPoolCard: true, claimedAt: target.at }),
          shipHistRecordUnclaim({ claim: target, actor: user, at: waitAt }),
          user.dept !== 'ship' ? insertNotifications([[nowVi(), user.name, target.shipName, `${user.name} đã gỡ đơn ${orderId} khỏi hố của bạn — đơn đã quay về Đơn chờ lấy.`, '']]) : Promise.resolve()
        ]);
        let waitLedgerPending = waitJobs.some(j => j.status === 'rejected')
          || (dbConfigured('ship') && !emergencyActive('ship') && !(waitJobs[1].status === 'fulfilled' && waitJobs[1].value));
        audit(req, user, 'Ship POS — hủy hố chờ Vận đơn', `Đơn ${orderId} (shop ${waitShopId}): ${user.name} hủy hố chờ của ${target.shipName} trước khi chụp ảnh — chưa ghi POS, đơn quay hồ chung`);
        return send(res, 200, { ok: true, orderId, shopId: waitShopId, posStatus: waitStatus, unclaimedAt: waitAt, wasShip: { id: target.shipId, name: target.shipName }, byRole: user.dept === 'ship' ? 'Ship tự hủy hố chờ' : (isAdmin(user) ? 'Admin' : 'Vận đơn'), posShipnoteClear: 'waiting-cleared', posShipnoteVerified: true, pendingVerify: false, ledgerPending: waitLedgerPending, waiting: true });
      }
      /* v18 June chốt 22/12/2026: hủy giữ ở POS 8/9/2 đều nhả đơn
         + ghi đè "Đã hủy giữ" TRỰC TIẾP bằng Key Ship riêng TRƯỚC
         khi xóa claim. Lỗi ghi → 502, claim/thẻ giữ nguyên, nút mở
         lại bấm thử; thành công mới ghi sổ hủy giữ + xóa claim +
         tombstone. Đơn 8/9 quay hồ chung, đơn 2 rời hẳn Đơn của
         tôi không vào hồ, không hồi sinh sau tải/đăng nhập lại. */
      const clearShopId = Number(target.shopId) || shopId || POS_SHOP_VITOT;
      const targetKey = shipPosKeyForShip113(target.shipId, target.shipName); /* v114 key chung */
      if (!targetKey)
        return send(res, 403, { error: user.dept === 'ship' ? 'Chưa có Key POS, liên hệ quản lí.'
          : `Ship ${target.shipName} chưa có Key POS riêng nên chưa hủy giữ được đơn ${orderId}. Không ghi thay bằng key Admin.`,
          code: 'SHIP_POS_KEY_REQUIRED', orderId, wasShip: { id: target.shipId, name: target.shipName } });
      let posStatusNow = target.__status93 == null ? (target.holdFromStatus == null ? null : Number(target.holdFromStatus)) : Number(target.__status93);
      if (user.dept === 'ship' && posStatusNow != null
          && ![POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED].includes(posStatusNow))
        return send(res, 409, { error: shipPosStatusMessage(posStatusNow), code: 'POS_WRONG_STATUS', posStatus: posStatusNow, status: posStatusNow, statusName: POS_STATUS_LABELS[posStatusNow] || '' });
      const unclaimAt = new Date().toISOString();
      const clearKnownCard = shipBackgroundOrders90.get(orderId) || cachedShipPoolCard(clearShopId, orderId);
      const clearKnownNote = clearKnownCard && clearKnownCard.internalNoteKnown !== false
        && typeof clearKnownCard.internalNote === 'string' ? clearKnownCard.internalNote : undefined;
      const clearStored = String(target.posShipnoteLine || target.shipnoteLine || '');
      shipNoteBumpOrderGen(clearShopId, orderId);
      const clearedNote = await shipPosOrderWriteLock(clearShopId, orderId,
        () => shipPosClearShipNote({ shipId: target.shipId, shipName: target.shipName, shopId: clearShopId, orderId, storedLine: clearStored, knownNote: clearKnownNote, immediate: false, unclaimedAt: unclaimAt, posStatus: posStatusNow, vandonCancel: user.dept !== 'ship' && !isAdmin(user) }),
        { priority: true, kind: 'clear' });
      if (!clearedNote || clearedNote.status !== 'cleared') {
        audit(req, user, 'Ship POS — hủy giữ chưa ghi đè được POS, giữ nguyên claim',
          `Đơn ${orderId} (shop ${clearShopId}): chưa ghi đè được 'Đã hủy giữ' thay dòng ship của ${target.shipName} — ${(clearedNote && clearedNote.error) || ''} Mã: ${(clearedNote && clearedNote.code) || 'SHIP_KEY_WRITE_FAILED'} · claim giữ nguyên, Ship bấm lại`);
        return send(res, 502, { error: user.dept === 'ship' ? 'Chưa ghi được POS, thử lại sau.'
            : ((clearedNote && clearedNote.error) || `Chưa ghi đè được Đã hủy giữ cho đơn ${orderId} bằng key của Ship ${target.shipName} — claim giữ nguyên.`),
          code: (clearedNote && clearedNote.code) || 'POS_WRITE_FAILED', posStatus: posStatusNow,
          orderId, wasShip: { id: target.shipId, name: target.shipName }, claimKept: true });
      }
      /* v35 POS da ghi Da huy giu (hoac clear_pending da gui ghi):
         nha claim RAM + tombstone NGAY, don 8/9 ve ho chung khong
         phu thuoc Neon Ship. So lich su/clear_pending ghi bu
         idempotent (source_key claim:... + va dong active); Neon
         down chi lam ledgerPending, tuyet doi khong 503 giu claim
         (goc 252467/252432: hist null -> 503, don khong ve ho,
         refresh Neon cham con hoi sinh claim). */
      shipUnclaimRemember(clearShopId, orderId, target.shipId);
      delete claims[key];
      const writeUnclaimLedger = async () => {
        const hist = await shipHistRecordUnclaim({ claim: target, actor: user, at: unclaimAt });
        if (dbConfigured('ship') && !emergencyActive('ship') && !hist) throw new Error('chua ghi duoc so huy giu');
        if (hist) await Promise.all([
          shipHistSetShipnoteResult({ rowId: hist.id, shopId: clearShopId, orderId, shipId: target.shipId, shipName: target.shipName, status: 'cleared', error: '[v93-one-write]' }),
          shipPosQueueCancelForUnclaim(target)]);
        return hist;
      };
      const unclaimJobs = await Promise.allSettled([
        shipClaimDeleteOne(clearShopId, orderId, { keepPoolCard: true, claimedAt: target.at }),
        writeUnclaimLedger(),
        emergencyActive('ship') ? emergencyShipRecord({ action: 'unclaim', shopId: clearShopId, orderId, user, shipId: target.shipId, shipName: target.shipName, note: 'Hủy giữ đơn' }) : Promise.resolve(),
        user.dept !== 'ship' ? insertNotifications([[nowVi(), user.name, target.shipName, `${user.name} đã gỡ đơn ${orderId} của bạn — đơn đã rời Đơn của tôi.`, '']]) : Promise.resolve()
      ]);
      let ledgerPending = unclaimJobs.some(j => j.status === 'rejected');
      const roleLabel = user.dept === 'ship' ? 'Ship tự hủy giữ' : (isAdmin(user) ? 'Admin' : 'Vận đơn');
      audit(req, user, user.dept === 'ship' ? 'Ship POS — Ship tự hủy giữ đơn' : (isAdmin(user) ? 'Ship POS — Admin gỡ nhận đơn hộ' : 'Ship POS — Vận đơn gỡ nhận đơn'),
        `Đơn ${orderId} (shop ${clearShopId}): ${roleLabel} ${user.name} gỡ ghi nhận của ship ${target.shipName} · POS ${posStatusNow} · đã ghi đè 'Đã hủy giữ' trực tiếp bằng Key Ship và kiểm chứng`);
      return send(res, 200, { ok: true, orderId, shopId: clearShopId, posStatus: posStatusNow, unclaimedAt: unclaimAt, wasShip: { id: target.shipId, name: target.shipName }, byRole: roleLabel, posShipnoteClear: 'cleared', posShipnoteVerified: true, pendingVerify: false, ledgerPending, message: ledgerPending ? 'Đã ghi POS, chưa lưu đủ sổ — thử lại.' : '' });
    }
    return send(res, 403, { error: 'Chỉ ship giữ đơn, Admin hoặc Vận đơn mới hủy giữ đơn được.' });
}
async function shipProofCapturedHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_ST_SHIPPED, audit, cachedShipPoolCard, readBody, send, shipClaimCleanupCanceledDeleted, shipClaimKnownPosStatus, shipClaimLegacyStage, shipClaimMethod, shipClaimOwnedBy, shipClaimProofPending, shipClaimReconcileActive, shipClaimRepairProof, shipHistRecordClaim, shipNotifyKhoToShipped, shipPoolCacheEvictOrder, shipPosClaimKey, shipPosClaims, shipPosClaimsSave, shipPosKeyForShip113, shipPosShopOf, shipPosStatusMessage, shipVandonWaitActivate, shipnoteAfterHold } = deps;
    if (user.dept !== 'ship') return send(res, 403, { error: 'Chỉ ship mới chụp ảnh đơn hàng.' });
    const b = await readBody(req);
    const orderId = Number(b.orderId);
    if (!Number.isInteger(orderId) || orderId <= 0) return send(res, 400, { error: 'Mã đơn không hợp lệ.' });
    const shopId = shipPosShopOf(user.id);
    const claims0 = await shipClaimReconcileActive(orderId);
    const claimKey = shipPosClaimKey(shopId, orderId);
    let held = claims0[claimKey] || null;
    if (!held || !shipClaimOwnedBy(held, user)) return send(res, 409, { error: 'Đơn này bạn không đang giữ — không chụp ảnh xác nhận nhận hàng được.' });
    await shipClaimLegacyStage(held);
    if (shipClaimMethod(held) === 'vandon-wait') {
      const waitCard = cachedShipPoolCard(shopId, orderId) || null;
      const activated = await shipVandonWaitActivate({ req, user, shopId, orderId, card: waitCard, capturedAt: new Date().toISOString() });
      if (!activated || !activated.ok) {
        const terminal79 = activated && activated.code === 'POS_CANCELED_DELETED';
        if (terminal79) {
          await shipClaimCleanupCanceledDeleted(held,
            { id: orderId, status: Number(activated.posStatus) }).catch(() => false);
          shipPoolCacheEvictOrder(orderId);
        }
        return send(res, activated ? activated.status : 409, { error: activated ? activated.error : 'Đơn này bạn không đang giữ — không chụp ảnh xác nhận nhận hàng được.', code: activated ? activated.code : 'CLAIM_REQUIRED', orderId, claimMethod: 'vandon-wait', proofRequired: !terminal79, resultReady: false, posStatus: activated ? (Number(activated.posStatus) || null) : null });
      }
      held = activated.claim;
      const waitStatus = await shipClaimKnownPosStatus(shopId, orderId, user.id) ?? held.holdFromStatus;
      await shipNotifyKhoToShipped({ orderId, shipName: user.name, posStatus: waitStatus, action: 'chụp ảnh cầm hàng' });
      return send(res, 200, { ok: true, orderId, picked: true, proofPending: false, proofRequired: false, pickedAt: String(held.pickedAt || ''), proofAt: String(held.proofAt || ''), posNoteStatus: activated.posNote.status || 'ok', posNoteVerified: !!activated.posNote.verified, posNoteViaKey: activated.posNote.viaKey || 'ship', posStatus: Number(waitStatus) || null, posStatusMessage: shipPosStatusMessage(waitStatus), ...shipClaimPubFields(held, waitStatus) });
    }
    await shipClaimRepairProof(held);
    /* v70 gốc lỗi: claim reserve có thể được dựng từ hố chờ/sổ/
       ghi chú mà chưa từng ghi tên Ship lên POS; bản cũ chụp ảnh
       chỉ ghi proofAt rồi tự báo posNote ok giả. Nay mọi đường
       reserve/scan chụp ảnh đều ghi + đọc lại đúng một dòng Ship
       bằng Key POS riêng trước khi ghi proofAt. Đã có dòng thì
       hàm ghi chỉ đọc kiểm chứng, không ghi trùng/không polling. */
    if (!shipPosKeyForShip113(user.id, user.name))
      return send(res, 403, { error: 'Chưa có Key POS, liên hệ quản lí.', code: 'SHIP_POS_KEY_REQUIRED', orderId, claimMethod: shipClaimMethod(held), proofRequired: true, resultReady: false });
    const proofCard70 = cachedShipPoolCard(shopId, orderId) || null;
    let knownStatus70 = await shipClaimKnownPosStatus(shopId, orderId, user.id) ?? held.holdFromStatus;
    let histRow70 = null;
    try {
      histRow70 = await shipHistRecordClaim({ shopId, orderId, shipId: user.id, shipName: user.name, at: held.at, card: proofCard70, holdFromStatus: held.holdFromStatus, pickedAt: held.pickedAt, claimMethod: shipClaimMethod(held), proofPhotoId: held.proofPhotoId, proofFileId: held.proofFileId, proofAt: held.proofAt });
    } catch (e) { console.error('[ship-pos] ghi sổ trước chụp ảnh lỗi:', e.message); }
    const posNote70 = await shipnoteAfterHold({ req, user, shipId: user.id, shipName: user.name, shopId, orderId, histRow: histRow70, card: proofCard70 });
    if (posNote70 && Number(posNote70.posStatus)) knownStatus70 = Number(posNote70.posStatus);
    if (!posNote70 || posNote70.status !== 'ok') {
      if (posNote70 && posNote70.code === 'POS_CANCELED_DELETED') {
        await shipClaimCleanupCanceledDeleted(held,
          { id: orderId, status: Number(posNote70.posStatus) }).catch(() => false);
        shipPoolCacheEvictOrder(orderId);
        return send(res, 409, { error: shipPosStatusMessage(posNote70.posStatus),
          code: 'POS_CANCELED_DELETED', orderId,
          claimMethod: shipClaimMethod(held), proofRequired: false,
          resultReady: false, posStatus: Number(posNote70.posStatus) || null,
          posStatusMessage: shipPosStatusMessage(posNote70.posStatus) });
      }
      const noteErr70 = String((posNote70 && posNote70.error) || '');
      return send(res, /401|unauthor/i.test(noteErr70) ? 401 : 502, {
        error: /401|unauthor/i.test(noteErr70) ? 'Key POS không còn hiệu lực, liên hệ quản lí nhập lại key.' : 'Chưa ghi được POS, thử lại sau.',
        code: /401|unauthor/i.test(noteErr70) ? 'SHIP_POS_KEY_INVALID' : ((posNote70 && posNote70.code) || 'POS_WRITE_FAILED'),
        orderId, claimMethod: shipClaimMethod(held), proofRequired: shipClaimMethod(held) === 'reserve', resultReady: false,
        posStatus: Number(knownStatus70) || null, posStatusMessage: shipPosStatusMessage(knownStatus70)
      });
    }
    if (shipClaimMethod(held) !== 'reserve') {
      return send(res, 200, { ok: true, orderId, picked: true, proofPending: false, proofRequired: false, resultReady: Number(knownStatus70) === POS_ST_SHIPPED, posNoteStatus: posNote70.status, posNoteVerified: !!posNote70.verified, posNoteViaKey: posNote70.viaKey || 'ship', posStatus: Number(knownStatus70) || null, posStatusMessage: shipPosStatusMessage(knownStatus70), ...shipClaimPubFields(held, knownStatus70) });
    }
    if (held.proofPhotoId != null || String(held.proofFileId || '') || String(held.proofAt || '')) {
      return send(res, 200, { ok: true, orderId, picked: true, proofConfirmed: true, proofPending: false, proofRequired: false, resultReady: Number(knownStatus70) === POS_ST_SHIPPED, pickedAt: String(held.pickedAt || ''), proofAt: String(held.proofAt || ''), posNoteStatus: posNote70.status, posNoteVerified: !!posNote70.verified, posNoteViaKey: posNote70.viaKey || 'ship', posStatus: Number(knownStatus70) || null, posStatusMessage: shipPosStatusMessage(knownStatus70), ...shipClaimPubFields(held, knownStatus70) });
    }
    if (shipClaimProofPending(held)) {
      return send(res, 200, { ok: true, orderId, picked: true, already: true, proofPending: true, proofRequired: false, resultReady: Number(knownStatus70) === POS_ST_SHIPPED, pickedAt: String(held.pickedAt || ''), proofAt: String(held.proofAt || ''), posNoteStatus: posNote70.status, posNoteVerified: !!posNote70.verified, posNoteViaKey: posNote70.viaKey || 'ship', posStatus: Number(knownStatus70) || null, posStatusMessage: shipPosStatusMessage(knownStatus70), ...shipClaimPubFields(held, knownStatus70) });
    }
    const capturedAt = new Date().toISOString();
    const claims = shipPosClaims();
    const cur = claims[claimKey];
    if (!cur || !shipClaimOwnedBy(cur, user)) return send(res, 409, { error: 'Lượt giữ đơn vừa thay đổi — kiểm tra lại Đơn của tôi.' });
    cur.claimMethod = 'reserve';
    if (!String(cur.pickedAt || '')) cur.pickedAt = capturedAt;
    if (!String(cur.proofAt || '')) cur.proofAt = cur.pickedAt;
    claims[claimKey] = cur;
    await shipPosClaimsSave(claims);
    held = cur;
    let histRow = histRow70;
    try {
      histRow = await shipHistRecordClaim({ shopId, orderId, shipId: user.id, shipName: user.name, at: cur.at, card: proofCard70, holdFromStatus: cur.holdFromStatus, pickedAt: cur.pickedAt, claimMethod: 'reserve', proofPhotoId: cur.proofPhotoId, proofFileId: cur.proofFileId, proofAt: cur.proofAt }) || histRow;
    } catch (e) { console.error('[ship-pos] ghi sổ giờ chụp ảnh lỗi:', e.message); }
    await shipNotifyKhoToShipped({ orderId, shipName: user.name, posStatus: knownStatus70, action: 'chụp ảnh cầm hàng' });
    audit(req, user, 'Ship POS — đã chụp ảnh, báo Kho chuyển Đã gửi hàng', `Đơn ${orderId} (shop ${shopId}): ${user.name} giữ bằng nút, đã chụp ảnh lúc ${cur.proofAt} — đã ghi/kiểm chứng dòng Ship trên POS bằng Key POS riêng, báo Kho chuyển POS 2, chưa mở kết quả/ví`);
    const posNote = posNote70;
    const proofPosStatus = knownStatus70;
    return send(res, 200, { ok: true, orderId, picked: true, proofPending: false, proofRequired: false, pickedAt: String(cur.pickedAt || ''), proofAt: String(cur.proofAt || ''), posNoteStatus: posNote.status || 'failed', posNoteVerified: !!posNote.verified, posNoteViaKey: posNote.viaKey || '', posStatus: Number(proofPosStatus) || null, posStatusMessage: shipPosStatusMessage(proofPosStatus), ...shipClaimPubFields(cur, proofPosStatus) });
}
async function shipBillPhotoHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { PHOTO_FOLDER_DEFS, POS_ST_PACKING, POS_ST_SHIPPED, POS_ST_WAITING, audit, cachedShipPoolCard, dbConfigured, emergencyActive, ensurePhotoFolderId, fetchShipPosOrderVisible, isPosConnError, isoToBkkDateKey, nowParts, nowText, posDownMark, posStatusLabel, readBody, readRawBody, send, shipClaimLegacyStage, shipClaimMethod, shipClaimOwnedBy, shipClaimPicked, shipClaimPubFields, shipClaimReconcileActive, shipClaimRepairProof, shipClaimStage, shipHistActiveRow, shipHistEnsureReady, shipHistPatch, shipHistRecordClaim, shipLocal119, shipLocal119Prune, shipNotifyKhoToShipped, shipPosClaimKey, shipPosClaims, shipPosClaimsSave, shipPosKeyOf, shipPosShopOf, shipPosStatusMessage, shipPosWriteErrMsg, shipVandonWaitActivate, uploadToDrive } = deps;
    if (user.dept !== 'ship') return send(res, 403, { error: 'Chỉ ship mới chụp/tải ảnh bill.' });
    /* v63 June chốt 23/12/2026: ảnh Ship chỉ lưu trên máy Ship,
       không tải Drive nữa (nhận/giao thành công app + POS đã ghi
       nhận). Chặn cả client bản cũ còn xếp hàng gửi; ảnh Drive
       cũ không xóa, bill-photos/bill-photo-file vẫn xem như cũ,
       retention 3 ngày hiện có giữ nguyên. */
    return send(res, 410, { error: 'Ảnh Ship lưu trên máy, không tải lên nữa.', code: 'SHIP_PHOTO_LOCAL_ONLY' });
    if (!dbConfigured('ship') && !emergencyActive('ship')) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const rawMime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const isRaw = ['image/jpeg', 'image/png', 'image/webp'].includes(rawMime);
    const b = isRaw ? { orderId: url.searchParams.get('orderId') || '', proof: url.searchParams.get('proof') === '1', capturedMs: url.searchParams.get('capturedMs') || '', clientPhotoId: url.searchParams.get('clientPhotoId') || '' } : await readBody(req);
    /* v2.201226.50: mốc chụp do máy Ship gửi (lúc bấm chụp/chọn
       ảnh). Kẹp trong cửa sổ giữ ảnh 7 ngày + lệch đồng hồ 5 phút;
       ngoài khoảng thì lấy giờ máy chủ, không tin mốc vô lí. */
    const capturedMsRaw = Number(b.capturedMs) || 0;
    const capturedMs = (capturedMsRaw > Date.now() - 8*86400000 && capturedMsRaw < Date.now() + 5*60000)
      ? Math.round(capturedMsRaw) : Date.now();
    const orderId = (b.orderId === '' || b.orderId === null || b.orderId === undefined) ? 0 : Number(b.orderId);
    if (!Number.isInteger(orderId) || orderId < 0) return send(res, 400, { error: 'Mã đơn không hợp lệ.' });
    const shopId = shipPosShopOf(user.id);
    let mime, buf;
    if (isRaw) {
      mime = rawMime;
      buf = await readRawBody(req, 3 * 1024 * 1024).catch(() => Buffer.alloc(0));
    } else {
      const m = String(b.dataUrl || '').match(/^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
      if (!m) return send(res, 400, { error: 'Ảnh không đúng định dạng.' });
      mime = m[1].toLowerCase();
      if (!['image/jpeg','image/png','image/webp'].includes(mime)) return send(res, 400, { error: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.' });
      buf = Buffer.from(m[2], 'base64');
    }
    if (!buf.length || buf.length > 2.5*1024*1024) return send(res, 400, { error: 'Ảnh rỗng hoặc quá lớn (tối đa 2,5MB).' });
    /* v23 khóa trùng theo id ảnh máy Ship (IndexedDB): lượt gửi lại
       sau timeout trả bản đã lưu, không tải Drive lần hai. */
    const clientPhotoId = String(b.clientPhotoId || '').trim().slice(0, 80);
    if (clientPhotoId) {
      const dup = shipLocal119.billPhotos.find(x => String(x.ship_id) === String(user.id) && x.client_photo_id === clientPhotoId);
      if (dup) return send(res, 200, { ok: true, already: true, id: Number(dup.id), orderId: Number(dup.pos_order_id), fileId: dup.file_id, url: dup.photo_url, createdMs: Number(dup.created_ms) || 0, capturedMs: Number(dup.captured_ms) || 0, proofConfirmed: false, proofPending: false });
    }
    /* v3.59 + v2.201226.8: ảnh từ thẻ Đơn của tôi (proof:true) là
       ảnh cầm hàng cho đơn giữ bằng nút. Chụp xong nút đã mở ngay
       qua proof-captured; lượt tải này chỉ gắn ảnh Drive vào claim/
       sổ sau — kể cả Ship đã xác nhận xong, claim đã xóa thì gắn
       vào dòng sổ đang chờ ảnh. Ảnh bill thường gắn đúng mã đơn
       đang giữ bằng nút và POS đã Chờ chuyển hàng cũng tính là ảnh
       bằng chứng; còn Đang đóng hàng thì chỉ lưu ảnh thường. */
    const proofRequested = b.proof === true;
    const claims0 = orderId ? await shipClaimReconcileActive(orderId) : shipPosClaims(); /* v190 claim tươi, không kẹt RAM */
    const claimKey = orderId ? shipPosClaimKey(shopId, orderId) : '';
    let held = claimKey ? (claims0[claimKey] || null) : null;
    if (held) { await shipClaimLegacyStage(held); await shipClaimRepairProof(held); }
    let reserveHeld = !!(held && shipClaimOwnedBy(held, user) && shipClaimMethod(held) === 'reserve');
    const waitingHeld = !!(held && shipClaimOwnedBy(held, user) && shipClaimMethod(held) === 'vandon-wait');
    /* v2.201226.8: ảnh tải nền có thể về sau khi Ship đã xác nhận
       (claim đã xóa) — dòng sổ giữ-bằng-nút đã chụp, chưa gắn ảnh
       là căn cứ nhận ảnh gắn sau, không làm mất ảnh. */
    let proofPendingRow = orderId ? shipLocal119.history.filter(r => Number(r.shop_id) === shopId
      && Number(r.pos_order_id) === orderId && String(r.ship_id) === String(user.id)
      && r.claim_method === 'reserve' && r.proof_photo_id == null && !r.proof_file_id
      && (r.proof_at || r.picked_at) && !r.unclaimed_at)
      .sort((a,b)=>Number(b.id)-Number(a.id))[0] || null : null;
    let proofCard = null, proofOffline = false;
    if (proofRequested && waitingHeld) {
      /* Ảnh tải tới trước tín hiệu proof-captured: ảnh đã chụp
         xong nên kích hoạt hố chờ ngay tại đây (ghi POS bằng key
         Ship), lỗi giữ nguyên hố chờ và không lưu ảnh mồ côi. */
      const activated = await shipVandonWaitActivate({ req, user, shopId, orderId, card: cachedShipPoolCard(shopId, orderId) || null, capturedAt: new Date(capturedMs).toISOString() });
      if (!activated || !activated.ok)
        return send(res, activated ? activated.status : 409, { error: activated ? activated.error : 'Đơn này bạn không đang giữ — không chụp ảnh bằng chứng xác nhận nhận hàng được.', code: activated ? activated.code : 'CLAIM_REQUIRED', orderId, claimMethod: 'vandon-wait', proofRequired: true });
      held = activated.claim;
      reserveHeld = true;
    }
    if (proofRequested) {
      if (!orderId || (held && !shipClaimOwnedBy(held, user))) return send(res, 409, { error: 'Đơn này bạn không đang giữ — không chụp ảnh bằng chứng xác nhận nhận hàng được.' });
      if (!reserveHeld && !proofPendingRow) return send(res, 409, { error: held ? 'Đơn quét trực tiếp không cần ảnh bằng chứng để mở nút thao tác.' : 'Đơn này bạn không đang giữ — không chụp ảnh bằng chứng xác nhận nhận hàng được.' });
    }
    if (reserveHeld && !shipClaimPicked(held)) {
      const apiKey = shipPosKeyOf(user.id);
      try {
        proofCard = cachedShipPoolCard(shopId, orderId) || (apiKey ? await fetchShipPosOrderVisible(apiKey, shopId, orderId) : null);
        if (!proofCard && held) proofCard = { id: orderId, status: Number(held.holdFromStatus) || POS_ST_WAITING, statusName: '', customer: '', phone: '', address: '', cod: null, items: [], internalNote: '', internalNoteKnown: false };
      } catch (e) {
        if (!isPosConnError(e)) return send(res, 400, { error: shipPosWriteErrMsg(e) });
        posDownMark();
        let snapStatus = null;
        try {
          await shipHistEnsureReady();
          const row = await shipHistActiveRow(shopId, orderId, user.id);
          if (row && row.pos_status !== null && row.pos_status !== undefined) snapStatus = Number(row.pos_status);
        } catch {}
        if (snapStatus === null && held.holdFromStatus !== null && held.holdFromStatus !== undefined) snapStatus = Number(held.holdFromStatus);
        if ([POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED].includes(snapStatus)) proofOffline = true;
        else return send(res, 409, { error: 'POS đang lỗi kết nối và app chưa xác nhận được Kho đã đóng xong — ảnh chưa được tính là bằng chứng, hãy bấm Thử lại khi POS thông.', code: 'PROOF_POS_DOWN' });
      }
      if (!proofOffline) {
        if (!proofCard) return send(res, 400, { error: 'Không tìm thấy đơn trên POS.', code: 'ORDER_NOT_FOUND', posStatus: null });
        if (![POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED].includes(Number(proofCard.status))) {
          return send(res, 409, { error: shipPosStatusMessage(proofCard.status), code: 'POS_WRONG_STATUS', posStatus: Number(proofCard.status), status: Number(proofCard.status), statusName: posStatusLabel(proofCard) });
        }
      }
    }
    const np = nowParts();
    const ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
    const name = `BILL-SHIP_${orderId || 'KHONG-MA'}_${np.year}${np.month}${np.day}-${np.hour}${np.minute}${np.second}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
    try {
      const folderId = await ensurePhotoFolderId('ship-bill');
      const up = await uploadToDrive({ name, mimeType: mime, buffer: buf, folderId });
      if (!up.id || !up.webViewLink) throw new Error('Drive không trả về thông tin file.');
      const createdMs = Date.now();
      const ins = { id: shipLocal119.billSeq++ };
      shipLocal119.billPhotos.unshift({ id: ins.id, shop_id: shopId, pos_order_id: orderId,
        ship_id: String(user.id), ship_name: user.name, file_id: up.id, photo_url: up.webViewLink,
        created_ms: createdMs, created_at_text: nowText(), captured_ms: capturedMs, client_photo_id: clientPhotoId });
      shipLocal119Prune();
      let proofConfirmed = false, pickedAt = held ? String(held.pickedAt || '') : String((proofPendingRow && proofPendingRow.picked_at) || '');
      const needsProofAttach = (reserveHeld || !!proofPendingRow)
        && !(held && (held.proofPhotoId != null || String(held.proofFileId || '')));
      if (needsProofAttach && (proofOffline || proofCard || shipClaimPicked(held) || proofPendingRow)) {
        /* Giữ giờ CHỤP gốc (proof-captured), không lấy giờ tải xong. */
        const proofAt = String((held && held.proofAt) || (proofPendingRow && proofPendingRow.proof_at) || pickedAt || new Date().toISOString());
        if (!pickedAt) pickedAt = proofAt;
        const claims = shipPosClaims();
        const cur = claims[claimKey];
        let histRow = null;
        if (cur && shipClaimOwnedBy(cur, user) && shipClaimMethod(cur) === 'reserve') {
          cur.claimMethod = 'reserve'; cur.pickedAt = pickedAt; cur.proofPhotoId = Number(ins.id); cur.proofFileId = String(up.id); cur.proofAt = proofAt;
          claims[claimKey] = cur;
          await shipPosClaimsSave(claims);
          held = cur;
          try {
            histRow = await shipHistRecordClaim({ shopId, orderId, shipId: user.id, shipName: user.name, at: cur.at, card: proofCard, holdFromStatus: cur.holdFromStatus, pickedAt, claimMethod: 'reserve', proofPhotoId: Number(ins.id), proofFileId: String(up.id), proofAt });
          } catch (e) { console.error('[ship-pos] ghi lịch sử ảnh bằng chứng lỗi:', e.message); }
        } else if (proofPendingRow) {
          /* Đã xác nhận xong, claim đã xóa: gắn thẳng vào dòng sổ. */
          try {
            histRow = await shipHistPatch(proofPendingRow.id, { picked_at: pickedAt, picked_date: isoToBkkDateKey(pickedAt), proof_photo_id: Number(ins.id), proof_file_id: String(up.id), proof_at: proofAt, proof_date: isoToBkkDateKey(proofAt) }) || proofPendingRow;
          } catch (e) { console.error('[ship-pos] gắn ảnh tải nền vào sổ lỗi:', e.message); }
        }
        /* v48: ảnh gắn xong chỉ báo Kho, không xếp hàng tự chuyển POS 2. */
        proofConfirmed = true;
        audit(req, user, 'Ship POS — ảnh bằng chứng đã gắn sau tải nền', `Đơn ${orderId} (shop ${shopId}): ${user.name} giữ bằng nút, ảnh bằng chứng #${ins.id} đã lưu Drive + gắn sổ (chụp lúc ${proofAt})${proofOffline ? ' · POS lỗi kết nối, chờ ghi POS' : ''}`);
        await shipNotifyKhoToShipped({ orderId, shipName: user.name, posStatus: proofCard ? Number(proofCard.status) : (held && held.holdFromStatus), action: 'chụp ảnh cầm hàng' });
        /* v18: dòng Ship đã ghi trực tiếp lúc giữ, gắn ảnh không ghi lại nền. */
      }
      audit(req, user, proofConfirmed ? 'Ship POS — chụp ảnh bằng chứng nhận hàng' : 'Ship POS — chụp ảnh bill backup', `${orderId ? 'Đơn ' + orderId : 'Không ghi mã đơn'} · ${name}`);
      return send(res, 200, { ok: true, id: Number(ins.id), orderId, fileId: up.id, url: up.webViewLink, createdMs, capturedMs, at: nowText(), folderKind: 'ship-bill', folderId, folderName: PHOTO_FOLDER_DEFS['ship-bill'].name, proofConfirmed, proofPending: false, picked: proofConfirmed || !!(held && shipClaimPicked(held)), pickedAt, holdStage: held ? shipClaimStage(held) : '', ...(held ? shipClaimPubFields(held) : {}) });
    } catch (e) { return send(res, 400, { error: 'Lưu ảnh bill thất bại: ' + e.message }); }
}
async function shipBillPhotosHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { SHIP_BILL_KEEP_DAYS, TZ, isAdmin, send, shipCodWindow, shipLocal119, shipLocal119Prune } = deps;
    if (!isAdmin(user) && user.dept !== 'ship') return send(res, 403, { error: 'Bạn không có quyền xem ảnh bill.' });
    const orderId = Number(url.searchParams.get('orderId')) || 0;
    shipLocal119Prune();
    const rows = shipLocal119.billPhotos.filter(r =>
      (isAdmin(user) || String(r.ship_id) === String(user.id))
      && (!orderId || Number(r.pos_order_id) === orderId)
      && (Number(r.captured_ms) || Number(r.created_ms) || 0) >= Date.now() - SHIP_BILL_KEEP_DAYS * 86400000)
      .sort((a,b)=>(Number(b.captured_ms)||Number(b.created_ms)||0)-(Number(a.captured_ms)||Number(a.created_ms)||0) || Number(b.id)-Number(a.id))
      .slice(0,500);
    return send(res, 200, { photos: rows.map(r => ({ id:Number(r.id), orderId:Number(r.pos_order_id), shipId:r.ship_id, shipName:r.ship_name, fileId:r.file_id, url:r.photo_url, createdMs:Number(r.created_ms) || 0, capturedMs:Number(r.captured_ms) || Number(r.created_ms) || 0, at:r.created_at_text, canDelete:isAdmin(user) })),
      window: shipCodWindow(), timezone: TZ }, { etag: true });
}
async function shipBillPhotoDeleteHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { isAdmin, readBody, send, shipLocal119 } = deps;
    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xóa được ảnh bill đã chụp.' });
    const b = await readBody(req); const id = Number(b.id);
    if (!Number.isInteger(id) || id <= 0) return send(res, 400, { error: 'Ảnh bill không hợp lệ.' });
    const i = shipLocal119.billPhotos.findIndex(r => Number(r.id) === id);
    if (i < 0) return send(res, 404, { error: 'Ảnh bill không còn tồn tại.' });
    const row = shipLocal119.billPhotos[i];
    shipLocal119.billPhotos.splice(i, 1); /* chỉ gỡ metadata RAM, không xóa Drive/Neon cũ */
    return send(res, 200, { ok: true, id, orderId: Number(row.pos_order_id) });
}
async function shipBillPhotoFileHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, isAdmin, send, sendDrivePhoto, shipLocal119 } = deps;
    const fileId = String(url.searchParams.get('fileId') || '').trim();
    const hit = shipLocal119.billPhotos.find(r => r.file_id === fileId);
    if (!hit) return send(res, 404, { error: 'Không tìm thấy ảnh bill.' });
    if (!(isAdmin(user) || String(hit.ship_id) === String(user.id) || canAct(user, 'vandon')))
      return send(res, 403, { error: 'Bạn không có quyền xem ảnh bill này.' });
    try { return await sendDrivePhoto(req, res, fileId, 'ảnh bill'); }
    catch (e) { return send(res, 400, { error: 'Không tải được ảnh bill từ Drive: ' + e.message }); }
}
async function shipReorderHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { isAdmin, readBody, send, shipClaimOwnedBy, shipPosClaims, shipPosClaimsSave, shipPosShopOf } = deps;
    if (isAdmin(user)) return send(res, 403, { error: 'Admin chỉ theo dõi, không sắp xếp thay ship.' });
    if (user.dept !== 'ship') return send(res, 403, { error: 'Chỉ tài khoản Giao hàng mới sắp xếp được đơn.' });
    const b = await readBody(req);
    const ids = Array.isArray(b.orderIds) ? b.orderIds.map(Number).filter(n => Number.isInteger(n) && n > 0) : [];
    const shopId = shipPosShopOf(user.id);
    const claims = shipPosClaims();
    const mine = Object.values(claims).filter(c => Number(c.shopId) === shopId && shipClaimOwnedBy(c, user))
      .sort((a, b2) => (Number(a.seq) || 0) - (Number(b2.seq) || 0) || String(a.at).localeCompare(String(b2.at)));
    const byId = new Map(mine.map(c => [Number(c.orderId), c]));
    const ordered = [];
    for (const id of ids) { const c = byId.get(id); if (c && !ordered.includes(c)) ordered.push(c); }
    for (const c of mine) if (!ordered.includes(c)) ordered.push(c);
    ordered.forEach((c, i) => { c.seq = i + 1; });
    await shipPosClaimsSave(claims);
    return send(res, 200, { ok: true, order: ordered.map(c => c.orderId) });
}
async function shipAdminConfirmSentHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, POS_ST_RECEIVED, POS_ST_SHIPPED, audit, cachedShipPoolCard, isAdmin, readBody, send, shipBackgroundOrders90, shipClaimDeleteOne, shipClaimResultGateLive, shipExistingOutcomeAny, shipHistOutcomeKeyOf, shipHistRecordConfirm, shipLocal119, shipConfirmedNoteBackground, shipOutcomeAcquire, shipOutcomeRemember, shipPartnerFeeBackground102, shipPosClaimKey, shipPosClaims, shipPosKeyOfPerson, shipPosWriteErrMsg, shipPosWriteStatusVerified, shipReconcileUpsert } = deps;
    if (!isAdmin(user) && user.dept !== 'vandon') return send(res, 403, { error: 'Chỉ Admin/Vận đơn mới xác nhận một loạt đơn Đã gửi hàng.' });
    const b = await readBody(req);
    const ids = [...new Set((Array.isArray(b.orderIds) ? b.orderIds : []).map(x => Number(String(x).replace(/\D/g, ''))).filter(n => /^\d{6}$/.test(String(n))))].slice(0, 100);
    if (!ids.length) return send(res, 400, { error: 'Chưa chọn đơn Đã gửi hàng nào để xác nhận.' });
    const shopId = POS_SHOP_VITOT;
    const claims = shipPosClaims();
    const done = [], skipped = [];
    await Promise.all(ids.map(async orderId => {
      const ocGuard = await shipOutcomeAcquire(shopId, orderId);
      if (ocGuard.duplicate) { skipped.push({ orderId, reason: 'Đang xử lí, thử lại.' }); return; }
      try {
        const doneAny = await shipExistingOutcomeAny(shopId, orderId);
        if (doneAny && shipHistOutcomeKeyOf(doneAny) === 'success') {
          await shipClaimDeleteOne(shopId, orderId).catch(() => {});
          done.push({ orderId, shipName: doneAny.ship_name, verified: true, recorded: true, already: true });
          return;
        }
        if (doneAny) { await shipClaimDeleteOne(shopId, orderId).catch(() => {}); skipped.push({ orderId, reason: 'đã có kết quả trong app' }); return; }
        const held = claims[shipPosClaimKey(shopId, orderId)] || null;
        let shipId = held ? String(held.shipId || '') : '', shipName = held ? String(held.shipName || '') : '';
        let card = null; /* v28: ghi sổ ngay, không đọc POS từng đơn */
        if (!shipId) {
          const row = shipLocal119.history.filter(r => Number(r.shop_id) === shopId
            && Number(r.pos_order_id) === orderId && !r.ship_confirmed_at && !r.unclaimed_at && !r.ended_at)
            .sort((a,b)=>Number(b.id)-Number(a.id))[0];
          if (row) { shipId = String(row.ship_id || ''); shipName = String(row.ship_name || ''); }
        }
        if (!shipId) { skipped.push({ orderId, reason: 'chưa có Ship giữ đơn' }); return; }
        if (!shipPosKeyOfPerson(shipId, shipName)) { skipped.push({ orderId, reason: 'Chưa có Key POS, liên hệ quản lí.', code: 'SHIP_POS_KEY_REQUIRED' }); return; }
        const gate = await shipClaimResultGateLive(held || { shipId, shipName }, { apiKey: shipPosKeyOfPerson(shipId, shipName), shopId, orderId, user: { id: shipId, name: shipName } });
        if (gate) { skipped.push({ orderId, reason: gate.error, code: gate.code, posStatus: gate.posStatus }); return; }
        card = (held && held.__posCard72) || cachedShipPoolCard(shopId, orderId) || shipBackgroundOrders90.get(orderId) || { id: orderId, status: POS_ST_SHIPPED };
        const shipApiKey = shipPosKeyOfPerson(shipId, shipName);
        const wr = await shipPosWriteStatusVerified(shipApiKey, shopId, orderId, POS_ST_RECEIVED, shipId, shipName);
        /* v102 ghi partner_fee song song ngay, không chờ sổ Neon. */
        shipPartnerFeeBackground102({ shipId, shipName, apiKey:shipApiKey, shopId, orderId, card:wr.backCard || card });
        const at = new Date().toISOString();
        if (wr.verified) shipConfirmedNoteBackground({ shipId, shipName, shopId, orderId, confirmedAt: at });
        const [row] = await Promise.all([
          shipHistRecordConfirm({ shopId, orderId, shipId, shipName, at, card: wr.backCard || card, heldClaim: held, geo: null }),
          shipClaimDeleteOne(shopId, orderId).catch(() => {})
        ]);
        shipOutcomeRemember(shopId, orderId, shipId);
        if (row) await shipReconcileUpsert(row, POS_ST_RECEIVED).catch(() => {});
        /* v102 phí đã chạy song song từ lúc POS Đã nhận. */
        delete claims[shipPosClaimKey(shopId, orderId)];
        audit(req, user, 'Ship POS — Admin xác nhận một loạt Đã gửi hàng', `Đơn ${orderId} (shop ${shopId}): ${shipName} Đã nhận, June/Admin xác nhận loạt · POS đã Đã nhận trực tiếp bằng Key Ship`);
        done.push({ orderId, shipName, verified: true, recorded: true, posPending: false });
      } catch (e) {
        skipped.push({ orderId, reason: shipPosWriteErrMsg(e).slice(0, 240) });
      } finally { ocGuard.release(); }
    }));
    return send(res, 200, { ok: true, done, skipped, doneCount: done.length, skippedCount: skipped.length });
}
async function shipConfirmHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_STATUS_LABELS, POS_ST_RECEIVED, POS_ST_SHIPPED, audit, cachedShipPoolCard, fmtClaimTime, https, isAdmin, isPosConnError, posDownClear, posDownMark, readBody, send, shipClaimDeleteOne, shipClaimOwnedBy, shipClaimResultGateLive, shipDeliveriesList, shipExistingOutcomeFast100, shipGeoSanitize, shipHistNum, shipHistOutcomeKeyOf, shipOutcomeAcquire, shipOutcomeRemember, shipOutcomeRemembered, shipPartnerFeeBackground102, shipPosClaimKey, shipPosClaims, shipPosKeyForShip113, shipPosShopOf, shipPosWriteErrMsg, shipPosWriteStatusVerified, shipReceivedLedgerBackground100, shipSync117Enqueue } = deps;
    if (isAdmin(user)) return send(res, 403, { error: 'Admin chỉ theo dõi, không xác nhận thay ship.' });
    if (user.dept !== 'ship') return send(res, 403, { error: 'Chỉ tài khoản Giao hàng mới xác nhận được đơn.' });
    const apiKey = shipPosKeyForShip113(user.id, user.name); /* v113 key chung dự phòng */
    if (!apiKey) return send(res, 403, { error: 'Chưa có Key POS, liên hệ quản lí.', code: 'SHIP_POS_KEY_REQUIRED' }); /* v48 A1 */
    /* v2.201226.25 June: chỉ cần ghi nhận đơn Ship đã xác nhận để
       đối soát COD/phí ship — thiếu Key POS riêng KHÔNG chặn ghi
       nhận nữa (trước đây chặn 400 ngay đầu, đơn giữ nhiều mà
       không xác nhận/không ghi nhận được). Thiếu key thì ghi sổ
       + hàng chờ ghi POS bằng key đồng bộ ở dưới. */
    const b = await readBody(req);
    const orderId = Number(b.orderId);
    if (!Number.isInteger(orderId) || orderId <= 0) return send(res, 400, { error: 'Mã đơn không hợp lệ.' });
    /* v18: bỏ buttonShown — máy chủ đọc POS thật, chỉ POS 2 mới ghi kết quả. */
    /* .07 (v2.041226.07, June chốt 19:30 04/12): BỎ HẲN chốt ảnh giao
       hàng của .52 ở luồng này — ship chỉ quét nhận đơn → đi giao →
       xác nhận, KHÔNG chụp ảnh nữa; thiếu ảnh KHÔNG còn là lý do chặn
       xác nhận. Ref ảnh client gửi kèm (bản app cũ còn chạy) vẫn được
       ghi vào bản ghi giao hàng nếu hợp lệ để không mất dấu vết cũ.
       (Endpoint tải ảnh ship-pos đã gỡ ở .22; hạ tầng Drive không đụng.) */
    const photoFileId = String(b.photoFileId || '').trim();
    const photoUrl = String(b.photoUrl || '').trim();
    const photoRef = photoFileId && photoFileId.length <= 200 && /^https:\/\/(drive|docs)\.google\.com\//.test(photoUrl)
      ? { fileId: photoFileId, url: photoUrl } : null;
    /* .26: điểm vị trí lúc xác nhận Đã nhận (trường geo) — chuẩn hoá
       an toàn, sai/thiếu không bao giờ chặn xác nhận. */
    const geo = shipGeoSanitize(b.geo);
    /* ID cửa hàng của CHÍNH ship đang đăng nhập (.51) — client không gửi. */
    const shopId = shipPosShopOf(user.id);
    /* v185: khóa kết quả theo đơn + một đơn một kết quả. */
    const ocGuard = await shipOutcomeAcquire(shopId, orderId);
    if (ocGuard.duplicate) return send(res, 409, { error: 'Đang xử lí, thử lại.', code: 'SHIP_ACTION_IN_PROGRESS' });
    if (res && typeof res.once === 'function') { res.once('finish', ocGuard.release); res.once('close', ocGuard.release); } else ocGuard.release();
    {
      const doneAny = await shipExistingOutcomeFast100(shopId, orderId);
      if (doneAny && shipHistOutcomeKeyOf(doneAny) === 'success') {
        shipOutcomeRemember(shopId, orderId, user.id);
        /* v102 bấm lại kích hoạt ghi partner_fee nếu còn thiếu. */
        shipPartnerFeeBackground102({ shipId:user.id, shipName:user.name, apiKey, shopId, orderId,
          card:{ shippingFee:shipHistNum(doneAny.shipping_fee), partnerFee:shipHistNum(doneAny.partner_fee) }, row:doneAny });
        shipClaimDeleteOne(shopId, orderId).catch(() => {}); /* v100 nền */
        return send(res, 200, { ok: true, orderId, already: true, verified: { status: POS_ST_RECEIVED, statusName: POS_STATUS_LABELS[POS_ST_RECEIVED] || '' } });
      }
      if (doneAny) return send(res, 409, { error: 'Đơn này đã có kết quả trong app — một đơn chỉ một kết quả, báo Vận đơn nếu bấm nhầm.' });
    }
    /* CHỐT CLAIM (.52): đơn đang bị ship KHÁC giữ → chặn, báo tên ship
       đó. Đơn do mình giữ hoặc chưa ai giữ → qua (chưa ai giữ = nhận
       ngầm rồi xác nhận luôn). */
    const claims = shipPosClaims();
    const claimKey = shipPosClaimKey(shopId, orderId);
    const held = claims[claimKey];
    if (held && !shipClaimOwnedBy(held, user)) {
      audit(req, user, 'Ship POS — xác nhận bị chặn', `Đơn ${orderId} (shop ${shopId}): đang do ship ${held.shipName} giữ (nhận lúc ${held.at})`);
      return send(res, 409, {
        error: `Đơn này ship ${held.shipName} đã nhận lúc ${fmtClaimTime(held.at)} — bạn không xác nhận thay được.`,
        holder: { id: held.shipId, name: held.shipName, at: held.at }
      });
    }
    if (!held && shipOutcomeRemembered(shopId, orderId)) {
      shipPartnerFeeBackground102({ shipId:user.id, shipName:user.name, apiKey, shopId, orderId,
        card:{ shippingFee:b.shippingFee == null ? null : Number(b.shippingFee),
          partnerFee:b.partnerFee == null ? null : Number(b.partnerFee) } });
      return send(res, 200, { ok: true, orderId, already: true, verified: { status: POS_ST_RECEIVED, statusName: POS_STATUS_LABELS[POS_ST_RECEIVED] || '' }, wallet: { countedOnce: true } });
    }
    {
      const gateHeld = held || { shipId: user.id, shipName: user.name };
      const gate = await shipClaimResultGateLive(gateHeld, { apiKey, shopId, orderId, user, knownStatus: b.posStatusCode });
      if (gate) {
        /* v100 POS đã Đã nhận (lượt trước timeout/restart): trả
           already ngay và kích hoạt ghi sổ nền idempotent. */
        if (Number(gate.posStatus) === POS_ST_RECEIVED && held) {
          const card100 = gate.card || (held && held.__posCard72) || cachedShipPoolCard(shopId, orderId)
            || { id:orderId, code:String(orderId), status:POS_ST_RECEIVED,
              cod:b.cod == null ? null : Number(b.cod),
              shippingFee:b.shippingFee == null ? null : Number(b.shippingFee),
              partnerFee:b.partnerFee == null ? null : Number(b.partnerFee), items:[] };
          delete claims[claimKey];
          shipOutcomeRemember(shopId, orderId, user.id);
          shipReceivedLedgerBackground100({ shopId, orderId, shipId:user.id, shipName:user.name,
            apiKey, confirmedAt:new Date().toISOString(), card:card100, heldClaim:held, geo, photoRef });
          return send(res, 200, { ok: true, orderId, already: true, ledgerPending:true,
            verified: { status: POS_ST_RECEIVED, statusName: POS_STATUS_LABELS[POS_ST_RECEIVED] || '' } });
        }
        return send(res, gate.status, { error: gate.error, code: gate.code, posStatus: gate.posStatus });
      }
    }
    /* v18 June bỏ hàng chờ: Đã nhận ghi POS trực tiếp trong lượt bấm; lỗi 502 mở nút bấm lại. */
    /* .15: backfill sổ lịch sử TRƯỚC khi claim bị xoá/bản ghi giao
       được ghi, để lượt claim hiện tại thành dòng lịch sử rồi confirm
       cập nhật đúng dòng đó. Best-effort — lỗi không chặn xác nhận. */
    try {
      /* v2.201226.5 June chốt 2 hình thức: quét trực tiếp ở Chờ
         chuyển hàng (9) mở 4 nút ngay; Giữ đơn chụp/lưu ảnh xong
         mới mở. Xác nhận ghi thẳng POS từ 9 hoặc Đã gửi hàng (2). */
      /* v25: cổng trên đã chứng minh đơn ở Đã gửi hàng (2) từ
         lượt quét 8/9/2/snapshot; không đọc lẻ trạng thái khác.
         Thẻ snapshot dùng cho sổ/ví, ghi POS thẳng key Ship. */
      const cachedCard = (held && held.__posCard72) || cachedShipPoolCard(shopId, orderId);
      /* v100 không đọc Neon trước POS; thẻ nền/body đủ cho ví,
         sổ nền tự bổ sung snapshot khi ghi. */
      let cur = cachedCard || { id: orderId, code: String(orderId), status: POS_ST_SHIPPED,
        statusName: POS_STATUS_LABELS[POS_ST_SHIPPED], customer: '', phone: '', address: '',
        cod: b.cod == null ? null : Number(b.cod),
        shippingFee: b.shippingFee == null ? null : Number(b.shippingFee),
        partnerFee: b.partnerFee == null ? null : Number(b.partnerFee), items: [] };
      const fromStatus = POS_ST_SHIPPED;
      /* .38 Đ5 — CONFIRM IDEMPOTENT: đơn đã ở ĐÃ NHẬN (3) và chính
         ship này là người đã xác nhận trước đó (sổ lịch sử có dòng
         ship_confirmed, hoặc sổ giao hàng còn bản ghi của lượt đó)
         → lượt bấm lại (đáp cũ bị mất, ship ấn lại) trả THÀNH CÔNG
         kèm already:true, dọn claim còn sót nếu có, KHÔNG ghi lại
         bản ghi giao/lịch sử lần hai. Đơn do người khác xác nhận
         (Vận đơn thao tác trên POS, ship khác…) rơi xuống nhánh
         lỗi trạng thái như cũ. */
      if (!held) return send(res, 409, { error: 'Đơn chưa được bạn giữ — giữ đơn trước khi xác nhận.' });
      const wr = await shipPosWriteStatusVerified(apiKey, shopId, orderId, POS_ST_RECEIVED, user.id, user.name);
      let verified = wr.verified, backCard = wr.backCard;
      if (!verified) {
        /* v117: POS chưa xác nhận thì vào hàng đợi bền CHỜ ĐỒNG BỘ,
           không báo POS đã cập nhật, phí chưa ghi tới khi POS Đã nhận. */
        const q117 = await shipSync117Enqueue({ kind:'confirm-received', shopId, orderId, shipId:user.id, shipName:user.name,
          method:'ĐÃ NHẬN', eventAt:new Date().toISOString(),
          payload:{ card:cur, heldClaim:held || null, geo, photoRef } });
        if (q117) return send(res, 200, { ok:true, orderId, verified:null, ledgerPending:true,
          posSyncStatus:'CHỜ ĐỒNG BỘ', message:'CHỜ ĐỒNG BỘ POS',
          wallet:{ cod:cur.cod ?? null, partnerFee:cur.partnerFee ?? null, countedOnce:true } });
        return send(res, 409, { error: 'Chưa ghi được kết quả, thử lại.', code: 'POS_WRITE_UNVERIFIED', posStatus: POS_ST_SHIPPED });
      }
      /* POS đã ghi nhận → GIỜ mới: xoá claim (nếu có) + ghi bản ghi
         giao hàng kèm ref ảnh. POS lỗi ở các bước trên thì KHÔNG ghi
         gì cả và claim giữ nguyên (nhánh catch lo audit thất bại). */
      if (claims[claimKey]) delete claims[claimKey];
      const confirmedAt = new Date().toISOString();
      const deliveries = shipDeliveriesList();
      if (!deliveries.some(d => Number(d.orderId) === orderId && Number(d.shopId) === shopId))
        deliveries.unshift({ orderId, shopId, shipId: user.id, shipName: user.name, photoFileId: photoRef ? photoRef.fileId : '', photoLink: photoRef ? photoRef.url : '', at: confirmedAt, fromStatus });
      if (deliveries.length > 200) deliveries.length = 200;
      /* v100 POS xong trả ngay; Neon/sổ/đối soát/phí nền
         idempotent, không để điện thoại chờ 20 giây. */
      shipOutcomeRemember(shopId, orderId, user.id);
      shipReceivedLedgerBackground100({ shopId, orderId, shipId:user.id, shipName:user.name,
        apiKey, confirmedAt, card:backCard || cur, heldClaim:held || null, geo, photoRef });
      const confRow = null;
      const ledgerPending = true;
      posDownClear();
      audit(req, user, 'Ship POS — xác nhận đã nhận', `Đơn ${orderId} (shop ${shopId}): trạng thái ${fromStatus} → Đã nhận (${POS_ST_RECEIVED}) · một lần gọi POS · người bấm trong app: ${user.name} · POS ghi bằng key POS riêng của ship${photoRef ? ' · Ảnh giao hàng: ' + photoRef.url : ''}`);
      /* v23 ví COD một lần: khóa kết quả theo đơn + sổ dedupe +
         đối soát upsert theo mã đơn; đáp tách rõ COD thu hộ và
         phí ship, không trừ phí vào COD. */
      return send(res, 200, { ok: true, orderId, verified, ledgerPending, message: '', /* v100 sổ nền */
        wallet: { cod: confRow && confRow.cod !== null && confRow.cod !== undefined ? Number(confRow.cod) : (cur.cod ?? null),
          partnerFee: confRow && confRow.partner_fee !== null && confRow.partner_fee !== undefined ? Number(confRow.partner_fee) : (cur.partnerFee ?? null),
          countedOnce: true } });
    } catch (e) {
      /* v117: lỗi kết nối POS khi Đã nhận → hàng đợi bền CHỜ ĐỒNG BỘ. */
      if (isPosConnError(e)) {
        posDownMark();
        const q117 = await shipSync117Enqueue({ kind:'confirm-received', shopId, orderId, shipId:user.id, shipName:user.name,
          method:'ĐÃ NHẬN', eventAt:new Date().toISOString(), payload:{ geo, photoRef } }).catch(() => null);
        audit(req, user, 'Ship POS — xác nhận chờ đồng bộ POS', `Đơn ${orderId}: ${e.message}`);
        if (q117) return send(res, 200, { ok:true, orderId, verified:null, ledgerPending:true,
          posSyncStatus:'CHỜ ĐỒNG BỘ', message:'CHỜ ĐỒNG BỘ POS', wallet:{ countedOnce:true } });
        return send(res, 502, { error: shipPosWriteErrMsg(e), code: 'POS_WRITE_FAILED' });
      }
      /* NHAT_KY giữ chi tiết lỗi gốc của Pancake; ship chỉ thấy bản dịch
         thân thiện (shipPosErrMsg) — không lộ JSON thô (.51). */
      audit(req, user, 'Ship POS — xác nhận thất bại', `Đơn ${orderId}: ${e.message}`);
      return send(res, 400, { error: shipPosWriteErrMsg(e) });
    }
}
async function shipOutcomeHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_STATUS_LABELS, POS_ST_CANCELED, POS_ST_SHIPPED, audit, cachedShipPoolCard, claims0Cleanup, fmtClaimTime, isAdmin, posDownClear, posFullPhone, readBody, send, shipClaimDeleteOne, shipClaimOwnedBy, shipClaimResultGateLive, shipExistingOutcomeAny, shipGeoSanitize, shipHistActiveRow, shipHistEffectiveCod, shipHistNum, shipHistOutcomeKeyOf, shipHistPatch, shipHistRecordOutcome, shipNotifyVandonOutcome, shipOutcomeAcquire, shipOutcomeRemember, shipPosAppendNoteLine, shipPosClaimKey, shipPosClaims, shipPosKeyForShip113, shipPosOrderWriteLock, shipPosShopOf, shipReconcileUpsert } = deps;
    if (isAdmin(user)) return send(res, 403, { error: 'Admin chỉ theo dõi, không đặt kết quả thay ship.' });
    if (user.dept !== 'ship') return send(res, 403, { error: 'Chỉ tài khoản Giao hàng mới đặt được kết quả đơn.' });
    const apiKey = shipPosKeyForShip113(user.id, user.name); /* v113 key chung dự phòng */
    if (!apiKey) return send(res, 403, { error: 'Chưa có Key POS, liên hệ quản lí.', code: 'SHIP_POS_KEY_REQUIRED' }); /* v48 A1 */
    const b = await readBody(req);
    const orderId = Number(b.orderId);
    if (!Number.isInteger(orderId) || orderId <= 0) return send(res, 400, { error: 'Mã đơn không hợp lệ.' });
    /* v18: bỏ buttonShown — máy chủ đọc POS thật, chỉ POS 2 mới ghi kết quả. */
    const OUTCOMES = {
      cancel: { status: POS_ST_CANCELED, label: 'Hủy', from: [POS_ST_SHIPPED] },
      return: { status: 5, label: 'Hoàn', from: [POS_ST_SHIPPED] },
      partial: { status: 15, label: 'Hoàn 1 phần', from: [POS_ST_SHIPPED] }
    };
    const oc = OUTCOMES[String(b.outcome || '')];
    if (!oc) return send(res, 400, { error: 'Kết quả không hợp lệ — chỉ nhận Hủy, Hoàn hoặc Hoàn 1 phần.' });
    /* .20 bổ sung (June chốt): HỦY và HOÀN toàn bộ BẮT BUỘC có lý do
       (client đã ép nhập ở hộp xác nhận, server kiểm tra lại — thiếu
       lý do thì từ chối, chưa đụng gì tới POS/claim). .35 (June chốt
       theo SOP-GH-VITOT-01 lần ban hành 02): HOÀN 1 PHẦN cũng bắt
       buộc lý do như HỦY/HOÀN — cả 3 kết quả thiếu lý do đều 400
       trước khi đụng tới POS/claim; lý do lưu vào end_reason của sổ
       lịch sử + audit qua shipHistRecordOutcome như HỦY/HOÀN. */
    let reason = String(b.reason || '').trim().slice(0, 500);
    if (String(b.outcome) === 'partial' && b.codCollected != null && Number(b.codCollected) >= 0)
      reason = (reason + ' · COD đã thu một phần: ' + Number(b.codCollected).toLocaleString('vi-VN') + 'đ').slice(0, 500);
    if (!reason) {
      return send(res, 400, { error: String(b.outcome) === 'partial' ? 'Phải nhập LÝ DO hoàn 1 phần.' : `Đặt kết quả "${oc.label}" phải nhập lý do.` });
    }
    /* .26: điểm vị trí lúc đặt kết quả (trường geo) — chuẩn hoá an
       toàn, sai/thiếu không bao giờ chặn thao tác. */
    const geo = shipGeoSanitize(b.geo);
    const shopId = shipPosShopOf(user.id);
    /* v185: khóa kết quả theo đơn + một đơn một kết quả. */
    const ocGuard = await shipOutcomeAcquire(shopId, orderId);
    if (ocGuard.duplicate) return send(res, 409, { error: 'Đang xử lí, thử lại.', code: 'SHIP_ACTION_IN_PROGRESS' });
    if (res && typeof res.once === 'function') { res.once('finish', ocGuard.release); res.once('close', ocGuard.release); } else ocGuard.release();
    {
      const doneAny = await shipExistingOutcomeAny(shopId, orderId);
      const wantKey = { 6: 'cancelled', 5: 'returned', 15: 'partial' }[oc.status] || '';
      if (doneAny && shipHistOutcomeKeyOf(doneAny) === wantKey) {
        await claims0Cleanup(shopId, orderId);
        /* v18: bấm lại ghi nốt dòng lý do trực tiếp nếu lượt trước chưa ghi được. */
        const line0 = `${oc.label}: ${reason} - Ship ${user.name}`;
        let note0 = { status: 'failed', error: '' };
        try { note0 = await shipPosOrderWriteLock(shopId, orderId, () => shipPosAppendNoteLine({ shipId: user.id, shipName: user.name, shopId, orderId, line: line0 }), { kind: 'write' }); }
        catch (e) { note0 = { status: 'failed', error: e.message }; }
        if (!note0 || note0.status !== 'ok')
        return send(res, 502, { error: 'Chưa ghi được POS, thử lại sau.', code: 'POS_WRITE_FAILED' });
        return send(res, 200, { ok: true, orderId, outcome: String(b.outcome), status: oc.status, already: true, posQueue: 'pending-vandon', noteStatus: 'ok', verified: null });
      }
      if (doneAny) return send(res, 409, { error: 'Đơn này đã có kết quả trong app — một đơn chỉ một kết quả, báo Vận đơn nếu bấm nhầm.' });
    }
    const claims = shipPosClaims();
    const claimKey = shipPosClaimKey(shopId, orderId);
    const held = claims[claimKey];
    if (held && !shipClaimOwnedBy(held, user)) {
      audit(req, user, 'Ship POS — đặt kết quả bị chặn', `Đơn ${orderId} (shop ${shopId}): đang do ship ${held.shipName} giữ (nhận lúc ${held.at})`);
      return send(res, 409, {
        error: `Đơn này ship ${held.shipName} đã nhận lúc ${fmtClaimTime(held.at)} — bạn không đặt kết quả thay được.`,
        holder: { id: held.shipId, name: held.shipName, at: held.at }
      });
    }
    {
      const gate = await shipClaimResultGateLive(held || { shipId: user.id, shipName: user.name }, { apiKey, shopId, orderId, user, knownStatus: b.posStatusCode });
      if (gate) return send(res, gate.status, { error: gate.error, code: gate.code, posStatus: gate.posStatus });
    }
    if (!held) return send(res, 409, { error: 'Đơn chưa được bạn quét xác nhận nhận hàng — hãy quét mã trên gói trước khi đặt kết quả.' });
    /* v18 June bỏ hàng chờ + chốt C: Ship ghi lý do vào ghi chú
       POS trực tiếp bằng Key Ship riêng; lỗi → 502 không ghi kết
       quả/ví, claim giữ nguyên. Thành công mới ghi sổ/ví/đối soát
       + báo Vận đơn; dấu pending-vandon là việc Vận đơn xử lí
       trạng thái POS, không phải hàng chờ ghi bù của Ship. */
    /* v25: cổng trên đã chứng minh Đã gửi hàng (2) từ quét
       8/9/2/snapshot; không đọc lẻ trạng thái khác. */
    const cachedCard = (held && held.__posCard72) || cachedShipPoolCard(shopId, orderId);
    const activeRow = cachedCard ? null : await shipHistActiveRow(shopId, orderId, user.id).catch(() => null);
    let cur = cachedCard || { id: orderId, code: String(orderId), status: POS_ST_SHIPPED,
      statusName: POS_STATUS_LABELS[POS_ST_SHIPPED], customer: activeRow ? String(activeRow.customer_name || '') : '',
      phone: activeRow ? posFullPhone(activeRow.customer_phone) : '', address: activeRow ? String(activeRow.address || '') : '',
      cod: activeRow ? shipHistEffectiveCod(activeRow) : null,
      shippingFee: activeRow ? shipHistNum(activeRow.shipping_fee) : null,
      partnerFee: activeRow ? shipHistNum(activeRow.partner_fee) : null, items: [] };
    const line = `${oc.label}: ${reason} - Ship ${user.name}`;
    let noteResult = { status: 'failed', error: '' };
    try { noteResult = await shipPosOrderWriteLock(shopId, orderId, () => shipPosAppendNoteLine({ shipId: user.id, shipName: user.name, shopId, orderId, line }), { kind: 'write' }); }
    catch (e) { noteResult = { status: 'failed', error: e.message }; }
    if (!noteResult || noteResult.status !== 'ok') {
      audit(req, user, 'Ship POS — báo Hủy/Hoàn chưa ghi được lý do POS', `Đơn ${orderId} (shop ${shopId}): ${oc.label} · ${reason} · ghi chú POS lỗi (${(noteResult && noteResult.error) || ''}) — chưa ghi kết quả, claim giữ nguyên`);
      return send(res, 502, { error: 'Chưa ghi được POS, thử lại sau.', code: 'POS_WRITE_FAILED' });
    }
    const at = new Date().toISOString();
    let ocRow = null, ledgerPending = false;
    try { ocRow = await shipHistRecordOutcome({ shopId, orderId, shipId: user.id, shipName: user.name, at, card: cur, targetStatus: oc.status, heldClaim: held, reason, geo }); }
    catch { ledgerPending = true; }
    if (!ocRow) ledgerPending = true;
    delete claims[claimKey];
    const tailJobs = [shipClaimDeleteOne(shopId, orderId), shipNotifyVandonOutcome({ orderId, shipName: user.name, label: oc.label, reason })];
    if (ocRow) tailJobs.push(
      shipHistPatch(ocRow.id, { pos_queue_status: 'pending-vandon', pos_queue_outcome_status: oc.status,
        pos_queue_outcome_reason: reason.slice(0, 500), pos_queue_outcome_at: at,
        cod_collected: b.codCollected == null || !Number.isFinite(Number(b.codCollected)) ? null : Math.max(0, Number(b.codCollected)),
        pos_queue_at: at, pos_queue_next_at: '', pos_queue_last_error: '' }),
      shipReconcileUpsert(ocRow, oc.status));
    const tail = await Promise.allSettled(tailJobs);
    if (tail.some(j => j.status === 'rejected')) ledgerPending = true;
    shipOutcomeRemember(shopId, orderId, user.id);
    posDownClear();
    audit(req, user, 'Ship POS — báo Hủy/Hoàn, chờ Vận đơn xử lí POS', `Đơn ${orderId} (shop ${shopId}): ${oc.label} · ${reason} · đã ghi dòng lý do vào ghi chú POS trực tiếp bằng Key Ship · POS giữ Đã gửi hàng chờ Vận đơn xử lí trạng thái`);
    return send(res, 200, { ok: true, orderId, outcome: String(b.outcome), status: oc.status, posQueue: 'pending-vandon', noteStatus: 'ok', verified: null, ledgerPending, message: ledgerPending ? 'Đã ghi POS, chưa lưu đủ sổ — thử lại.' : '' });
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, FROZEN_LEGACY_ROUTES, createHandlers, shipLagSampleHandler, shipMyTodayHandler, shipCodReconHandler, shipCodDepositsHandler, shipCodDepositHandler, shipMyStatsHandler, shipHoldersHandler, shipPosNoteHandler, shipOrdersHandler, shipClaimHandler, shipUnclaimHandler, shipProofCapturedHandler, shipBillPhotoHandler, shipBillPhotosHandler, shipBillPhotoDeleteHandler, shipBillPhotoFileHandler, shipReorderHandler, shipAdminConfirmSentHandler, shipConfirmHandler, shipOutcomeHandler };

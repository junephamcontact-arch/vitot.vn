'use strict';
/* Handler Vận đơn thật (đọc + gán/gỡ/claim) chuyển vào module
   24/12/2026 theo phê duyệt June: gán thẳng hố Ship, ghi tên Ship POS
   + kiểm chứng, thông báo người gán giữ nguyên nghiệp vụ. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/ship-pos/orders', '/api/ship-home/dvvc/orders']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'vandon.ships', method: 'GET', path: '/api/vandon/ships', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.ship-lag', method: 'GET', path: '/api/vandon/ship-lag', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonPoolHandler', method: 'GET', path: '/api/vandon/pool', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonAssignHandler', method: 'POST', path: '/api/vandon/assign', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonDeleteTestPreviewHandler', method: 'GET', path: '/api/vandon/delete-test-data/preview', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonDeleteTestHandler', method: 'POST', path: '/api/vandon/delete-test-data', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonOverviewHandler', method: 'GET', path: '/api/vandon/overview', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonPosQueueHandler', method: 'GET', path: '/api/vandon/pos-queue', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonPosQueueResolveHandler', method: 'POST', path: '/api/vandon/pos-queue/resolve', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonDetailHandler', method: 'GET', path: '/api/vandon/detail', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonExportSheetHandler', method: 'POST', path: '/api/vandon/export-sheet', phase: 'post-auth' }),
  Object.freeze({ id: 'vandon.vandonConfirmHandler', method: 'POST', path: '/api/ship-history/vandon-confirm', phase: 'post-auth' })
]);
const FROZEN_LEGACY_ROUTES = Object.freeze([]); /* handler thật đã chuyển vào module 24/12/2026, không còn route đóng băng legacy */
function vandonShipsHandler(deps, ctx) {
  if (!deps.isAdmin(ctx.user) && !deps.canAct(ctx.user, 'vandon')) return deps.send(ctx.res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền điều phối.' });
  const ships = deps.state.staff.filter(x => x.active && x.dept === 'ship')
    .map(x => ({ id: x.id, name: x.name, hasPosKey: !!deps.shipPosKeyOfPerson(x.id, x.name) }));
  return deps.send(ctx.res, 200, { ok: true, ships });
}
function vandonShipLagHandler(deps, ctx) {
  if (!deps.canAct(ctx.user, 'vandon') && !deps.isAdmin(ctx.user)) return deps.send(ctx.res, 403, { error: 'Chỉ Vận đơn/Admin xem đo lag Ship.' });
  const out = {};
  for (const [action, list] of Object.entries(deps.shipLagSamples)) {
    const sorted = list.map(x => x.ms).sort((a, b2) => a - b2);
    out[action] = { count: list.length,
      medianMs: sorted.length ? sorted[Math.floor(sorted.length / 2)] : null,
      lastMs: list.length ? list[list.length - 1].ms : null,
      lastAt: list.length ? new Date(list[list.length - 1].at).toISOString() : '',
      failCount: list.filter(x => !x.ok).length };
  }
  return deps.send(ctx.res, 200, { ok: true, lag: out });
}
function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => vandonShipsHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => vandonShipLagHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[2], handle: ctx => vandonPoolHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[3], handle: ctx => vandonAssignHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[4], handle: ctx => vandonDeleteTestPreviewHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[5], handle: ctx => vandonDeleteTestHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[6], handle: ctx => vandonOverviewHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[7], handle: ctx => vandonPosQueueHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[8], handle: ctx => vandonPosQueueResolveHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[9], handle: ctx => vandonDetailHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[10], handle: ctx => vandonExportSheetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[11], handle: ctx => vandonConfirmHandler(deps, ctx) })
  ]);
}

/* Handler thật trích nguyên văn từ legacy api() (cấu trúc mới
   24/12/2026): giữ nguyên nghiệp vụ/API/thứ tự gate, dependency
   tiêm từ legacy, không đổi database/giao diện. */
function makeVandonAssignRollback108(deps) {
  const { shipPosClearShipNote, shipPosErrMsg, shipUnclaimRemember, shipClaimDeleteOne } = deps;
  async function vandonAssignRollback108({ shopId, orderId, ship, actorKey, at }) {
    let cleared = null, clearError = '';
    try { cleared = await shipPosClearShipNote({ shipId: ship.id, shipName: ship.name, shopId, orderId, actorKey, vandonCancel: true }); }
    catch (e) { clearError = shipPosErrMsg(e).slice(0, 200); }
    const clearVerified = !!(cleared && cleared.verified);
    if (clearVerified) shipUnclaimRemember(shopId, orderId, ship.id);
    let deleteError = '';
    try { await shipClaimDeleteOne(shopId, orderId, { claimedAt: at }); }
    catch (e) { deleteError = shipPosErrMsg(e).slice(0, 200); }
    return { clearVerified, clearError: clearError || (cleared && cleared.error) || '', deleteError, rolledBack: !deleteError };
  }
  return vandonAssignRollback108;
}
async function vandonPoolHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, POS_STATUS_LABELS, POS_ST_PACKING, POS_ST_WAITING, enrichShipPoolCards, fetchShipPackingOrdersCachedStale, fetchShipPoolOrdersCachedStale, needFeature, send, shipClaimCleanupCanceledDeleted, shipClaimDeleteOne, shipClaimsRefresh, shipInternalNoteHidesCommon, shipNoteOwnerOf, shipOrphanVandonClaimCleanup109, shipOutcomeOrderIds, shipPoolAssemble85, shipPoolClassify79, shipPoolReadKeys, shipPoolShipReaderKey109, shipPosClaimKey, shipPosClaims, shipPosClearShipNote, shipPosErrMsg, shipPosKeyOf, shipPosStatusSnapshotOrLastGood109, shipUnclaimRemember, shipUnclaimRemembered, state } = deps;
    if (!needFeature(req, res, 'ship-history')) return;
    const ships = state.staff.filter(x => x.active && x.dept === 'ship').map(x => ({ id: x.id, name: x.name }));
    const shopId = POS_SHOP_VITOT;
    const key = shipPosKeyOf(user.id) || shipPoolShipReaderKey109(); /* v110 Vận đơn đọc hồ riêng bằng key POS chung June đã cấu hình */
    if (!key && !shipPoolReadKeys('').length) return send(res, 200, { ok: true, connected: false,
      orders: [], assignable: [],
      counts: { packing: 0, waiting: 0, total: 0, rawPacking: 0, rawWaiting: 0,
        assignable: 0, blocked: 0, canceledDeleted: 0 }, ships });
    try {
      /* v79 cùng MỘT ĐƯỜNG với hồ Ship: snapshot hợp key -> thẻ
         đệm/đọc bù mã thiếu -> shipPoolClassify79 một lần. Vận đơn
         thấy đủ 8/9 chưa claim để gán; hồ chung chỉ không ghi chú. */
      const [packing, waiting, snapshot] = await Promise.all([
        key ? fetchShipPackingOrdersCachedStale(key, shopId, false).catch(() => ({ cards: [] })) : Promise.resolve({ cards: [] }),
        key ? fetchShipPoolOrdersCachedStale(key, shopId, POS_ST_WAITING, false).catch(() => ({ cards: [] })) : Promise.resolve({ cards: [] }),
        shipPosStatusSnapshotOrLastGood109(8000) /* v109 quá 8s giữ lastGood, không trống hồ */
      ]);
      const claims = await shipClaimsRefresh(false).catch(() => shipPosClaims());
      /* v85 claim một nguồn ship_claims/gương RAM; endpoint hồ
         không reconcile toàn sổ. Chốt claim tươi cuối lắp hồ. */
      const assembled85 = await shipPoolAssemble85({
        cards: [...(packing.cards || []), ...(waiting.cards || [])],
        snapshot, viewerKey: key,
        allowedStatuses: [POS_ST_PACKING, POS_ST_WAITING],
        claimOrderIds: Object.values(claims).map(c => c.orderId),
        onTerminal: async (id, status) => {
          const claim = claims[shipPosClaimKey(shopId, id)];
          if (claim) {
            await shipClaimCleanupCanceledDeleted(claim, { id, status }).catch(() => false);
            delete claims[shipPosClaimKey(shopId, id)];
          }
        }
      });
      const byId = assembled85.byId;
      const canceledDeletedIds = assembled85.canceledDeletedIds;
      const snapshotMissingIds = assembled85.snapshotMissingIds;
      const directRecoveredIds = assembled85.directRecoveredIds;
      const latestClaims85 = await shipClaimsRefresh(false).catch(() => claims);
      for (const k of Object.keys(claims)) delete claims[k];
      Object.assign(claims, latestClaims85);
      /* v109 hoàn claim mồ côi Vận đơn gán (252770) trước classify:
         đơn quay danh sách gán ngay trong lượt này. */
      const orphanReleased109 = await shipOrphanVandonClaimCleanup109({
        shopId, cards: [...byId.values()], claims, viewerKey: key }).catch(() => []);
      const raw = [...byId.values()]
        .filter(o => [POS_ST_PACKING, POS_ST_WAITING].includes(Number(o.status)));
      await enrichShipPoolCards(raw, key, shopId).catch(() => {});
      const outcomeIds = await shipOutcomeOrderIds(shopId, raw.map(o => o.id))
        .catch(() => new Set());
      const classify = o => {
        const info = shipNoteOwnerOf(o);
        const noteInfo = info && info.owner
          && shipUnclaimRemembered(shopId, o.id, info.owner.id) ? null : info;
        return shipPoolClassify79(o, {
          claim: claims[shipPosClaimKey(shopId, o.id)] || null,
          outcome: outcomeIds.has(Number(o.id)), noteInfo });
      };
      const pub = (o, cls) => ({
        id: Number(o.id), code: o.code || String(o.id), status: Number(o.status),
        statusName: POS_STATUS_LABELS[Number(o.status)] || o.statusName || '',
        customer: o.customer || '', phone: o.phone || '', address: o.address || '',
        cod: o.cod == null ? null : Number(o.cod), printNote: o.printNote || '',
        internalNote: String(o.internalNote || ''),
        partnerName: String(o.partnerName || ''),
        assignable: !!cls.assignable, dispatchOnly: !!cls.dispatchOnly,
        hiddenReason: cls.hiddenReason || '', flow: cls.flow
      });
      const classified = raw.map(o => ({ o, cls: classify(o) }));
      const orders = classified.filter(x => x.cls.common)
        .map(x => pub(x.o, x.cls))
        .sort((a, b) => a.status - b.status || b.id - a.id);
      const assignable = classified
        .filter(x => x.cls.assignable || x.cls.flow === 'dispatch-blocked' || x.cls.flow === 'done')
        .map(x => pub(x.o, x.cls))
        .sort((a, b) => a.status - b.status || b.id - a.id);
      const counts = {
        packing: orders.filter(o => o.status === POS_ST_PACKING).length,
        waiting: orders.filter(o => o.status === POS_ST_WAITING).length,
        total: orders.length,
        rawPacking: raw.filter(o => Number(o.status) === POS_ST_PACKING).length,
        rawWaiting: raw.filter(o => Number(o.status) === POS_ST_WAITING).length,
        assignable: assignable.filter(o => o.assignable).length,
        assignableWaiting: assignable.filter(o => o.assignable && o.status === POS_ST_WAITING).length,
        blocked: assignable.filter(o => !o.assignable).length,
        canceledDeleted: canceledDeletedIds.size
      };
      return send(res, 200, { ok: true, connected: true, orders, assignable, counts,
        poolDiag: { flows: {
          rawPackingIds: raw.filter(o => Number(o.status) === POS_ST_PACKING).map(o => Number(o.id)),
          rawWaitingIds: raw.filter(o => Number(o.status) === POS_ST_WAITING).map(o => Number(o.id)),
          commonPackingIds: orders.filter(o => o.status === POS_ST_PACKING).map(o => o.id),
          commonWaitingIds: orders.filter(o => o.status === POS_ST_WAITING).map(o => o.id),
          assignableIds: assignable.filter(o => o.assignable).map(o => o.id),
          dispatchOnlyIds: assignable.filter(o => o.dispatchOnly).map(o => o.id),
          blocked: assignable.filter(o => !o.assignable).map(o => ({ id: o.id, reason: o.hiddenReason })),
          claimedIds: raw.filter(o => claims[shipPosClaimKey(shopId, o.id)]).map(o => Number(o.id)),
          noteHiddenIds: raw.filter(o => shipInternalNoteHidesCommon(o)).map(o => Number(o.id)),
          outcomeIds: [...outcomeIds],
          canceledDeletedIds: [...canceledDeletedIds],
          snapshotMissingIds, directRecoveredIds, orphanReleasedIds: orphanReleased109,
          keyDiag: (snapshot && snapshot.keyDiag) || [],
          coverage: (snapshot && snapshot.coverage) || null,
          background: (snapshot && snapshot.background) || null,
          probe: (snapshot && snapshot.probe) || null
        } }, ships });
    } catch (e) { return send(res, 400, { error: 'Chưa đọc được hồ đơn — thử lại sau.' }); }
}
async function vandonAssignHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_STATUS_LABELS, POS_ST_PACKING, POS_ST_WAITING, audit, cachedShipPoolCard, canAct, insertNotifications, isAdmin, isSixDigitPosOrderId, nowVi, readBody, send, shipBackgroundOrders90, shipClaimCleanupCanceledDeleted, shipClaimMethod, shipClaimOwnedBy, shipHistRecordClaim, shipHistSetShipnoteResult, shipNoteOwnerOf, shipPoolCacheEvictOrder, shipPoolClassify79, shipPoolDirectCard, shipPoolShipReaderKey109, shipPosCanceledDeleted, shipPosClaimInsertAtomic, shipPosClaimKey, shipPosClaims, shipPosClaimsSave, shipPosKeyOf, shipPosShopOf, shipPosStatusMessage, shipUnclaimForget, shipnoteAfterHold, state } = deps;
  const vandonAssignRollback108 = makeVandonAssignRollback108(deps);
    if (!isAdmin(user) && !canAct(user, 'vandon')) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền điều phối.' });
    const actorKey = shipPosKeyOf(user.id) || shipPoolShipReaderKey109(); /* v110 key POS chung */
    if (!actorKey) return send(res, 403, { error: 'Chưa cấu hình Key POS chung — chưa gán trực tiếp được, liên hệ Admin.', code: 'VANDON_POS_KEY_REQUIRED' });
    const b = await readBody(req);
    const byName = b.shipName
      ? state.staff.filter(x => x.active && x.dept === 'ship'
          && String(x.name || '').trim().toLowerCase() === String(b.shipName).trim().toLowerCase())
      : [];
    const ship = state.staff.find(x => x.active && String(x.id) === String(b.shipId || ''))
      || (byName.length === 1 ? byName[0] : null);
    if (!ship || ship.dept !== 'ship') return send(res, 400, { error: 'Chỉ gán được cho ship nhà.' });
    const ids = [...new Set((Array.isArray(b.orderIds) ? b.orderIds : []).map(Number).filter(n => isSixDigitPosOrderId(n)))].slice(0, 100);
    if (!ids.length) return send(res, 400, { error: 'Chưa chọn đơn nào.' });
    const shopId = shipPosShopOf(ship.id);
    const assigned = [], newlyAssigned = [], skipped = [], posNotes = [];
    const writeAssignNote = (orderId, card) => shipnoteAfterHold({
      req, user, shipId: ship.id, shipName: ship.name, shopId, orderId,
      histRow: null, card, actorKey, viaKey: 'shared', noteMethod: 'VANDON_GAN' });
    await Promise.all(ids.map(async (orderId, assignIndex) => {
      try {
        let card = shipBackgroundOrders90.get(orderId) || cachedShipPoolCard(shopId, orderId);
        if (!card) {
          try { card = await shipPoolDirectCard(orderId, actorKey); } catch {}
        }
        if (card && shipPosCanceledDeleted(card.status)) {
          const claims0 = shipPosClaims();
          const existing0 = claims0[shipPosClaimKey(shopId, orderId)];
          if (existing0) await shipClaimCleanupCanceledDeleted(existing0, card).catch(() => false);
          shipPoolCacheEvictOrder(orderId);
          skipped.push({ orderId, code: 'POS_CANCELED_DELETED',
            posStatus: Number(card.status), reason: shipPosStatusMessage(card.status) });
          return;
        }
        if (!card) {
          skipped.push({ orderId, code: 'ORDER_NOT_VISIBLE', reason: 'Chưa đọc được đơn trên POS bằng Key POS chung, thử lại sau.' });
          return;
        }
        if (![POS_ST_PACKING, POS_ST_WAITING].includes(Number(card.status))) {
          skipped.push({ orderId, code: 'ORDER_WRONG_STATUS', posStatus: Number(card.status),
            reason: `Đơn đang ở ${card.statusName || POS_STATUS_LABELS[Number(card.status)] || ('trạng thái ' + card.status)}, Vận đơn chỉ gán khi Đang đóng hàng/Chờ chuyển hàng.` });
          return;
        }
        const claims = shipPosClaims();
        let existing = claims[shipPosClaimKey(shopId, orderId)];
        if (existing && !shipClaimOwnedBy(existing, ship)) {
          skipped.push({ orderId, reason: `Đã có ship ${existing.shipName || 'khác'} giữ` });
          return;
        }
        if (!existing) {
          const cls79 = shipPoolClassify79(card, { noteInfo: shipNoteOwnerOf(card) });
          if (!cls79.assignable && cls79.flow !== 'mine') {
            skipped.push({ orderId, code: 'ORDER_NOT_ASSIGNABLE',
              posStatus: Number(card.status),
              reason: 'Đơn không gán Ship nhà được: ' + (cls79.hiddenReason || cls79.flow) });
            return;
          }
        }
        let at = existing ? String(existing.at || new Date().toISOString()) : new Date().toISOString();
        let inserted = false;
        if (!existing) {
          const seq = Math.max(0, ...Object.values(claims).filter(c => c.shipId === ship.id && Number(c.shopId) === shopId).map(c => Number(c.seq) || 0)) + 1 + assignIndex;
          const ins = await shipPosClaimInsertAtomic({ shopId, orderId, shipId: ship.id, shipName: ship.name, at, seq, holdFromStatus: Number(card.status), pickedAt: '', claimMethod: 'reserve', assignedById: user.id, assignedByName: user.name });
          if (!ins.inserted) {
            if (!(ins.existing && shipClaimOwnedBy(ins.existing, ship))) {
              skipped.push({ orderId, reason: `Đã có ship ${ins.existing ? ins.existing.shipName : 'khác'} giữ` });
              return;
            }
            existing = ins.existing; at = String(existing.at || at); /* đua gán cùng Ship: idempotent như claim có sẵn */
          } else inserted = true;
        }
        const posNote = await writeAssignNote(orderId, card);
        if (!posNote || posNote.status !== 'ok' || !posNote.verified) {
          const rb = await vandonAssignRollback108({ shopId, orderId, ship, actorKey, at });
          skipped.push({ orderId, code: (posNote && posNote.code) || 'POS_WRITE_FAILED',
            posStatus: posNote && posNote.posStatus != null ? Number(posNote.posStatus) : Number(card.status),
            reason: ((posNote && posNote.error) || 'Chưa ghi được tên Ship lên POS — chưa gán, thử lại sau.')
              + (rb.deleteError ? ` Hoàn claim lỗi: ${rb.deleteError}.` : ' Đơn đã quay lại danh sách gán.') });
          posNotes.push({ orderId, status: (posNote && posNote.status) || 'failed', verified: false, viaKey: 'shared', posStatus: Number(card.status), posStatusMessage: shipPosStatusMessage(card.status) });
          return;
        }
        const wasWait = !!(existing && shipClaimMethod(existing) === 'vandon-wait');
        if (wasWait) {
          const latest = shipPosClaims();
          const cur = latest[shipPosClaimKey(shopId, orderId)];
          if (cur && shipClaimOwnedBy(cur, ship)) {
            cur.claimMethod = 'reserve';
            cur.assignedById = String(user.id); cur.assignedByName = String(user.name || '');
            latest[shipPosClaimKey(shopId, orderId)] = cur;
            await shipPosClaimsSave(latest);
          }
        }
        /* v108: POS verified là Ship nhận ngay qua claim; sổ đối
           soát ghi song song, không xếp hàng chặn đáp gán. */
        const histJob = shipHistRecordClaim({ shopId, orderId, shipId: ship.id, shipName: ship.name, at, card, holdFromStatus: Number(card.status), pickedAt: '', claimMethod: 'reserve', assignedById: user.id, assignedByName: user.name })
          .then(histRow => shipHistSetShipnoteResult({ rowId: histRow && histRow.id, shopId, orderId, shipId: ship.id, shipName: ship.name, status: 'ok', error: '' }))
          .catch(e => console.error('[vandon] ghi sổ gán trực tiếp lỗi:', e.message));
        await histJob;
        if (inserted || wasWait) newlyAssigned.push(orderId);
        shipUnclaimForget(shopId, orderId);
        posNotes.push({ orderId, status: 'ok', verified: true, viaKey: 'shared', posStatus: Number(card.status), posStatusMessage: shipPosStatusMessage(card.status) });
        assigned.push(orderId);
      } catch (e) { skipped.push({ orderId, reason: 'Chưa gán trực tiếp được — thử lại' }); }
    }));
    if (assigned.length) {
      audit(req, user, 'Vận đơn gán trực tiếp Ship', `${user.name} gán ${assigned.length} đơn cho ${ship.name}: ${assigned.join(', ')} — đã ghi dòng Ship lên POS bằng Key POS chung và đọc lại kiểm chứng`);
      if (newlyAssigned.length) { try { await insertNotifications([[nowVi(), user.name, ship.name, `${user.name} đã gán ${newlyAssigned.length} đơn cho bạn: ${newlyAssigned.join(', ')}. Vào Đơn của tôi để nhận đơn.`, '']]); } catch {} }
    }
    return send(res, 200, { ok: true, assigned, newlyAssigned, skipped, posNotes, waiting: false, direct: true, assignedBy: user.name, ship: { id: ship.id, name: ship.name } });
}
async function vandonDeleteTestPreviewHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbTxDept, isAdmin, send, shipCodDepositEnsureSchema, shipPgActive, shipTestDeleteCollect, shipTestDeletePublic, state, todayKey } = deps;
    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xem danh sách xóa dữ liệu ship test.' });
    const ship = state.staff.find(x => String(x.id) === String(url.searchParams.get('shipId') || ''));
    const date = String(url.searchParams.get('date') || todayKey());
    if (!ship || ship.dept !== 'ship') return send(res, 400, { error: 'Ship không hợp lệ.' });
    if (date !== todayKey()) return send(res, 400, { error: 'Chỉ xóa dữ liệu test của hôm nay.' });
    if (!shipPgActive()) return send(res, 503, { error: 'Ship chưa chạy Neon riêng — chưa xóa cứng để tránh lệch cầu tạm.' });
    try {
      try{await shipCodDepositEnsureSchema();}catch{}
      const plan = await dbTxDept('ship', client => shipTestDeleteCollect((t,p)=>client.query(t,p), ship, date));
      return send(res, 200, { ok: true, preview: shipTestDeletePublic(plan) });
    } catch (e) { return send(res, e.status || 500, { error: e.message }); }
}
async function vandonDeleteTestHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, isAdmin, pinMatches, readBody, send, shipPgActive, shipTestDeleteExecute, state, todayKey } = deps;
    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xóa cứng dữ liệu ship test.' });
    const b = await readBody(req);
    const ship = state.staff.find(x => String(x.id) === String(b.shipId || ''));
    const date = String(b.date || todayKey());
    if (!ship || ship.dept !== 'ship') return send(res, 400, { error: 'Ship không hợp lệ.' });
    if (date !== todayKey()) return send(res, 400, { error: 'Chỉ xóa dữ liệu test của hôm nay.' });
    if (b.confirm !== true || !b.fingerprint) return send(res, 400, { error: 'Cần xem danh sách đích và xác nhận xóa hẳn.' });
    if (!(await pinMatches(user.pin, b.adminPin))) {
      audit(req, user, 'Xóa cứng dữ liệu ship test', `${ship.name} · ${date} · nhập sai PIN Admin, chưa xóa`);
      return send(res, 400, { error: 'PIN Admin chưa đúng — chưa xóa.' });
    }
    if (!shipPgActive()) return send(res, 503, { error: 'Ship chưa chạy Neon riêng — chưa xóa cứng để tránh lệch cầu tạm.' });
    try {
      const out = await shipTestDeleteExecute(ship, date, String(b.fingerprint));
      audit(req, user, 'Xóa cứng dữ liệu ship test',
        `${ship.name} · ${date} · đơn ${out.orderIds.join(', ') || 'không có'} · lịch sử ${out.counts.history||0} · giữ đơn ${out.counts.claims||0} · kết quả ${out.counts.deliveries||0} · thống kê ${out.counts.stats||0} · ảnh bill ${out.counts.billPhotos||0} · hàng chờ POS ${out.pendingPosQueue||0} · tổng ${out.total} bản ghi · file Drive đã xóa ${out.driveDeleted}, chờ xóa ${out.drivePending} · không xóa tài khoản/POS/ngày khác`);
      return send(res, 200, { ok: true, deleted: out });
    } catch (e) { return send(res, e.status || 500, { error: e.message }); }
}
async function vandonOverviewHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { TZ, dbConfigured, filterShipTestHidden, maybeShipHistPurge, needFeature, posSyncKickOrdersBackground, send, shipClaimReconcileActive, shipCodOvernightExceptions, shipHistRange, shipHistShipsList, shipPosQueueSummary, stripAcc, vandonAggregate, vandonRowMatchesQ, vandonRowsForRange, vandonZeroBucket } = deps;
    if (!needFeature(req, res, 'ship-history')) return;
    const range = shipHistRange(url);
    if (!range) return send(res, 400, { error: 'Khoảng ngày không hợp lệ (cần từ ngày ≤ đến ngày, dạng YYYY-MM-DD).' });
    maybeShipHistPurge(); /* v191: dọn ngoài 7 ngày chạy nền, không chặn mở màn */
    const shipQ = String(url.searchParams.get('shipId') || '').trim();
    const q = stripAcc(url.searchParams.get('q') || '');
    const qDigits = q.replace(/\D/g, '');
    try {
      await shipClaimReconcileActive();
      const posSync184 = posSyncKickOrdersBackground(range.to, 10 * 60000); /* v39: 60s→10 phút — overview mở là đồng bộ orders ghi lại toàn cửa sổ 2 ngày mỗi 1-3 phút, gốc Nền/đồng bộ 177,1MB; Giám sát vẫn đọc Neon ngay */
      /* v184: danh sách ship + sổ kỳ + hàng chờ POS đọc song song,
         tổng quan chỉ cột cần thiết. */
      const [shipsList, rowsRaw, posQueue, exceptions] = await Promise.all([
        shipHistShipsList().catch(e => { console.error('[vandon] đọc danh sách ship lỗi:', e.message); return []; }),
        dbConfigured() ? vandonRowsForRange(range.from, range.to, { overview: true }) : Promise.resolve([]),
        shipPosQueueSummary(),
        shipCodOvernightExceptions(shipQ).catch(() => [])
      ]);
      if (!dbConfigured()) {
        return send(res, 200, { ok: true, dbReady: false, from: range.from, to: range.to, window: range.window, timezone: TZ, totals: vandonZeroBucket('', 'TỔNG'), ships: [], shipsList, exceptions, exceptionCount: exceptions.length, posSync: posSync184 });
      }
      let rows = filterShipTestHidden(rowsRaw);
      if (shipQ) rows = rows.filter(r => String(r.ship_id || '') === shipQ);
      if (q) rows = rows.filter(r => vandonRowMatchesQ(r, q, qDigits));
      const { ships, totals } = vandonAggregate(rows, range.from, range.to, shipsList);
      return send(res, 200, { ok: true, dbReady: true, from: range.from, to: range.to, window: range.window, timezone: TZ, totals, ships, shipsList, posQueue, exceptions, exceptionCount: exceptions.length, posSync: posSync184 }, { etag: true });
    } catch (e) { console.error('[vandon] đọc tổng quan lỗi:', e.message); return send(res, 500, { error: 'Không đọc được tab Vận đơn: ' + e.message }); }
}
async function vandonPosQueueHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbConfigured, needFeature, send, shipPosQueueLists } = deps;
    if (!needFeature(req, res, 'ship-history')) return;
    if (!dbConfigured()) return send(res, 200, { ok: true, dbReady: false, pending: [], conflicts: [] });
    try {
      const lists = await shipPosQueueLists();
      return send(res, 200, { ok: true, dbReady: true, ...lists });
    } catch (e) { console.error('[vandon] đọc hàng chờ ghi POS lỗi:', e.message); return send(res, 500, { error: 'Không đọc được hàng chờ ghi POS: ' + e.message }); }
}
async function vandonPosQueueResolveHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, dbConfigured, readBody, send, shipPosQueuePub, shipPosQueueResolve } = deps;
    if (!canAct(user, 'vandon')) return send(res, 403, { error: 'Chỉ Vận đơn (hoặc Admin) mới đóng được xung đột ghi POS.' });
    const b = await readBody(req);
    const id = Number(b.id);
    if (!Number.isInteger(id) || id <= 0) return send(res, 400, { error: 'Thiếu mã dòng xung đột.' });
    if (!dbConfigured()) return send(res, 503, { error: 'Chưa cấu hình PostgreSQL — hàng chờ ghi POS cần database.' });
    try {
      const updated = await shipPosQueueResolve({ id, action: String(b.action || ''), note: String(b.note || '').trim().slice(0, 500), actor: user });
      return send(res, 200, { ok: true, row: updated ? shipPosQueuePub(updated) : null });
    } catch (e) { return send(res, e.status || 400, { error: e.message }); }
}
async function vandonDetailHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { VANDON_METRICS, canSeeShipGeo, dbConfigured, filterShipTestHidden, maybeShipHistPurge, needFeature, send, shipClaimReconcileActive, shipHistEffectiveCod, shipHistRange, stripAcc, vandonDetailRows, vandonEffectiveFee, vandonEnrichPageRows, vandonIsHolding, vandonOutcomeOf, vandonRowMatchesQ, vandonRowsForRange } = deps;
    if (!needFeature(req, res, 'ship-history')) return;
    const range = shipHistRange(url);
    if (!range) return send(res, 400, { error: 'Khoảng ngày không hợp lệ (cần từ ngày ≤ đến ngày, dạng YYYY-MM-DD).' });
    const metric = String(url.searchParams.get('metric') || '');
    if (!VANDON_METRICS.includes(metric)) return send(res, 400, { error: 'Loại chi tiết không hợp lệ.' });
    await maybeShipHistPurge();
    const pageSizeRaw = Number(url.searchParams.get('pageSize'));
    const pageSize = Number.isInteger(pageSizeRaw) && pageSizeRaw > 0 ? Math.min(100, pageSizeRaw) : 50;
    const pageRaw = Number(url.searchParams.get('page'));
    let page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
    if (!dbConfigured()) {
      return send(res, 200, { ok: true, dbReady: false, from: range.from, to: range.to, metric, rows: [], total: 0, page: 1, pageSize, totalPages: 1 });
    }
    const shipQ = String(url.searchParams.get('shipId') || '').trim();
    const q = stripAcc(url.searchParams.get('q') || '');
    const qDigits = q.replace(/\D/g, '');
    try {
      await shipClaimReconcileActive();
      let rows = filterShipTestHidden(await vandonRowsForRange(range.from, range.to));
      if (shipQ) rows = rows.filter(r => String(r.ship_id || '') === shipQ);
      if (q) rows = rows.filter(r => vandonRowMatchesQ(r, q, qDigits));
      const set = vandonDetailRows(rows, metric, range.from, range.to);
      const total = set.length;
      /* v156: tổng toàn bộ nhóm đã lọc (không chỉ trang hiện tại)
         để đối chiếu ô COD/phí vừa bấm với danh sách chi tiết. */
      const summary = { count: total, cod: 0, partnerFee: 0, codMissing: 0, feeMissing: 0 };
      for (const r of set) {
        const oc = vandonOutcomeOf(r);
        if (oc && oc.key === 'success') {
          const cod = shipHistEffectiveCod(r);
          if (cod === null) summary.codMissing++; else summary.cod += cod;
        }
        if (oc && oc.key !== 'cancelled' && oc.key !== 'unclaimed') {
          const fee = vandonEffectiveFee(r);
          if (fee === null) summary.feeMissing++; else summary.partnerFee += fee;
        }
      }
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (page > totalPages) page = totalPages;
      const pageRows = set.slice((page - 1) * pageSize, page * pageSize);
      await vandonEnrichPageRows(pageRows);
      const pubs = pageRows.map(r => {
        const oc = vandonOutcomeOf(r);
        const pub = {
          ...shipHistPub(r, canSeeShipGeo(user)), /* v153: chi tiết chỉ Admin/Giám đốc có vị trí + cách cửa hàng */
          itemsText: r.__itemsText || '', printNote: r.__printNote || '',
          outcomeKey: oc ? oc.key : (vandonIsHolding(r) ? 'holding' : ''),
          outcomeLabel: oc ? oc.label : (vandonIsHolding(r) ? 'Đang giữ' : ''),
          resultAt: oc ? oc.at : '', resultDate: oc ? oc.date : ''
        };
        /* .34: cột Phí book ở chi tiết tab Vận đơn dùng phí HIỆU
           LỰC (đơn HỦY/ĐÃ XÓA hiện 0đ) để khớp tổng phí — chỉ
           ghi đè trên pub của tab này, shipHistPub gốc giữ số
           thô cho các màn khác; diff tính lại theo phí hiệu lực. */
        const effFee = vandonEffectiveFee(r);
        pub.partnerFee = effFee;
        pub.diff = (pub.shippingFee !== null && effFee !== null) ? pub.shippingFee - effFee : null;
        return pub;
      });
      return send(res, 200, { ok: true, dbReady: true, from: range.from, to: range.to, metric, rows: pubs, total, summary, page, pageSize, totalPages });
    } catch (e) { console.error('[vandon] đọc chi tiết lỗi:', e.message); return send(res, 500, { error: 'Không đọc được chi tiết tab Vận đơn: ' + e.message }); }
}
async function vandonExportSheetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { VANDON_METRICS, audit, canAct, createExportWorkbook, dbConfigured, filterShipTestHidden, maybeShipHistPurge, readBody, send, shipHistEffectiveCod, shipHistNum, shipHistValidDate, state, stripAcc, vandonDetailRows, vandonEffectiveFee, vandonEnrichPageRows, vandonIsHolding, vandonOutcomeOf, vandonRowMatchesQ, vandonRowsForRange } = deps;
    if (!canAct(user, 'vandon')) return send(res, 403, { error: 'Chỉ Vận đơn (hoặc Admin) mới xuất được dữ liệu tab Vận đơn.' });
    const b = await readBody(req);
    const from = String(b.from || ''), to = String(b.to || '');
    if (!shipHistValidDate(from) || !shipHistValidDate(to) || from > to) return send(res, 400, { error: 'Khoảng ngày xuất không hợp lệ (cần từ ngày ≤ đến ngày, dạng YYYY-MM-DD).' });
    const metric = String(b.metric || 'all');
    if (metric !== 'all' && !VANDON_METRICS.includes(metric)) return send(res, 400, { error: 'Loại chi tiết xuất không hợp lệ.' });
    if (!dbConfigured()) return send(res, 503, { error: 'Chưa cấu hình PostgreSQL — dữ liệu ship lưu trong database.' });
    const shipQ = String(b.shipId || '').trim();
    const q = stripAcc(b.q || '');
    const qDigits = q.replace(/\D/g, '');
    try {
      await maybeShipHistPurge();
      let rows = filterShipTestHidden(await vandonRowsForRange(from, to));
      if (shipQ) rows = rows.filter(r => String(r.ship_id || '') === shipQ);
      if (q) rows = rows.filter(r => vandonRowMatchesQ(r, q, qDigits));
      const set = metric === 'all' ? rows : vandonDetailRows(rows, metric, from, to);
      if (set.length > 5000) return send(res, 400, { error: `Danh sách có ${set.length} dòng — quá lớn để xuất một lần (tối đa 5.000). Hãy thu hẹp khoảng ngày hoặc lọc theo ship.` });
      await vandonEnrichPageRows(set);
      const phoneOf = new Map();
      for (const s of state.staff || []) if (s.phone) phoneOf.set(s.id, String(s.phone));
      const sheetRows = [['Mã đơn', 'Mã vận đơn', 'Ship', 'SĐT ship', 'Khách', 'SĐT khách', 'Địa chỉ', 'Sản phẩm', 'COD', 'Phí báo khách', 'Phí book thực tế', 'Trạng thái POS', 'Giờ nhận', 'Giờ kết quả', 'Kết quả', 'Lý do']];
      for (const r of set) {
        const oc = vandonOutcomeOf(r);
        /* .34: cột "Phí book thực tế" khi xuất dùng phí HIỆU LỰC
           (đơn HỦY/ĐÃ XÓA = 0) như mọi nơi khác trong tab. */
        const cod = shipHistEffectiveCod(r), sf = shipHistNum(r.shipping_fee), pf = vandonEffectiveFee(r);
        sheetRows.push([
          Number(r.pos_order_id), String(r.tracking_code || ''), String(r.ship_name || r.ship_id || ''), phoneOf.get(String(r.ship_id || '')) || '',
          String(r.customer_name || ''), String(r.customer_phone || ''), String(r.address || ''), String(r.__itemsText || ''),
          cod === null ? '' : cod, sf === null ? '' : sf, pf === null ? '' : pf,
          String(r.pos_status_name || ''), String(r.claimed_at || ''), oc ? oc.at : '',
          oc ? oc.label : (vandonIsHolding(r) ? 'Đang giữ' : ''), String(r.end_reason || '')
        ]);
      }
      const name = `XUAT_VANDON_${from}_${to}`;
      const wb = await createExportWorkbook({ title: name, folderId: '', tabs: [{ title: 'Vận đơn', rows: sheetRows }] });
      audit(req, user, 'Xuất Google Sheet — tab Vận đơn', `${from} → ${to} · loại: ${metric} · ${set.length} dòng · ${wb.link}`);
      return send(res, 200, { ok: true, fileId: wb.id, link: wb.link, name, counts: { 'Vận đơn': set.length } });
    } catch (e) {
      audit(req, user, 'Xuất Google Sheet — tab Vận đơn', `LỖI (${from} → ${to}): ` + String(e.message || '').slice(0, 160));
      return send(res, 400, { error: e.message });
    }
}
async function vandonConfirmHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, audit, cachedShipPoolCard, canAct, isoToBkkDateKey, readBody, send, shipBackgroundOrders90, shipHistById119, shipHistEnsureReady, shipHistPatch, shipHistPub, shipHistSnapshotPatch } = deps;
    if (!canAct(user, 'vandon')) return send(res, 403, { error: 'Chỉ Vận đơn (hoặc Admin) mới xác nhận được lịch sử giao hàng.' });
    const b = await readBody(req);
    const rawIds = Array.isArray(b.ids) ? b.ids : (b.id !== undefined ? [b.id] : []);
    const ids = [...new Set(rawIds.map(Number).filter(n => Number.isInteger(n) && n > 0))];
    if (!ids.length) return send(res, 400, { error: 'Hãy chọn ít nhất một đơn để xác nhận.' });
    try { await shipHistEnsureReady(); }
    catch (e) { console.error('[ship-history] chuẩn bị sổ lịch sử lỗi:', e.message); return send(res, 500, { error: 'Không mở được sổ lịch sử giao hàng: ' + e.message }); }
    const results = [];
    let confirmed = 0, already = 0, skipped = 0, refreshedCount = 0;
    await Promise.all(ids.map(async id => {
      const row = shipHistById119(id);
      if (!row) { skipped++; results.push({ id, ok: false, error: 'Không tìm thấy dòng lịch sử này.' }); return; }
      if (!row.ship_confirmed_at) { skipped++; results.push({ id, orderId: Number(row.pos_order_id), ok: false, error: 'Ship chưa xác nhận giao thành công — chưa xác nhận Vận đơn được.' }); return; }
      if (row.vandon_confirmed_at) {
        already++;
        results.push({ id, orderId: Number(row.pos_order_id), ok: true, already: true, refreshed: false, vandonConfirmedAt: row.vandon_confirmed_at, vandonConfirmedByName: row.vandon_confirmed_by_name });
        return;
      }
      /* v93: dùng thẻ nền/cache đã có, không đọc POS lại chỉ để xác nhận. */
      const card = shipBackgroundOrders90.get(Number(row.pos_order_id))
        || cachedShipPoolCard(Number(row.shop_id) || POS_SHOP_VITOT, Number(row.pos_order_id));
      const at = new Date().toISOString();
      const patch = { ...(card ? shipHistSnapshotPatch(card) : {}),
        vandon_confirmed_at: at, vandon_confirmed_date: isoToBkkDateKey(at),
        vandon_confirmed_by_id: user.id, vandon_confirmed_by_name: user.name };
      const updated = await shipHistPatch(row.id, patch);
      confirmed++; if (card) refreshedCount++;
      audit(req, user, 'Lịch sử giao hàng — Vận đơn xác nhận',
        `Đơn ${row.pos_order_id} (shop ${row.shop_id}) · ship ${row.ship_name || row.ship_id} · ${user.name} xác nhận${card ? ' · số liệu từ nền POS dùng chung' : ''}`);
      results.push({ id, orderId: Number(row.pos_order_id), ok: true, already: false, refreshed: !!card, refreshError: '', row: updated ? shipHistPub(updated) : null });
    }));
    return send(res, 200, { ok: true, confirmed, already, skipped, refreshed: refreshedCount, results });
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, FROZEN_LEGACY_ROUTES, createHandlers, vandonShipsHandler, vandonShipLagHandler, vandonPoolHandler, vandonAssignHandler, vandonDeleteTestPreviewHandler, vandonDeleteTestHandler, vandonOverviewHandler, vandonPosQueueHandler, vandonPosQueueResolveHandler, vandonDetailHandler, vandonExportSheetHandler, vandonConfirmHandler };

'use strict';
const khoProposalsCache=new Map(); /* v5.281226.27: đệm 60s, CRUD xóa đệm */
/* Handler Kho trích từ legacy api() phase post-auth: tổng số tồn một nguồn
   asOf/rev. Phiếu/tồn chi tiết/cân/Neon Kho/Drive còn legacy. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/kho/dashboard', '/api/kho/inventory', '/api/kho/slips']);
const ROUTES = Object.freeze([
Object.freeze({ id: 'kho.summary', method: 'GET', path: '/api/kho/summary', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoEmergencyApiWeighGetHandler', method: 'GET', path: '/api/weigh', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoEmergencyApiWeighPostHandler', method: 'POST', path: '/api/weigh', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoProcControlGetHandler', method: 'GET', path: '/api/kho/proc-control', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoProcControlConfigPostHandler', method: 'POST', path: '/api/kho/proc-control/config', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoProcControlApproveFlagPostHandler', method: 'POST', path: '/api/kho/proc-control/approve-flag', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoProcReturnPostHandler', method: 'POST', path: '/api/kho/proc-return', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoProcAdjustPostHandler', method: 'POST', path: '/api/kho/proc-adjust', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoCatalogGetHandler', method: 'GET', path: '/api/kho/catalog', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoCatalogPostHandler', method: 'POST', path: '/api/kho/catalog', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoUnitsConfigGetHandler', method: 'GET', path: '/api/kho/units-config', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoUnitsConfigPostHandler', method: 'POST', path: '/api/kho/units-config', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoUnitsPostHandler', method: 'POST', path: '/api/kho/units', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiDriveStatusGetHandler', method: 'GET', path: '/api/drive/status', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiDriveTestPostHandler', method: 'POST', path: '/api/drive/test', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiDrivePhotoPostHandler', method: 'POST', path: '/api/drive/photo', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiPhotoFileGetHandler', method: 'GET', path: '/api/photo-file', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoPhotoPostHandler', method: 'POST', path: '/api/kho/photo', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoSlipPhotoPostHandler', method: 'POST', path: '/api/kho/slip-photo', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoWarehousesGetHandler', method: 'GET', path: '/api/kho/warehouses', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoWarehousesPostHandler', method: 'POST', path: '/api/kho/warehouses', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoUnitThresholdsGetHandler', method: 'GET', path: '/api/kho/unit-thresholds', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoUnitThresholdsPostHandler', method: 'POST', path: '/api/kho/unit-thresholds', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoInventoryGetHandler', method: 'GET', path: '/api/kho/inventory', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoPosCompareGetHandler', method: 'GET', path: '/api/kho/pos-compare', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoPosCatalogGetHandler', method: 'GET', path: '/api/kho/pos-catalog', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoProductsGetHandler', method: 'GET', path: '/api/kho/products', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoStockCardGetHandler', method: 'GET', path: '/api/kho/stock-card', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoReconGetHandler', method: 'GET', path: '/api/kho/recon', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoDeductReviewDismissPostHandler', method: 'POST', path: '/api/kho/deduct-review/dismiss', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoUndeductedGetHandler', method: 'GET', path: '/api/kho/undeducted', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoDiscardMonthGetHandler', method: 'GET', path: '/api/kho/discard-month', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoDashboardGetHandler', method: 'GET', path: '/api/kho/dashboard', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoSlipsGetHandler', method: 'GET', path: '/api/kho/slips', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoSlipsPostHandler', method: 'POST', path: '/api/kho/slips', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoSlipsKiemApprovePostHandler', method: 'POST', path: '/api/kho/slips/kiem-approve', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoSlipsVoidPostHandler', method: 'POST', path: '/api/kho/slips/void', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoSlipsPosConfirmPostHandler', method: 'POST', path: '/api/kho/slips/pos-confirm', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiPosSyncStatusGetHandler', method: 'GET', path: '/api/pos-sync/status', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiPosSyncRunPostHandler', method: 'POST', path: '/api/pos-sync/run', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiPosSyncConfigPostHandler', method: 'POST', path: '/api/pos-sync/config', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoPosSyncGetHandler', method: 'GET', path: '/api/kho/pos-sync', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoPosSyncKeyPostHandler', method: 'POST', path: '/api/kho/pos-sync/key', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoEventPostHandler', method: 'POST', path: '/api/kho/event', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoArrivalsConfirmPostHandler', method: 'POST', path: '/api/kho/arrivals/confirm', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighGetHandler', method: 'GET', path: '/api/weigh', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighPostHandler', method: 'POST', path: '/api/weigh', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighHeartbeatPostHandler', method: 'POST', path: '/api/weigh/heartbeat', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighAckPostHandler', method: 'POST', path: '/api/weigh/ack', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighPhotoPostHandler', method: 'POST', path: '/api/weigh/photo', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighPhotoFileGetHandler', method: 'GET', path: '/api/weigh/photo-file', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighReadScaleTestPostHandler', method: 'POST', path: '/api/weigh/read-scale/test', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighReadScalePostHandler', method: 'POST', path: '/api/weigh/read-scale', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighScanCountGetHandler', method: 'GET', path: '/api/weigh/scan-count', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighScanLogGetHandler', method: 'GET', path: '/api/weigh/scan-log', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineWeighPostHandler', method: 'POST', path: '/api/weigh/line/weigh', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLinePhotoPostHandler', method: 'POST', path: '/api/weigh/line/photo', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineBackupPhotoPostHandler', method: 'POST', path: '/api/weigh/line/backup-photo', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineBackupCodeDeletePostHandler', method: 'POST', path: '/api/weigh/line/backup-code/delete', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineOutPostHandler', method: 'POST', path: '/api/weigh/line/out', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineRestockPostHandler', method: 'POST', path: '/api/weigh/line/restock', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighPosPostHandler', method: 'POST', path: '/api/weigh/pos', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineConfirmPostHandler', method: 'POST', path: '/api/weigh/line/confirm', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineCancelPostHandler', method: 'POST', path: '/api/weigh/line/cancel', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineReweighPostHandler', method: 'POST', path: '/api/weigh/line/reweigh', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineOrderedPostHandler', method: 'POST', path: '/api/weigh/line/ordered', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighLineReturnPostHandler', method: 'POST', path: '/api/weigh/line/return', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighCancelPostHandler', method: 'POST', path: '/api/weigh/cancel', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighDeletePostHandler', method: 'POST', path: '/api/weigh/delete', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighConfigPostHandler', method: 'POST', path: '/api/weigh/config', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiWeighStatsGetHandler', method: 'GET', path: '/api/weigh/stats', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoProposalsGetHandler', method: 'GET', path: '/api/kho/proposals', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoProposalsPostHandler', method: 'POST', path: '/api/kho/proposals', phase: 'post-auth' }),
  Object.freeze({ id: 'kho.khoApiKhoProposalsDecidePostHandler', method: 'POST', path: '/api/kho/proposals/decide', phase: 'post-auth' })
]);
async function khoSummaryHandler(deps, ctx) {
  if (!deps.canKhoApproveU(ctx.user) && !deps.needFeature(ctx.req, ctx.res, 'kho-inventory')) return undefined;
  await deps.refreshKho(false);
  const q=(ctx.url&&ctx.url.searchParams)||new URLSearchParams(), ok=/^\d{4}-\d{2}-\d{2}$/; const from=q.get('from')||'',to=q.get('to')||'';
  return deps.send(ctx.res, 200, await deps.khoSummaryCounts(ok.test(from)&&ok.test(to)?{from,to}:null), { etag: true });
}
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function khoEmergencyApiWeighGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canView, emergencyWeighTickets, isAdmin, send, weighCfg, weighSpeakerStatus } = deps;

      if (!canView(user, 'weigh') && !isAdmin(user)) return send(res, 403, { error: 'Bạn chưa được cấp quyền xem cân hàng.' });
      const requests = await emergencyWeighTickets().catch(() => []);
      const unacked = requests.filter(r => r.unacked).length;
      return send(res, 200, { ok: true, dbReady: true, emergency: true, requests, cfg: weighCfg(),
        counts: null, range: null, speaker: weighSpeakerStatus(unacked), unackedCount: unacked,
        serverNowMs: Date.now(), me: { id: user.id, name: user.name, dept: user.dept, admin: isAdmin(user) },
        note: 'Phiếu cân cũ trên cơ sở dữ liệu: Chưa có dữ liệu lúc chạy tạm.' });
    }

async function khoEmergencyApiWeighPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { emergencyRecord, emergencyWeighTickets, isAdmin, nowText, readBody, send, slipCode } = deps;

      if (user.dept !== 'sale' && !isAdmin(user)) return send(res, 403, { error: 'Chỉ Sale mới tạo phiếu yêu cầu cân.' });
      const b = await readBody(req);
      const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 20)
        .map(l => ({ name: String((l && l.name) || '').trim(), code: String((l && l.code) || ''),
          sampleCode: String((l && l.sampleCode) || ''), warehouse: String((l && l.warehouse) || ''),
          catalogUnit: String((l && (l.catalogUnit || l.unit)) || ''),
          saleNote: String((l && (l.saleNote != null ? l.saleNote : l.note)) || '').slice(0, 240) }))
        .filter(l => l.name);
      if (!lines.length) return send(res, 400, { error: 'Chọn ít nhất 1 sản phẩm cần cân.' });
      const code = slipCode('CAN') + '-KC';
      const rec = await emergencyRecord({ dept: 'sale', action: 'weigh-create', user, objectId: code,
        payload: { code, saleId: user.id, saleName: user.name, posOrderId: String(b.posOrderId || ''),
          note: String(b.note || ''), lines, createdAt: nowText(), createdMs: Date.now(), clientOpId: b.clientOpId || '' } });
      const tickets = await emergencyWeighTickets().catch(() => []);
      return send(res, 200, { ok: true, emergency: true, kc: rec.id,
        request: tickets.find(t => t.code === (rec.payload.code || code)) || { code, lines } });
    }

async function khoApiKhoProcControlGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { PROC_EXPORT_TYPE, canAct, isAdmin, needUser, procCanApprove, procCanView, procReport, procWipState, refreshKho, send } = deps;

    if (!needUser(req, res)) return;
    if (!procCanView(user)) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem kiểm soát chế biến.' });
    await refreshKho(false);
    const { ctrl, slips } = procWipState();
    return send(res, 200, {
      exportType: PROC_EXPORT_TYPE, wipWarnDays: ctrl.wipWarnDays, lossStandards: ctrl.lossStandards,
      wip: slips, report: procReport(),
      returns: ctrl.returns.slice(-50), adjustments: ctrl.adjustments.slice(-50),
      canApprove: procCanApprove(user), canConfig: isAdmin(user) || canAct(user, 'settings-khocat')
    });
  }

async function khoApiKhoProcControlConfigPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, needAct, procCtrl, readBody, requireWritable, saveProcCtrl, send } = deps;

    const b = await readBody(req);
    if (!needAct(req, res, 'settings-khocat')) return;
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const ctrl = procCtrl();
    if (b.wipWarnDays !== undefined) {
      const d = Number(b.wipWarnDays);
      if (!(d >= 0 && d <= 90)) return send(res, 400, { error: 'Ngày cảnh báo tồn dở dang phải từ 0 đến 90.' });
      ctrl.wipWarnDays = d;
    }
    if (b.lossStandards !== undefined) {
      if (!Array.isArray(b.lossStandards) || b.lossStandards.length > 200) return send(res, 400, { error: 'Định mức hao hụt không đúng định dạng (tối đa 200 dòng).' });
      const out = [];
      for (const x of b.lossStandards) {
        const pct = Number(x && x.maxLossPct);
        if (!(pct >= 0 && pct <= 100)) return send(res, 400, { error: 'Mỗi định mức hao hụt cần % tối đa từ 0 đến 100.' });
        out.push({ stage: String(x.stage || '').trim(), productName: String(x.productName || '').trim(), productCode: String(x.productCode || '').trim(), maxLossPct: pct });
      }
      ctrl.lossStandards = out;
    }
    await saveProcCtrl(ctrl);
    audit(req, user, 'Cập nhật kiểm soát chế biến', `Cảnh báo treo ${ctrl.wipWarnDays} ngày · ${ctrl.lossStandards.length} định mức hao hụt`);
    return send(res, 200, { ok: true, wipWarnDays: ctrl.wipWarnDays, lossStandards: ctrl.lossStandards });
  }

async function khoApiKhoProcControlApproveFlagPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, needUser, nowFull, procCanApprove, procCtrl, readBody, requireWritable, saveProcCtrl, send } = deps;

    if (!needUser(req, res)) return;
    if (!procCanApprove(user)) return send(res, 403, { error: 'Chỉ quản lí Kho / Admin mới duyệt cờ hao hụt được.' });
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const b = await readBody(req);
    const code = String(b.code || '').trim();
    if (!code) return send(res, 400, { error: 'Thiếu mã phiếu chế biến.' });
    const ctrl = procCtrl();
    ctrl.flagApprovals[code] = { status: b.action === 'reject' ? 'rejected' : 'approved', by: user.name, at: nowFull(), note: String(b.note || '').trim() };
    await saveProcCtrl(ctrl);
    audit(req, user, 'Duyệt cờ hao hụt chế biến', `Phiếu ${code} · ${ctrl.flagApprovals[code].status}${ctrl.flagApprovals[code].note ? ' · ' + ctrl.flagApprovals[code].note : ''}`);
    return send(res, 200, { ok: true, code, approval: ctrl.flagApprovals[code] });
  }

async function khoApiKhoProcReturnPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_TABS, appendKhoRows, audit, isAdmin, khoWriteGuardError, loadKho, needAct, nowFull, procCtrl, procKeyOf, procWipState, readBody, requireWritable, resolveSkuForLine, round3, saveProcCtrl, send, slipCode, slipCodeNextFree, slipCodeTaken, stampSheetCache } = deps;

    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin chỉ kiểm soát số liệu — trả hàng dở dang là việc của nhân viên kho.' });
    if (!needAct(req, res, 'kho-inbound')) return;
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    { const gErr = await khoWriteGuardError(); if (gErr) return send(res, 400, { error: gErr }); }
    const b = await readBody(req);
    const srcOut = String(b.srcOut || '').trim();
    const linesIn = Array.isArray(b.lines) ? b.lines : [];
    if (!srcOut || !linesIn.length) return send(res, 400, { error: 'Thiếu phiếu xuất gốc hoặc dòng trả kho.' });
    const { slips } = procWipState();
    const wip = slips.find(x => x.code === srcOut);
    if (!wip) return send(res, 400, { error: `Không tìm thấy phiếu xuất sang chế biến ${srcOut} còn hiệu lực.` });
    const rows = [], retLines = [];
    let code = slipCode('NH');
    if (slipCodeTaken(code)) code = slipCodeNextFree(code);
    for (const l of linesIn) {
      const qty = Number(l.qty) || 0;
      if (!(qty > 0)) return send(res, 400, { error: 'Số lượng trả kho phải lớn hơn 0.' });
      const cur = wip.lines.find(x => procKeyOf(x.sampleCode, x.name) === procKeyOf(l.sampleCode, l.name));
      if (!cur) return send(res, 400, { error: `"${l.name || ''}" không có trong phiếu xuất ${srcOut}.` });
      if (qty > cur.remaining + 1e-9) return send(res, 400, { error: `Trả vượt tồn dở dang: "${cur.name}" phiếu ${srcOut} chỉ còn ${round3(cur.remaining).toLocaleString('vi-VN')} ${cur.unit}, đang trả ${qty.toLocaleString('vi-VN')}.` });
      rows.push([code, wip.warehouse, `Trả từ chế biến — phiếu xuất ${srcOut}`, nowFull(), '', cur.name, cur.sampleCode, qty, cur.unit, user.name, '', '', resolveSkuForLine(cur.sampleCode || '', cur.name || '')]);
      retLines.push({ name: cur.name, sampleCode: cur.sampleCode, qty, unit: cur.unit });
    }
    try {
      await appendKhoRows(KHO_TABS.in, rows);
      const ctrl = procCtrl();
      ctrl.returns.push({ inCode: code, srcOut, lines: retLines, by: user.name, at: nowFull() });
      await saveProcCtrl(ctrl);
      await loadKho(); stampSheetCache('kho');
      audit(req, user, 'Trả nguyên liệu dở dang về kho', `Phiếu nhập ${code} · gốc phiếu xuất ${srcOut} · ${retLines.map(x => x.name + ' ' + x.qty + ' ' + x.unit).join(', ')}`);
      return send(res, 200, { ok: true, code, srcOut });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }

async function khoApiKhoProcAdjustPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, isAdmin, needAct, needUser, nowFull, procCanApprove, procCtrl, procKeyOf, procWipState, readBody, requireWritable, saveProcCtrl, send } = deps;

    if (!needUser(req, res)) return;
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const b = await readBody(req);
    const ctrl = procCtrl();
    if (b.action === 'approve' || b.action === 'reject') {
      if (!procCanApprove(user)) return send(res, 403, { error: 'Chỉ quản lí Kho / Admin mới duyệt phiếu điều chỉnh được.' });
      const adj = ctrl.adjustments.find(x => x.id === b.id);
      if (!adj) return send(res, 404, { error: 'Không tìm thấy phiếu điều chỉnh.' });
      if (adj.status !== 'pending') return send(res, 400, { error: 'Phiếu điều chỉnh này đã được xử lí rồi.' });
      adj.status = b.action === 'approve' ? 'approved' : 'rejected';
      adj.approvedBy = user.name; adj.approvedAt = nowFull(); adj.approveNote = String(b.note || '').trim();
      await saveProcCtrl(ctrl);
      audit(req, user, 'Duyệt phiếu điều chỉnh chế biến', `${adj.id} · phiếu xuất ${adj.srcOut} · ${adj.name} ${adj.deltaQty > 0 ? '+' : ''}${adj.deltaQty} · ${adj.status}`);
      return send(res, 200, { ok: true, adjustment: adj });
    }
    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin chỉ kiểm soát số liệu — tạo phiếu điều chỉnh là việc của nhân viên kho.' });
    if (!needAct(req, res, 'kho-processing')) return;
    const srcOut = String(b.srcOut || '').trim();
    const deltaQty = Number(b.deltaQty) || 0;
    const reason = String(b.reason || '').trim();
    if (!srcOut || !deltaQty || !reason) return send(res, 400, { error: 'Phiếu điều chỉnh cần phiếu xuất gốc, số điều chỉnh khác 0 và lí do.' });
    const { slips } = procWipState();
    const wip = slips.find(x => x.code === srcOut);
    if (!wip) return send(res, 400, { error: `Không tìm thấy phiếu xuất sang chế biến ${srcOut}.` });
    const cur = wip.lines.find(x => procKeyOf(x.sampleCode, x.name) === procKeyOf(b.sampleCode, b.name));
    if (!cur) return send(res, 400, { error: `"${b.name || ''}" không có trong phiếu xuất ${srcOut}.` });
    const adj = { id: 'DC-' + Date.now().toString(36).toUpperCase(), srcOut, name: cur.name, sampleCode: cur.sampleCode, unit: cur.unit, deltaQty, reason, by: user.name, at: nowFull(), status: 'pending' };
    ctrl.adjustments.push(adj);
    await saveProcCtrl(ctrl);
    audit(req, user, 'Tạo phiếu điều chỉnh chế biến', `${adj.id} · phiếu xuất ${srcOut} · ${cur.name} ${deltaQty > 0 ? '+' : ''}${deltaQty} ${cur.unit} · ${reason}`);
    return send(res, 200, { ok: true, adjustment: adj });
  }

async function khoApiKhoCatalogGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_DEFAULT_STAGES, KHO_DEFAULT_UNITS, KHO_DEFAULT_WAREHOUSE, canAct, canDo, isAdmin, khoUnitsNeonList, needUser, refreshKho, send, state } = deps;

    if (!needUser(req, res)) return;
    if (!canDo(user, 'kho-inventory') && !['kho-inbound', 'kho-outbound', 'kho-stocktake', 'kho-processing'].some(f => canAct(user, f)) && !isAdmin(user) && !canDo(user, 'settings-khocat')) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem mục này.' });
    await refreshKho(false);
    let units = state.khoUnits || KHO_DEFAULT_UNITS;
    try { const neon = await khoUnitsNeonList(true); if (neon.units.length) units = neon.units; } catch (e) {}
    return send(res, 200, {
      units, stages: state.khoStages || KHO_DEFAULT_STAGES,
      standards: state.khoStandards || [], admin: isAdmin(user),
      defaultWarehouse: KHO_DEFAULT_WAREHOUSE
    });
  }

async function khoApiKhoCatalogPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_CAT_HEADER, KHO_CAT_TAB, KHO_STD_HEADER, KHO_STD_TAB, audit, canAct, connIds, ensureKhoCatalogTabs, ensureRequiredKhoUnits, isAdmin, needAct, nowFull, parseKhoCatalog, readBody, readTabSafe, requireWritable, rewriteKhoCatalogTab, send, state } = deps;

    const b = await readBody(req);
    /* ĐVT tùy chỉnh: nhân viên Kho có quyền nhập hàng được THÊM đơn vị
       mới (chỉ thêm, không sửa/xóa danh mục/công đoạn/định mức) qua
       { addUnits:[...] } ngay khi tạo phiếu nhập — lưu bền vào danh mục.
       Mọi ghi danh mục còn lại thuộc Cài đặt Kho (.60: Admin hoặc tài
       khoản được cấp Thao tác 'settings-khocat'). */
    const addUnitsOnly = Array.isArray(b.addUnits) && b.addUnits.length && b.units === undefined && b.stages === undefined && b.standards === undefined;
    if (addUnitsOnly) {
      if (!canAct(user, 'kho-inbound') && !isAdmin(user)) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền thêm đơn vị tính.' });
    } else if (!needAct(req, res, 'settings-khocat')) return;
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const cleanList = (arr, label) => {
      if (!Array.isArray(arr)) return null;
      const out = [], seen = new Set();
      for (const v of arr) {
        const s = String(v || '').trim().replace(/\s+/g, ' ');
        if (!s) continue;
        if (s.length > 40) throw new Error(`${label} "${s}" quá dài (tối đa 40 ký tự).`);
        const k = s.toLowerCase();
        if (seen.has(k)) continue;
        seen.add(k); out.push(s);
      }
      if (out.length > 60) throw new Error(`${label}: tối đa 60 mục.`);
      return out;
    };
    try {
      await ensureKhoCatalogTabs();
      /* .65 — CHỐT ĐỌC-ĐỐI-CHIẾU trước khi GHI ĐÈ 2 tab danh mục (tương
         đương chốt .44 của rewriteSaleTab): đọc lại THẬT cả 2 tab ngay
         trong thao tác này. Đọc lỗi phía nào → HUỶ TOÀN BỘ lần lưu, vì
         rewrite ghi đè toàn tab từ dữ liệu đang có: nếu lần đọc Kho gần
         nhất bị lỗi, bộ nhớ đang giữ bản mặc định/rỗng và ghi đè sẽ XOÁ
         danh mục/định mức thật trên Sheet (đúng họ lỗi mất dữ liệu Sale
         30/11). Giá trị "giữ nguyên" cho trường Admin không sửa cũng lấy
         từ lần đọc tươi này, và số dòng đệm xoá đuôi lấy đúng số dòng
         thật vừa đọc — không tin bộ nhớ nữa. */
      const [catR65, stdR65] = await Promise.all([readTabSafe(connIds().kho, KHO_CAT_TAB), readTabSafe(connIds().kho, KHO_STD_TAB)]);
      if (catR65.mode === 'error' || stdR65.mode === 'error') {
        return send(res, 400, { error: `Không đọc đối chiếu được tab danh mục Kho trên Sheet (${(catR65.error || stdR65.error || 'lỗi đọc').slice(0, 140)}) — đã huỷ lần lưu này để tránh ghi đè mất dữ liệu. Bấm Đồng bộ rồi thử lại.` });
      }
      const freshCat = parseKhoCatalog(catR65.rows, stdR65.rows, true, true);
      const unitsRaw = addUnitsOnly
        ? cleanList([...freshCat.units, ...b.addUnits], 'Đơn vị tính')
        : b.units === undefined ? freshCat.units : cleanList(b.units, 'Đơn vị tính');
      const units = unitsRaw ? ensureRequiredKhoUnits(unitsRaw) : unitsRaw;
      const stages = b.stages === undefined ? freshCat.stages : cleanList(b.stages, 'Công đoạn');
      if (!units || !units.length) return send(res, 400, { error: 'Danh mục đơn vị tính không được để trống.' });
      if (!stages || !stages.length) return send(res, 400, { error: 'Danh mục công đoạn không được để trống.' });
      let standards = freshCat.standards;
      if (b.standards !== undefined) {
        if (!Array.isArray(b.standards)) return send(res, 400, { error: 'Định mức quy đổi không đúng định dạng.' });
        if (b.standards.length > 200) return send(res, 400, { error: 'Tối đa 200 định mức quy đổi.' });
        standards = [];
        for (const s of b.standards) {
          const inName = String((s && s.inName) || '').trim(), finName = String((s && s.finName) || '').trim();
          const ratio = Number(s && s.ratio);
          if (!inName || !finName || !(ratio > 0)) return send(res, 400, { error: 'Mỗi định mức cần: tên nguyên liệu, tên thành phẩm và tỷ lệ > 0.' });
          standards.push({ inCode: String(s.inCode || '').trim(), inName, inUnit: String(s.inUnit || '').trim(), finCode: String(s.finCode || '').trim(), finName, finUnit: String(s.finUnit || '').trim(), ratio });
        }
      }
      const catRows = [
        ...units.map((u, i) => ['dvt', u, i + 1]),
        ...stages.map((s, i) => ['congdoan', s, i + 1])
      ];
      const stdRows = standards.map(s => [s.inCode, s.inName, s.inUnit, s.finCode, s.finName, s.finUnit, s.ratio, user.name, nowFull()]);
      /* .65: đệm xoá đuôi theo số dòng THẬT vừa đọc đối chiếu (freshCat),
         không theo bộ nhớ — bộ nhớ có thể đang giữ 0 sau một lần đọc lỗi. */
      await rewriteKhoCatalogTab(KHO_CAT_TAB, KHO_CAT_HEADER, catRows, freshCat.catRows);
      await rewriteKhoCatalogTab(KHO_STD_TAB, KHO_STD_HEADER, stdRows, freshCat.stdRows);
      state.khoUnits = units; state.khoStages = stages; state.khoStandards = standards;
      state.khoCatRowCounts = { cat: catRows.length + 1, std: stdRows.length + 1 };
      audit(req, user, 'Cập nhật danh mục Kho', `${units.length} ĐVT · ${stages.length} công đoạn · ${standards.length} định mức quy đổi`);
      return send(res, 200, { ok: true, units, stages, standards });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }

async function khoApiKhoUnitsConfigGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_DEFAULT_WAREHOUSE, khoUnitsNeonList, needUser, send } = deps;

    if (!needUser(req, res)) return;
    try {
      const neon = await khoUnitsNeonList(true);
      return send(res, 200, { ok: true, units: neon.units, storage: 'neon-kho',
        defaultWarehouse: KHO_DEFAULT_WAREHOUSE });
    } catch (e) { return send(res, 503, { error: 'Chưa đọc được ĐVT tính từ Neon Kho: ' + e.message }); }
  }

async function khoApiKhoUnitsConfigPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, canAct, canKhoConfigU, dbQuery, isDriveAdminUser, khoUnitsNeonList, normUnitKey, readBody, send } = deps;

    const b = await readBody(req);
    const action = String(b.action || '').trim();
    /* 22/12: Admin/Giám đốc/Quản lí kho THÊM ĐVT; sửa/xóa giữ cổng cũ. */
    if (action === 'add') {
      if (!canKhoConfigU(user) && !canAct(user, 'settings-khocat'))
        return send(res, 403, { error: 'Chỉ Admin/Giám đốc/Quản lí kho mới thêm ĐVT được.' });
    } else if (!isDriveAdminUser(user) && !canAct(user, 'settings-khocat'))
      return send(res, 403, { error: 'Chỉ Admin cấu hình ĐVT tính.' });
    const clean = v => String(v || '').trim().replace(/\s+/g, ' ');
    try {
      const before = await khoUnitsNeonList(true);
      if (action === 'add') {
        const name = clean(b.name);
        if (!name || name.length > 40) return send(res, 400, { error: 'Tên ĐVT tính từ 1 đến 40 ký tự.' });
        if (before.units.some(u => normUnitKey(u) === normUnitKey(name)))
          return send(res, 400, { error: 'ĐVT tính "' + name + '" đã có.' });
        await dbQuery("INSERT INTO kho_catalog (kind, name, sort_order) VALUES ('dvt', $1, (SELECT COALESCE(MAX(sort_order),0)+1 FROM kho_catalog WHERE kind='dvt'))", [name], 'kho');
        audit(req, user, 'Thêm ĐVT tính', name + ' · lưu Neon Kho');
      } else if (action === 'update') {
        const oldName = clean(b.oldName), name = clean(b.name);
        if (!oldName || !name || name.length > 40) return send(res, 400, { error: 'ĐVT tính cũ/mới không hợp lệ.' });
        const hit = before.units.find(u => normUnitKey(u) === normUnitKey(oldName));
        if (!hit) return send(res, 404, { error: 'Không thấy ĐVT tính "' + oldName + '".' });
        if (before.units.some(u => normUnitKey(u) === normUnitKey(name) && normUnitKey(u) !== normUnitKey(oldName)))
          return send(res, 400, { error: 'ĐVT tính "' + name + '" đã có.' });
        await dbQuery("UPDATE kho_catalog SET name = $1 WHERE kind = 'dvt' AND lower(name) = lower($2)", [name, hit], 'kho');
        audit(req, user, 'Sửa ĐVT tính', hit + ' → ' + name + ' · lưu Neon Kho');
      } else if (action === 'delete') {
        const name = clean(b.name);
        if (b.confirm !== true) return send(res, 400, { error: 'Xóa ĐVT tính cần xác nhận.' });
        if (before.units.length <= 1) return send(res, 400, { error: 'Phải giữ ít nhất một ĐVT tính.' });
        const hit = before.units.find(u => normUnitKey(u) === normUnitKey(name));
        if (!hit) return send(res, 404, { error: 'Không thấy ĐVT tính "' + name + '".' });
        await dbQuery("DELETE FROM kho_catalog WHERE kind = 'dvt' AND lower(name) = lower($1)", [hit], 'kho');
        audit(req, user, 'Xóa ĐVT tính', hit + ' · chỉ xóa khỏi danh sách chọn, không sửa phiếu/tồn cũ');
      } else return send(res, 400, { error: 'Thao tác ĐVT tính không hợp lệ.' });
      const after = await khoUnitsNeonList(false);
      return send(res, 200, { ok: true, units: after.units, storage: 'neon-kho' });
    } catch (e) { return send(res, 400, { error: 'Chưa lưu được ĐVT tính vào Neon Kho: ' + e.message }); }
  }

async function khoApiKhoUnitsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { addKhoUnit, audit, canAct, canKhoConfigU, readBody, requireWritable, send } = deps;

    /* 22/12: mở thêm ĐVT cho Admin/Giám đốc/Quản lí kho; nhân viên
       kho có quyền nhập hàng giữ đường cũ (thêm ngay trong form). */
    if (!canKhoConfigU(user) && !canAct(user, 'kho-inbound'))
      return send(res, 403, { error: 'Chỉ Admin/Giám đốc/Quản lí kho (hoặc nhân viên kho nhập hàng) mới thêm ĐVT được.' });
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const b = await readBody(req);
    try {
      const r = await addKhoUnit(b.unit || b.name);
      if (r.created) audit(req, user, 'Thêm đơn vị tính Kho', r.unit);
      return send(res, 200, { ok: true, unit: r.unit, units: r.units, created: r.created });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }

async function khoApiDriveStatusGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DRIVE_APP_ROOT_NAME, DRIVE_CATEGORY_DEFS, canDo, driveAppStatus, driveFolderSavedId, isAdmin, isDriveAdminUser, nowFull, path, send } = deps;

    if (!isDriveAdminUser(user) && !canDo(user, 'settings-drive') && !canDo(user, 'settings-connections'))
      return send(res, 403, { error: 'Chỉ Admin xem trạng thái Google Drive.' });
    try {
      /* v2.201226.14: chỉ Admin thật mới tạo thư mục qua status;
         Giám đốc/người được cấp quyền chỉ XEM trạng thái (ensure=0). */
      const st = await driveAppStatus(isAdmin(user) && url.searchParams.get('ensure') !== '0');
      return send(res, 200, { ok: true, drive: st });
    } catch (e) {
      return send(res, 200, { ok: false, drive: { connected: false, rootName: DRIVE_APP_ROOT_NAME,
        folders: Object.entries(DRIVE_CATEGORY_DEFS).map(([category, def]) => ({ category, name: def.name, label: def.label, folderId: driveFolderSavedId(category), path: DRIVE_APP_ROOT_NAME + ' / ' + def.name })),
        publicSharing: false, checkedAt: nowFull(), error: String(e.message || e).slice(0, 400) } });
    }
  }

async function khoApiDriveTestPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DRIVE_APP_ROOT_NAME, audit, driveAppStatus, isAdmin, nowParts, send, trashDriveFile, uploadToDrive } = deps;

    if (!isAdmin(user))
      return send(res, 403, { error: 'Chỉ Admin kiểm tra Google Drive.' });
    let up = null;
    try {
      const st = await driveAppStatus(true);
      const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');
      const np = nowParts();
      const name = `TEST-VITOT-DRIVE_${np.year}${np.month}${np.day}-${np.hour}${np.minute}${np.second}.png`;
      up = await uploadToDrive({ name, mimeType: 'image/png', buffer: png, folderId: st.rootFolderId });
      if (!up.id) throw new Error('Drive không trả fileId ảnh TEST.');
      await trashDriveFile(up.id);
      audit(req, user, 'Kiểm tra Google Drive ảnh app', `Tải ảnh TEST vào ${DRIVE_APP_ROOT_NAME} rồi đưa vào thùng rác thành công (nguồn: ${st.sourceLabel})`);
      return send(res, 200, { ok: true, drive: st, test: { uploaded: true, trashed: true, fileId: up.id, name } });
    } catch (e) {
      audit(req, user, 'Kiểm tra Google Drive ảnh app', 'LỖI — ' + String(e.message || e).slice(0, 180));
      return send(res, 400, { ok: false, error: 'Kiểm tra Google Drive thất bại: ' + e.message,
        test: up && up.id ? { uploaded: true, trashed: false, fileId: up.id } : { uploaded: false, trashed: false } });
    }
  }

async function khoApiDrivePhotoPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DRIVE_APP_ROOT_NAME, DRIVE_CATEGORY_DEFS, api, audit, canUploadDriveCategory, crypto, driveCategoryOf, ensureDriveCategoryFolderId, nowParts, readBody, readRawBody, send, uploadToDrive } = deps;

    /* v96: nhận Blob nhị phân trực tiếp (không base64 +33%),
       vẫn nhận JSON dataUrl của client cũ chưa cập nhật. */
    const rawMime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const isRaw = ['image/jpeg', 'image/png', 'image/webp'].includes(rawMime);
    const b = isRaw
      ? { kind: url.searchParams.get('kind') || '', ref: url.searchParams.get('ref') || '' }
      : await readBody(req);
    const category = driveCategoryOf(String(b.kind || b.category || '').trim());
    if (!category) return send(res, 400, { error: 'Loại ảnh Drive không hợp lệ.' });
    if (!canUploadDriveCategory(user, category))
      return send(res, 403, { error: 'Tài khoản chưa có quyền tải loại ảnh này.' });
    let mime, buf;
    if (isRaw) {
      mime = rawMime;
      buf = await readRawBody(req, 3 * 1024 * 1024).catch(() => Buffer.alloc(0));
    } else {
      const m = String(b.dataUrl || '').match(/^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
      if (!m) return send(res, 400, { error: 'Ảnh không đúng định dạng.' });
      mime = m[1].toLowerCase();
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime))
        return send(res, 400, { error: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.' });
      buf = Buffer.from(m[2], 'base64');
    }
    if (!buf.length) return send(res, 400, { error: 'Ảnh rỗng.' });
    if (buf.length > 2.5 * 1024 * 1024)
      return send(res, 400, { error: 'Ảnh quá lớn (tối đa 2,5MB). Hãy chụp/chọn ảnh nhỏ hơn.' });
    const np = nowParts();
    const ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
    const prefix = { bill: 'ANH-BILL', weigh: 'ANH-CAN', kho: 'ANH-KHO', 'kho-nhap': 'NHAP-KHO', 'kho-xuat': 'XUAT-KHO', 'kho-kiem': 'KIEM-KHO', 'kho-che-bien': 'CHE-BIEN', 'sale-promo': 'CHUONG-TRINH-SALE', improvement: 'DONG-GOP' }[category] || 'ANH';
    const ref = String(b.ref || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
    const name = `${prefix}${ref ? '_' + ref : ''}_${np.year}${np.month}${np.day}-${np.hour}${np.minute}${np.second}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
    try {
      const folderId = await ensureDriveCategoryFolderId(category);
      const up = await uploadToDrive({ name, mimeType: mime, buffer: buf, folderId });
      if (!up.id || !up.webViewLink) throw new Error('Drive không trả fileId/link ảnh.');
      audit(req, user, 'Tải ảnh lên Google Drive', `${DRIVE_APP_ROOT_NAME} / ${DRIVE_CATEGORY_DEFS[category].name} · ${name}`);
      return send(res, 200, { ok: true, category, name, fileId: up.id, photoFileId: up.id,
        webViewLink: up.webViewLink, photoUrl: up.webViewLink,
        viewUrl: `/api/legacy/photo-file?kind=${encodeURIComponent(category)}&fileId=${encodeURIComponent(up.id)}&size=view`,
        folderId, folderName: DRIVE_CATEGORY_DEFS[category].name,
        folderPath: DRIVE_APP_ROOT_NAME + ' / ' + DRIVE_CATEGORY_DEFS[category].name,
        publicSharing: false, bytes: buf.length });
    } catch (e) {
      return send(res, 400, { error: 'Tải ảnh lên Google Drive thất bại: ' + e.message });
    }
  }

async function khoApiPhotoFileGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DRIVE_CATEGORY_DEFS, canDo, canKhoApproveU, dbEnsureSalePromosSchema, dbQuery, driveCategoryOf, driveFolderMeta, driveFolderSavedId, isDriveAdminUser, refreshKho, send, sendDrivePhoto, shipDeliveriesList, shipLocal119, state } = deps;

    const kind = String(url.searchParams.get('kind') || '').trim();
    const category = driveCategoryOf(kind);
    const fileId = String(url.searchParams.get('fileId') || '').trim();
    if (!fileId || !category) return send(res, 404, { error: 'Không tìm thấy ảnh.' });
    let allowed = isDriveAdminUser(user), found = false;
    /* Ảnh mới: file nằm đúng thư mục loại trong VITOT - Ảnh app
       là đủ chứng cứ thuộc app, kể cả lúc form chưa lưu bản ghi. */
    try {
      const folderId = driveFolderSavedId(category);
      if (folderId) {
        const meta = await driveFolderMeta(fileId);
        found = !!(meta && !meta.trashed && Array.isArray(meta.parents) && meta.parents.includes(folderId)
          && String(meta.mimeType || '').startsWith('image/'));
      }
    } catch (e) { /* kiểm bản ghi cũ bên dưới */ }
    if (category === 'sale-promo') {
      if (!found && await dbEnsureSalePromosSchema()) {
        const r = await dbQuery(`SELECT id FROM sale_promos WHERE photo_file_id = $1 AND deleted_at_text = '' LIMIT 1`, [fileId]);
        found = r.rows.length > 0;
      }
      allowed = allowed || canDo(user, 'sale-programs') || user.dept === 'sale';
    } else if (category === 'bill') {
      const rec = shipDeliveriesList().find(d => String(d.photoFileId || '') === fileId);
      if (!found) found = !!rec;
      if (!found) {
        const hit119 = shipLocal119.billPhotos.find(r => r.file_id === fileId);
        found = !!hit119;
        if (hit119 && String(hit119.ship_id || '') === String(user.id)) allowed = true;
      }
      allowed = allowed || ['ship','vandon','thungan','ketoan','ketoan-th'].includes(user.dept)
        || canDo(user, 'ship-history') || canDo(user, 'vandon') || (rec && reshipClaimOwnedBy(c, user));
    } else if (category === 'weigh') {
      if (!found) {
        try {
          const r = await dbQuery('SELECT id FROM weigh_lines WHERE photo_file_id = $1 LIMIT 1', [fileId]);
          found = r.rows.length > 0;
        } catch (e) {}
      }
      allowed = allowed || ['kho','sale','vandon','thungan'].includes(user.dept)
        || ['kho-history','kho-processing','sale-programs'].some(f => canDo(user, f));
    } else if (category === 'kho' || String(category).startsWith('kho-')) {
      if (!found) {
        await refreshKho(false);
        found = state.khoSlips.some(sl => (sl.photos || []).some(ph => String(ph.fileId || '') === fileId)
          || (sl.lines || []).some(l => String(l.discardPhotoFileId || '') === fileId));
      }
      allowed = allowed || user.dept === 'kho'
        || ['kho-history','kho-calendar','kho-inbound','kho-outbound','kho-stocktake','kho-processing'].some(f => canDo(user, f)) || canKhoApproveU(user);
    } else if (category === 'improvement') {
      allowed = true; /* mọi nhân viên đã đăng nhập xem ảnh đóng góp */
    }
    if (!found) return send(res, 404, { error: 'Không tìm thấy ảnh.' });
    if (!allowed) return send(res, 403, { error: 'Bạn không có quyền xem ảnh này.' });
    try { return await sendDrivePhoto(req, res, fileId, DRIVE_CATEGORY_DEFS[category].label); }
    catch (e) { return send(res, 400, { error: 'Không tải được ảnh từ Drive: ' + e.message }); }
  }

async function khoApiKhoPhotoPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { PHOTO_FOLDER_DEFS, audit, crypto, ensurePhotoFolderId, isAdmin, needAct, nowParts, readBody, send, uploadToDrive } = deps;

    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin chỉ kiểm soát số liệu — tải ảnh phiếu là việc của nhân viên kho.' });
    const b = await readBody(req);
    /* 22/12: kind nhap/xuat/kiem/che-bien -> thư mục Drive riêng
       từng loại; không gửi kind = ảnh hủy chế biến như cũ. */
    const kindMap = { nhap: ['kho-inbound', 'kho-inbound', 'NHAP-KHO'], in: ['kho-inbound', 'kho-inbound', 'NHAP-KHO'],
      xuat: ['kho-outbound', 'kho-outbound', 'XUAT-KHO'], out: ['kho-outbound', 'kho-outbound', 'XUAT-KHO'],
      kiem: ['kho-check', 'kho-stocktake', 'KIEM-KHO'], check: ['kho-check', 'kho-stocktake', 'KIEM-KHO'],
      'che-bien': ['kho-processing', 'kho-processing', 'CHE-BIEN'], process: ['kho-processing', 'kho-processing', 'CHE-BIEN'],
      can: ['weigh', 'weigh', 'ANH-CAN'], weigh: ['weigh', 'weigh', 'ANH-CAN'] };
    const kindRaw = String(b.kind || url.searchParams.get('kind') || '').trim();
    const kindDef = kindMap[kindRaw] || ['kho-processing-discard', 'kho-processing', 'HUY-CHE-BIEN'];
    if (!needAct(req, res, kindDef[1])) return;
    const m = String(b.dataUrl || '').match(/^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!m) return send(res, 400, { error: 'Ảnh không đúng định dạng (cần ảnh dạng data URL base64).' });
    const mime = m[1].toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return send(res, 400, { error: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.' });
    const buf = Buffer.from(m[2], 'base64');
    if (!buf.length) return send(res, 400, { error: 'Ảnh rỗng.' });
    if (buf.length > 2.5 * 1024 * 1024) return send(res, 400, { error: 'Ảnh quá lớn (tối đa 2,5MB). Hãy chụp lại hoặc để app nén nhỏ hơn.' });
    const np = nowParts();
    const ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
    const name = `${kindDef[2]}_${np.year}${np.month}${np.day}-${np.hour}${np.minute}${np.second}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
    try {
      const folderId = await ensurePhotoFolderId(kindDef[0]);
      const up = await uploadToDrive({ name, mimeType: mime, buffer: buf, folderId });
      if (!up.id || !up.webViewLink) throw new Error('Drive không trả về thông tin file.');
      audit(req, user, 'Tải ảnh Kho (' + (kindRaw || 'hủy chế biến') + ')', name);
      return send(res, 200, { ok: true, kind: kindRaw || 'che-bien', fileId: up.id, webViewLink: up.webViewLink, folderKind: kindDef[0], category: PHOTO_FOLDER_DEFS[kindDef[0]].category, folderId, folderName: PHOTO_FOLDER_DEFS[kindDef[0]].name });
    } catch (e) { return send(res, 400, { error: 'Tải ảnh lên Google Drive thất bại: ' + e.message }); }
  }

async function khoApiKhoSlipPhotoPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { PHOTO_FOLDER_DEFS, audit, crypto, ensurePhotoFolderId, isAdmin, needAct, nowParts, readBody, send, uploadToDrive } = deps;

    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin chỉ kiểm soát số liệu — tải ảnh phiếu là việc của nhân viên kho.' });
    const kindRaw2 = String(url.searchParams.get('kind') || 'in').trim();
    const kind = ({ in: 'in', nhap: 'in', out: 'out', xuat: 'out', check: 'check', kiem: 'check', process: 'process', 'che-bien': 'process' })[kindRaw2] || 'in';
    if (!needAct(req, res, { in: 'kho-inbound', out: 'kho-outbound', check: 'kho-stocktake', process: 'kho-processing' }[kind])) return;
    const b = await readBody(req);
    const m = String(b.dataUrl || '').match(/^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!m) return send(res, 400, { error: 'Ảnh không đúng định dạng (cần ảnh dạng data URL base64).' });
    const mime = m[1].toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return send(res, 400, { error: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.' });
    const buf = Buffer.from(m[2], 'base64');
    if (!buf.length) return send(res, 400, { error: 'Ảnh rỗng.' });
    if (buf.length > 2.5 * 1024 * 1024) return send(res, 400, { error: 'Ảnh quá lớn (tối đa 2,5MB). Hãy chụp lại hoặc để app nén nhỏ hơn.' });
    const np = nowParts();
    const ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
    const name = `${({ in: 'NHAP-KHO', out: 'XUAT-KHO', check: 'KIEM-KHO', process: 'CHE-BIEN' })[kind]}_${np.year}${np.month}${np.day}-${np.hour}${np.minute}${np.second}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
    try {
      const folderKind = { in: 'kho-inbound', out: 'kho-outbound', check: 'kho-check', process: 'kho-processing' }[kind];
      const folderId = await ensurePhotoFolderId(folderKind);
      const up = await uploadToDrive({ name, mimeType: mime, buffer: buf, folderId });
      if (!up.id || !up.webViewLink) throw new Error('Drive không trả về thông tin file.');
      audit(req, user, 'Tải ảnh chứng từ phiếu ' + ({ in: 'nhập hàng', out: 'xuất hàng', check: 'kiểm kho', process: 'chế biến' })[kind], name);
      return send(res, 200, { ok: true, kind, fileId: up.id, webViewLink: up.webViewLink, folderKind, category: PHOTO_FOLDER_DEFS[folderKind].category, folderId, folderName: PHOTO_FOLDER_DEFS[folderKind].name });
    } catch (e) { return send(res, 400, { error: 'Tải ảnh lên Google Drive thất bại: ' + e.message }); }
  }

async function khoApiKhoWarehousesGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_DEFAULT_WAREHOUSE, canAct, canDo, canKhoApproveU, canKhoConfigU, computeLedger, khoWarehousesDb, needUser, refreshKho, send, state } = deps;

    if (!needUser(req, res)) return;
    if (!canDo(user, 'kho-inventory') && !canDo(user, 'kho-recon') && !['kho-inbound', 'kho-outbound', 'kho-stocktake', 'kho-processing'].some(f => canAct(user, f)) && !canKhoConfigU(user) && !canKhoApproveU(user)) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem mục này.' });
    await refreshKho(false);
    const entries = computeLedger();
    const derived = [...new Set([KHO_DEFAULT_WAREHOUSE, ...entries.filter(e => e.fromInbound || e.processIn > 0).map(e => e.warehouse), ...state.khoSlips.map(s => s.warehouse)].filter(Boolean))];
    let dbItems = [];
    try { dbItems = await khoWarehousesDb(); } catch (e) { console.error('Đọc kho_warehouses lỗi:', e.message); }
    const warehouses = [...new Set([...dbItems.map(x => x.name), ...derived].filter(Boolean))];
    const warehouseItems = warehouses.map(name => {
      const hit = dbItems.find(x => x.name === name);
      return hit ? { ...hit, source: 'db' } : { id: null, name, address: '', source: name === KHO_DEFAULT_WAREHOUSE ? 'default' : 'derived' };
    });
    return send(res, 200, { warehouses, warehouseItems, defaultWarehouse: KHO_DEFAULT_WAREHOUSE, canConfig: canKhoConfigU(user) });
  }

async function khoApiKhoWarehousesPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, canKhoConfigU, dbEnsureKhoSchema, dbQuery, deptEnvConfigured, khoWarehousesCacheClear, needUser, nowText, readBody, requireWritable, send } = deps;

    if (!needUser(req, res)) return;
    if (!canKhoConfigU(user)) return send(res, 403, { error: 'Chỉ Admin/Giám đốc/Quản lí kho mới thêm kho được.' });
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const b = await readBody(req);
    const name = String(b.name || b.warehouse || '').trim().replace(/\s+/g, ' ');
    const address = String(b.address || '').trim().slice(0, 300);
    if (!name || name.length > 200) return send(res, 400, { error: 'Tên kho từ 1 đến 200 ký tự.' });
    if (!deptEnvConfigured('kho')) return send(res, 503, { error: 'Chưa cấu hình Neon Kho — chưa lưu được kho mới.' });
    try {
      await dbEnsureKhoSchema();
      const ins = await dbQuery(
        `INSERT INTO kho_warehouses (name, address, created_by, created_at_text) VALUES ($1,$2,$3,$4)
         ON CONFLICT (name) DO UPDATE SET active = true, address = CASE WHEN EXCLUDED.address <> '' THEN EXCLUDED.address ELSE kho_warehouses.address END
         RETURNING id, name, address, created_by, created_at_text`,
        [name, address, user.name, nowText()], 'kho');
      const r = ins.rows[0];
      khoWarehousesCacheClear();
      audit(req, user, 'Thêm kho', name + (address ? ' · ' + address : ''));
      return send(res, 200, { ok: true, warehouse: { id: Number(r.id), name: r.name, address: r.address || '', createdBy: r.created_by || '', createdAt: r.created_at_text || '', source: 'db' } });
    } catch (e) { return send(res, 400, { error: 'Chưa lưu được kho: ' + e.message }); }
  }

async function khoApiKhoUnitThresholdsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canDo, canKhoApproveU, canKhoConfigU, khoThresholdsDb, needUser, send } = deps;

    if (!needUser(req, res)) return;
    if (!canDo(user, 'kho-inventory') && !canKhoConfigU(user) && !canKhoApproveU(user)) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem mục này.' });
    try {
      const thresholds = await khoThresholdsDb();
      return send(res, 200, { ok: true, thresholds, canConfig: canKhoConfigU(user) });
    } catch (e) { return send(res, 503, { error: 'Chưa đọc được ngưỡng sắp hết: ' + e.message }); }
  }

async function khoApiKhoUnitThresholdsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, canKhoConfigU, dbEnsureKhoSchema, dbQuery, deptEnvConfigured, khoThresholdsCacheClear, khoThresholdsDb, needUser, nowText, readBody, requireWritable, send } = deps;

    if (!needUser(req, res)) return;
    if (!canKhoConfigU(user)) return send(res, 403, { error: 'Chỉ Admin/Giám đốc/Quản lí kho mới đặt ngưỡng sắp hết được.' });
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const b = await readBody(req);
    const items = Array.isArray(b.thresholds) ? b.thresholds : [{ unit: b.unit, threshold: b.threshold }];
    if (!items.length || items.length > 60) return send(res, 400, { error: 'Danh sách ngưỡng không hợp lệ (tối đa 60 ĐVT).' });
    if (!deptEnvConfigured('kho')) return send(res, 503, { error: 'Chưa cấu hình Neon Kho — chưa lưu được ngưỡng sắp hết.' });
    try {
      await dbEnsureKhoSchema();
      for (const it of items) { /* kiểm toàn bộ trước khi ghi, tránh ghi dở */
        const unit0 = String((it && it.unit) || '').trim();
        if (!unit0 || unit0.length > 40) return send(res, 400, { error: 'ĐVT của ngưỡng không hợp lệ.' });
        if (!(it.threshold === null || it.threshold === undefined || it.threshold === '') && !(Number.isFinite(Number(it.threshold)) && Number(it.threshold) >= 0))
          return send(res, 400, { error: `Ngưỡng sắp hết của ĐVT "${unit0}" phải là số từ 0 trở lên, hoặc để trống để xóa ngưỡng.` });
      }
      for (const it of items) {
        const unit = String((it && it.unit) || '').trim().replace(/\s+/g, ' ');
        if (it.threshold === null || it.threshold === undefined || it.threshold === '') {
          await dbQuery('DELETE FROM kho_unit_thresholds WHERE lower(unit) = lower($1)', [unit], 'kho');
        } else {
          const th = Number(it.threshold);
          if (!Number.isFinite(th) || th < 0) return send(res, 400, { error: `Ngưỡng sắp hết của ĐVT "${unit}" phải là số từ 0 trở lên, hoặc để trống để xóa ngưỡng.` });
          await dbQuery(
            `INSERT INTO kho_unit_thresholds (unit, threshold, updated_by, updated_at_text) VALUES ($1,$2,$3,$4)
             ON CONFLICT (unit) DO UPDATE SET threshold = EXCLUDED.threshold, updated_by = EXCLUDED.updated_by, updated_at_text = EXCLUDED.updated_at_text, updated_at = now()`,
            [unit, th, user.name, nowText()], 'kho');
        }
      }
      khoThresholdsCacheClear();
      audit(req, user, 'Đặt ngưỡng sắp hết theo ĐVT', items.map(x => `${x.unit}: ${x.threshold == null || x.threshold === '' ? 'xóa ngưỡng' : x.threshold}`).join(', '));
      return send(res, 200, { ok: true, thresholds: await khoThresholdsDb() });
    } catch (e) { return send(res, 400, { error: 'Chưa lưu được ngưỡng sắp hết: ' + e.message }); }
  }

async function khoApiKhoInventoryGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canKhoApproveU, khoInventoryCounts, khoInventoryRows, khoPosCatalog, needFeature, prodSearchMatch, prodSearchSort, refreshKho, send, state, warehouseSummary } = deps;

    if (!canKhoApproveU(user) && !needFeature(req, res, 'kho-inventory')) return;
    await refreshKho(false); // .81: đệm Kho TTL 25s
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    const wh = String(url.searchParams.get('warehouse') || '');
    const filter = String(url.searchParams.get('filter') || 'all');
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1') || 1);
    /* Phân trang thật (June chốt 29/11, v1.291126.13): size chỉ nhận 30/50/100, mặc định 50,
       giá trị ngoài tập này quay về 50. */
    const reqSize = parseInt(url.searchParams.get('size') || '50') || 50;
    const size = [30, 50, 100].includes(reqSize) ? reqSize : 50;
    /* v31: một nguồn số — khoInventoryRows dùng chung inventory/
       dashboard/summary, không định nghĩa lại tại endpoint. */
    const inv = await khoInventoryRows();
    const entries = inv.entries, unitThresholds = inv.unitThresholds;
    const rows = inv.rows;
    const warehouses = [...new Set([...rows.map(r => r.warehouse), ...state.khoSlips.map(s => s.warehouse)].filter(Boolean))];
    const inWh = wh ? rows.filter(r => r.warehouse === wh) : rows;
    const counts = khoInventoryCounts(inWh);
    const summary = warehouseSummary(entries.filter(e => (e.fromInbound || e.processIn > 0) && (!wh || e.warehouse === wh)));
    let filtered = inWh;
    if (filter === 'available') filtered = filtered.filter(r => r.stock > 0);
    if (filter === 'out') filtered = filtered.filter(r => r.stock <= 0);
    if (['low', 'lowStock', 'sap-het', 'saphet'].includes(filter)) filtered = filtered.filter(r => r.lowStock);
    if (['mismatch', 'lech', 'diff'].includes(filter)) filtered = filtered.filter(r => r.mismatch);
    if (q) filtered = prodSearchSort(filtered.filter(r => prodSearchMatch(r.name + ' ' + r.code + ' ' + (r.sku || '') + ' ' + (r.sampleCode || '') + ' ' + r.warehouse + ' ' + (r.posStatus || ''), q)), q);
    filtered.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    const pageRows = filtered.slice((page - 1) * size, page * size);
    /* v150 compact cho Trang chủ/Tra cứu tồn Kho: đúng trường thẻ tồn
       dùng, bỏ tổng nhập/xuất/chế biến/danh mục/số đã bán chưa trừ và
       các khối tổng hợp màn này không đọc. */
    if (url.searchParams.get('compact') === '1') {
      return send(res, 200, {
        total: filtered.length, page, size,
        rows: pageRows.map(r => ({
          warehouse: r.warehouse, code: r.code, name: r.name, unit: r.unit,
          stock: r.stock, qty: r.qty, appQty: r.appQty, posQty: r.posQty,
          actualStock: r.actualStock, heldQty: r.heldQty, availableQty: r.availableQty, pendingPosIn: r.pendingPosIn || 0,
          threshold: r.threshold, lowStock: r.lowStock, outStock: r.outStock, mismatch: r.mismatch, stockAlert: r.stockAlert,
          posStock: r.posStock, diff: r.diff,
          attribute: r.attribute || '', sellable: r.sellable != null ? r.sellable : r.availableQty,
          price: r.price || 0, imageUrl: r.imageUrl || '',
          incoming: r.incoming != null ? r.incoming : null, weight: r.weight || '',
          sku: r.sku, sampleCode: r.sampleCode, posActive: r.posActive, posStatus: r.posStatus
        })),
        counts, thresholds: unitThresholds,
        posUpdatedAt: khoPosCatalog().updatedAt, error: state.khoTablesError
      }, { etag: true });
    }
    const out = {
      counts, summary: { qty: summary.totalQty, count: summary.productCount, totalQty: summary.totalQty, productCount: summary.productCount },
      total: filtered.length, page, size, pageSize: size, totalPages: Math.max(1, Math.ceil(filtered.length / size)),
      rows: pageRows, thresholds: unitThresholds,
      warehouses, posUpdatedAt: khoPosCatalog().updatedAt, posProducts: khoPosCatalog().count, /* .78: từ snapshot đồng bộ POS mới */
      error: state.khoTablesError /* .102: bỏ field syncedAt (trước lấy từ state.backup — nguồn đã cắt) */
    };
    /* .37 (Đ7): khối Đối chiếu kho POS chính KHÔNG còn nằm trong đáp
       /inventory — chuyển sang endpoint riêng /api/kho/pos-compare
       (ngay dưới đây) để Tra cứu tải 1 lần khi mở màn thay vì kèm
       theo mọi lần gõ tìm kiếm/đổi trang. Số liệu không đổi (cùng
       hàm posComparison, nay có đệm Đ2). */
    return send(res, 200, out);
  }

async function khoApiKhoPosCompareGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { computeLedger, isAdmin, needFeature, posComparison, refreshKho, send } = deps;

    if (!needFeature(req, res, 'kho-inventory')) return;
    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xem được đối chiếu kho POS.' });
    await refreshKho(false);
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    const wh = String(url.searchParams.get('warehouse') || '');
    const entries = computeLedger();
    return send(res, 200, posComparison(entries.filter(e => e.fromInbound && (!wh || e.warehouse === wh)), q, 'inv:' + wh));
  }

async function khoApiKhoPosCatalogGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, canDo, isAdmin, khoPosCatalog, needUser, normProdName, posSyncCfg, prodSearchMatch, productLabel, refreshKho, round3, send, state, storeStockByPosKey } = deps;

    if (!needUser(req, res)) return;
    if (!canDo(user, 'kho-inventory') && !['kho-inbound', 'kho-outbound', 'kho-stocktake', 'kho-processing'].some(f => canAct(user, f)) && !isAdmin(user)) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem mục này.' });
    await refreshKho(false);
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    const status = String(url.searchParams.get('status') || 'all');
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1') || 1);
    const reqSize = parseInt(url.searchParams.get('size') || '50') || 50;
    const size = [30, 50, 100].includes(reqSize) ? reqSize : 50;
    const store = storeStockByPosKey();
    const groups = new Map();
    for (const i of state.posSyncStockItems || []) {
      const k = (i.sku ? 'c:' + i.sku : 'n:' + normProdName(i.name));
      let g = groups.get(k);
      if (!g) { g = { code: i.sku || '', name: i.name || '', unit: i.unit || '', active: false, onPos: true, variants: [], storeStock: null, storeUnit: '' }; groups.set(k, g); }
      if (i.posActive !== false) g.active = true;
      if (!g.unit && i.unit) g.unit = i.unit;
      if (i.sampleCode && !g.variants.includes(i.sampleCode)) g.variants.push(i.sampleCode);
      const st = store.get((i.sampleCode || i.sku || '') + '\u0002' + normProdName(productLabel(i, null)))
        || store.get((i.sku || '') + '\u0002' + normProdName(i.name || ''));
      if (st) { g.storeStock = round3((g.storeStock || 0) + st.stock); if (!g.storeUnit) g.storeUnit = st.unit || ''; }
    }
    const snap = posSyncCfg().snapshot;
    for (const x of (snap && snap.items) || []) {
      if (x.onPos !== false) continue;
      const k = x.code ? 'c:' + x.code : 'n:' + normProdName(x.name);
      if (!groups.has(k)) groups.set(k, { code: x.code || '', name: x.name || '', unit: x.unit || '', active: false, onPos: false, variants: [], storeStock: null, storeUnit: '', lastSeenAt: x.lastSeenAt || '' });
    }
    let rows = [...groups.values()].map(g => ({ ...g,
      posStatus: !g.onPos ? 'Không còn trên POS' : g.active ? 'Hoạt động' : 'Không hoạt động',
      unit: g.storeUnit || g.unit || 'Kg' }));
    const counts = { all: rows.length, active: rows.filter(r => r.onPos && r.active).length,
      inactive: rows.filter(r => r.onPos && !r.active).length, missing: rows.filter(r => !r.onPos).length };
    if (status === 'active') rows = rows.filter(r => r.onPos && r.active);
    else if (status === 'inactive') rows = rows.filter(r => r.onPos && !r.active);
    else if (status === 'missing') rows = rows.filter(r => !r.onPos);
    if (q) rows = rows.filter(r => prodSearchMatch(r.name + ' ' + r.code + ' ' + r.variants.join(' '), q));
    rows.sort((a, b) => (a.onPos === b.onPos ? (a.active === b.active ? a.name.localeCompare(b.name, 'vi') : a.active ? -1 : 1) : a.onPos ? -1 : 1));
    return send(res, 200, { rows: rows.slice((page - 1) * size, page * size), total: rows.length, page, size,
      totalPages: Math.max(1, Math.ceil(rows.length / size)), counts, posUpdatedAt: khoPosCatalog().updatedAt });
  }

async function khoApiKhoProductsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, canDo, computeLedger, entryKeyOf, findPosItem, isAdmin, khoCatalogSearch, khoPosCatalog, needUser, normProdName, prodSearchMatch, prodSearchSort, productLabel, refreshKho, resolveProdCodes, round3, send, soldUndeductedByName, state, storeStockByPosKey } = deps;
  let { posPickerMemo } = deps;

  try {
    /* Nguồn chọn sản phẩm phục vụ CẢ màn Tra cứu (kho-inventory) lẫn các form
       phiếu: người chỉ có quyền THAO TÁC 1 loại phiếu (không có kho-inventory)
       vẫn phải tra được sản phẩm để lập phiếu (v1.291126.27). */
    if (!needUser(req, res)) return;
    /* v2.201226.8: Sale/Kho luôn tra được danh mục cho phiếu cân
       kể cả quyền tùy chỉnh thiếu 'weigh' (ca Sale Tâm tìm Tôm
       hùm bông không ra) — chỉ danh mục, blind vẫn che tồn. */
    if (!['sale', 'kho'].includes(user.dept) && !canDo(user, 'kho-inventory') && !['kho-inbound', 'kho-outbound', 'kho-stocktake', 'kho-processing'].some(f => canAct(user, f)) && !canDo(user, 'weigh') && !canDo(user, 'sale-programs')) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem mục này.' });
    /* v188: thao tác Kho chỉ Neon/RAM danh mục chuẩn, không POS, không nạp lại toàn Kho khi tìm.
       v2.221226.6: luôn qua refreshKho(false) như mọi màn Kho (đệm
       TTL 25s) — bản cũ bỏ qua khi RAM đã có hàng nên đồng bộ POS
       xong danh mục trong RAM vẫn cũ vô hạn tới khi màn khác nạp. */
    await refreshKho(false);
    const src = String(url.searchParams.get('src') || 'pos');
    /* v3.10: Sale chọn sản phẩm cân chỉ thấy danh mục, không thấy số tồn. */
    const blind = url.searchParams.get('blind') === '1' || (!canDo(user, 'kho-inventory') && !['kho-inbound', 'kho-outbound', 'kho-stocktake', 'kho-processing'].some(f => canAct(user, f)) && !canDo(user, 'sale-programs'));
    const wh = String(url.searchParams.get('warehouse') || '');
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    /* June 28/12/2026: picker chỉ sản phẩm đang hoạt động + mã mẫu thật.
       Không suy mã mẫu từ SKU/Mã SP; chưa có trên POS cũng loại. */
    const eligibleProduct = x => !!String((x && x.sampleCode) || '').trim() && x && x.posActive === true;
    const productFilterMeta = rows => ({
      total: rows.length,
      eligible: rows.filter(eligibleProduct).length,
      excludedInactive: rows.filter(x => !(x && x.posActive === true)).length,
      excludedMissingSample: rows.filter(x => !String((x && x.sampleCode) || '').trim()).length
    });
    if (src === 'warehouse') {
      const showStock = !blind || (canDo(user, 'weigh') && url.searchParams.get('stock') === '1');
      const undMap = showStock ? soldUndeductedByName() : null;
      /* .47: picker kho gồm cả BÁN THÀNH PHẨM (chỉ xuất hiện qua phiếu chế
         biến, processIn > 0, chưa từng có phiếu Nhập) — thành phẩm của phiếu
         công đoạn trước phải chọn lại được làm đầu vào của phiếu sau. Sổ đối
         soát / "bán hôm nay" vẫn dùng warehouseEntries() như cũ. */
      let items = computeLedger().filter(e => e.fromInbound || e.processIn > 0);
      if (wh) items = items.filter(e => e.warehouse === wh);
      items.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      /* v150: lọc/xếp hạng/cắt limit trước khi dựng payload; tra POS
         qua chỉ mục mã, không quét toàn bộ danh mục cho từng mặt hàng. */
      let cand = items.map(e => {
        const codes = resolveProdCodes(e.code, e.name, e.warehouse);
        const pos = findPosItem(codes.sampleCode || codes.sku || e.code, e.name, e.warehouse);
        return { e, codes, pos, name: e.name, code: e.code, sku: codes.sku, sampleCode: codes.sampleCode,
          warehouse: e.warehouse, posActive: pos ? pos.posActive === true : null, posStatus: pos ? (pos.posStatus || (pos.posActive === false ? 'Không hoạt động' : 'Hoạt động')) : 'Chưa có trên POS' };
      });
      const filterMeta = productFilterMeta(cand);
      cand = cand.filter(eligibleProduct);
      if (q) cand = prodSearchSort(cand.filter(x => prodSearchMatch(x.name + ' ' + x.code + ' ' + x.sku + ' ' + x.sampleCode + ' ' + x.warehouse + ' ' + x.posStatus, q)), q);
      const limit = Math.min(20, Math.max(1, parseInt(url.searchParams.get('limit') || '20') || 20));
      cand = cand.slice(0, limit);
      const out = cand.map(({ e, codes, pos, posStatus }) => {
        const base = { key: 'wh:' + entryKeyOf(e.warehouse, e.code, e.name), warehouse: e.warehouse, code: e.code, name: e.name, label: e.name, variant: (pos && pos.variant) || '', attribute: (pos && pos.variant) || '', unit: e.unit || (pos && pos.unit) || '', sku: codes.sku, sampleCode: codes.sampleCode, fromProcess: !e.fromInbound && e.processIn > 0,
          posActive: pos ? pos.posActive !== false : null, posStatus,
          barcode: pos ? (pos.barcode || '') : '',
          stock: blind ? null : (pos && pos.stock != null ? Number(pos.stock) : null),
          posStock: blind ? null : (pos ? Number(pos.stock) || 0 : null),
          price: pos && pos.price ? Number(pos.price) || 0 : 0,
          imageUrl: pos ? (pos.imageUrl || pos.image || '') : '',
          incoming: pos && pos.incoming != null ? Number(pos.incoming) : null,
          weight: pos ? (pos.weight || '') : '' };
        if (!showStock) return base;
        const und = undMap.get(normProdName(e.name)) || 0;
        return { ...base, balance: e.stock, actualStock: round3(e.stock - und),
          sellable: pos && pos.sellable != null ? Number(pos.sellable) : null };
      });
      return send(res, 200, { items: out, filterMeta }, { etag: true });
    }
    const hideNums = blind; /* Kho/Sale chương trình được xem tồn picker; chỉ blind mới che số. */
    /* 1.291126.100: nguồn picker POS = state.posSyncStockItems
       (tab TỒN_KHO_POS / bảng pos_stock_snapshot — đồng bộ tồn kho MỚI
       NHẤT do chính app ghi, nạp ở loadKho). .102: đây là nguồn DUY
       NHẤT — snapshot rỗng thì danh mục RỖNG kèm posNote nói rõ lý do
       (chưa đồng bộ được tồn POS), KHÔNG còn lùi về state.backup.items
       của file DATA BASE BACKUP đã cắt. posUpdatedAt theo
       khoPosCatalog() (mốc snapshot đồng bộ mới). */
    const srcItems = state.posSyncStockItems || [];
    /* .37 (Đ9): memoize mảng items đã map theo (khoGen + mốc snapshot
       posStockUpdatedAt + chế độ mù số): mốc không đổi → trả bản đệm,
       không map lại toàn bộ snapshot mỗi lần mở form phiếu. */
    const posMemoKey = (state.khoGen || 0) + '|' + (state.posStockUpdatedAt || '') + '|' + (hideNums ? 'blind' : 'full') + '|' + (blind ? 'b1' : 'b0');
    let items;
    if (posPickerMemo.key === posMemoKey && posPickerMemo.items) items = posPickerMemo.items;
    else {
      const store = blind ? null : storeStockByPosKey();
      items = srcItems.map(i => {
        const st = store ? (store.get((i.sampleCode || i.sku || '') + '\u0002' + normProdName(productLabel(i, null)))
          || store.get((i.sku || '') + '\u0002' + normProdName(i.name || ''))) : null;
        const base = { key: i.key, sku: i.sku, name: i.name, variant: i.variant, label: productLabel(i, null), sampleCode: i.sampleCode, barcode: i.barcode, category: i.category, warehouse: i.warehouse, supplier: i.supplier,
          /* v3.71: trạng thái POS + đơn vị + tồn cửa hàng cho ô tìm nhập kho;
             hàng mới chưa có tồn cửa hàng vẫn chọn nhập được. */
          posActive: i.posActive !== false, posStatus: i.posStatus || (i.posActive === false ? 'Không hoạt động' : 'Hoạt động'),
          unit: (st && st.unit) || i.unit || 'Kg',
          storeStock: blind ? undefined : (st ? st.stock : null), storeUnit: st ? (st.unit || '') : '',
          attribute: i.variant || '', price: i.price ? Number(i.price) || 0 : 0,
          imageUrl: i.imageUrl || i.image || '',
          incoming: i.incoming != null ? Number(i.incoming) : null,
          weight: i.weight || '' };
        return hideNums ? base : { ...base, stock: i.stock, sellable: i.sellable };
      });
      items = items.filter(eligibleProduct);
      posPickerMemo = { key: posMemoKey, items };
    }
    const filterMeta = productFilterMeta(srcItems);
    const limit = Math.min(20, Math.max(1, parseInt(url.searchParams.get('limit') || '20') || 20));
    let outItems = khoCatalogSearch(items, q, limit);
    if (q && outItems.length < limit) {
      const seen = new Set(outItems.map(i => (i.sampleCode || i.sku || '') + '|' + normProdName(i.label || i.name || '')));
      for (const e of computeLedger().filter(x => x.fromInbound || x.processIn > 0)) {
        if (outItems.length >= limit) break;
        const codes = resolveProdCodes(e.code, e.name, e.warehouse);
        const pos = findPosItem(codes.sampleCode || codes.sku || e.code, e.name, e.warehouse);
        if (!eligibleProduct({ sampleCode: codes.sampleCode, posActive: pos ? pos.posActive === true : null })) continue;
        const key = (codes.sampleCode || codes.sku || '') + '|' + normProdName(e.name);
        if (seen.has(key)) continue;
        if (!prodSearchMatch(e.name + ' ' + e.code + ' ' + codes.sku + ' ' + codes.sampleCode + ' ' + e.warehouse, q)) continue;
        seen.add(key);
        outItems.push({ key: 'wh:' + entryKeyOf(e.warehouse, e.code, e.name), sku: codes.sku, name: e.name, label: e.name, variant: '', attribute: '',
          sampleCode: codes.sampleCode, barcode: pos.barcode || '', warehouse: e.warehouse, unit: e.unit || 'Kg',
          posActive: true, posStatus: pos.posStatus || 'Hoạt động', storeStock: blind ? undefined : e.stock,
          stock: blind ? null : (pos.stock != null ? Number(pos.stock) : e.stock),
          attribute: pos.variant || '', price: pos.price ? Number(pos.price) || 0 : 0,
          imageUrl: pos.imageUrl || pos.image || '',
          incoming: pos.incoming != null ? Number(pos.incoming) : null,
          weight: pos.weight || '',
          sellable: blind ? null : (pos.sellable != null ? Number(pos.sellable) : null) });
      }
    }
    return send(res, 200, { items: outItems.slice(0, 20), filterMeta, posUpdatedAt: khoPosCatalog().updatedAt, posNote: items.length ? '' : 'Chưa có sản phẩm đang hoạt động có mã mẫu trong danh mục Neon Kho — Admin đồng bộ sản phẩm POS trong Cài đặt → Kết nối, rồi mở lại form.' });
  
  } finally { if (deps.__set_posPickerMemo) deps.__set_posPickerMemo(posPickerMemo); }
}

async function khoApiKhoStockCardGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { buildCanon, canAct, canDo, computeLedger, dispProdName, entryKeyOf, ledgerExtra, needUser, normProdName, posStockByProdKey, refreshKho, resolveProdCodes, send } = deps;

    if (!needUser(req, res)) return;
    if (!canDo(user, 'kho-inventory') && !['kho-inbound', 'kho-outbound', 'kho-stocktake', 'kho-processing'].some(f => canAct(user, f))) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem mục này.' });
    await refreshKho(false); // .81: đệm Kho TTL 25s
    const wh = String(url.searchParams.get('warehouse') || '');
    const code = String(url.searchParams.get('code') || '');
    const name = String(url.searchParams.get('name') || '');
    const entries = computeLedger();
    const canon = buildCanon();
    const canonCode = canon.get(code) || code || '';
    const e = entries.find(x => x.warehouse === wh && x.code === canonCode && normProdName(x.name) === normProdName(name))
      || entries.find(x => x.code === canonCode && normProdName(x.name) === normProdName(name))
      || entries.find(x => x.code === canonCode);
    const key = e ? entryKeyOf(e.warehouse, e.code, e.name) : entryKeyOf(wh, canonCode, name);
    const events = (ledgerExtra.eventsByKey.get(key) || []).slice()
      .sort((a, b) => b.timeKey.localeCompare(a.timeKey) || b.code.localeCompare(a.code))
      .map(ev => ({ at: ev.at, type: ev.type, code: ev.code, by: ev.by, delta: ev.delta, balanceAfter: ev.balanceAfter, counted: ev.counted, book: ev.book }));
    const pos = posStockByProdKey().get((e ? e.code : canonCode) + '\u0002' + normProdName(e ? e.name : name));
    const codes = resolveProdCodes(e ? e.code : canonCode, e ? e.name : name, e ? e.warehouse : wh);
    const entry = e
      ? { warehouse: e.warehouse, code: e.code, name: e.name, unit: e.unit, sku: codes.sku, sampleCode: codes.sampleCode, stock: e.stock, totalIn: e.totalIn, totalOut: e.totalOut, processIn: e.processIn, posStock: pos ? pos.stock : 0 }
      : { warehouse: wh, code: canonCode, name: dispProdName(name), unit: '', sku: codes.sku, sampleCode: codes.sampleCode, stock: 0, totalIn: 0, totalOut: 0, processIn: 0, posStock: pos ? pos.stock : 0 };
    return send(res, 200, { entry, events });
  }

async function khoApiKhoReconGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { isAdmin, khoDeductReview, khoDeducted, khoReconDeductionOf, needFeatureAny, refreshKho, salesDataFor, send, state, todayKey } = deps;

    /* Đọc: nhân viên kho qua 'kho-recon', Admin qua màn số liệu 'kho-stats-recon'. */
    if (!needFeatureAny(req, res, ['kho-recon', 'kho-stats-recon'])) return;
    await refreshKho(false); // .81: đệm Kho TTL 25s
    const date = String(url.searchParams.get('date') || todayKey());
    const expected = [...new Set(state.khoPosExpected.filter(o => o.dateKey === date).map(o => o.orderId))];
    const scannedRows = [];
    for (const s of state.khoSlips) if (s.type === 'recon' && s.dateKey === date) for (const l of s.lines || []) if (l.code) scannedRows.push(l.code);
    const scannedSet = new Set(scannedRows);
    const expSet = new Set(expected);
    const sessions = state.khoSlips.filter(s => s.type === 'recon').slice(0, 10).map(s => {
      const c = JSON.parse(JSON.stringify(s)); delete c.rowRefs;
      for (const l of c.lines || []) { const rec = state.khoPosOrderById.get(String(l.code || '').trim()); l.source = rec ? (rec.source || '') : ''; l.productsText = rec ? (rec.productsText || '') : ''; }
      c.deduction = khoReconDeductionOf(s);
      return c;
    });
    return send(res, 200, {
      date, sales: salesDataFor(date),
      stats: {
        expectedCount: expected.length, scannedRows: scannedRows.length, scannedDistinct: scannedSet.size,
        missing: expected.filter(c => !scannedSet.has(c)), extra: [...scannedSet].filter(c => !expSet.has(c)),
        duplicates: scannedRows.length - scannedSet.size
      },
      sessions, deductedCount: Object.keys(khoDeducted()).length,
      /* v3.10: phần đã trừ qua cân hiện rõ ở màn đối soát (không trừ lại). */
      weighDeducted: Object.entries(state.weighDeducted || {}).flatMap(([orderId, arr]) => arr.map(w => ({ orderId, ...w }))),
      review: isAdmin(user) ? khoDeductReview() : [],
      posError: state.khoPosError, error: state.khoTablesError
    }, { etag: true });
  }

async function khoApiKhoDeductReviewDismissPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, khoDeductReview, needAdmin, readBody, saveKhoDeductReview, send } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const review = khoDeductReview().filter(x => x.id !== String(b.id || ''));
    await saveKhoDeductReview(review);
    audit(req, user, 'Kho — bỏ qua dòng chờ trừ kho', String(b.id || ''));
    return send(res, 200, { ok: true, review });
  }

async function khoApiKhoUndeductedGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { khoOrdersWideById, needFeature, refreshKho, send, soldUndeductedDetail } = deps;

    if (!needFeature(req, res, 'kho-dashboard')) return;
    await refreshKho(false); // .81: đệm Kho TTL 25s
    const rq = String(url.searchParams.get('range') || 'today');
    const range = ['today', 'yesterday', '7d', '30d', '90d', 'all'].includes(rq) ? rq : 'today';
    /* .37 (⛔1b): 'all' cũ nay là cửa sổ 90 NGÀY — nguồn đơn nạp lười
       riêng (khoOrdersWideById) vì state chỉ giữ 35 ngày (Đ8); các
       range ≤ 30 ngày tính thẳng từ state như cũ. */
    if (range === 'all' || range === '90d') {
      const byId = await khoOrdersWideById();
      return send(res, 200, soldUndeductedDetail('90d', byId));
    }
    return send(res, 200, soldUndeductedDetail(range));
  }

async function khoApiKhoDiscardMonthGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { needFeature, refreshKho, round3, send, state, todayKey } = deps;

    if (!needFeature(req, res, 'kho-dashboard')) return;
    await refreshKho(false); // .81: đệm Kho TTL 25s
    const mq = String(url.searchParams.get('month') || '');
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(mq) ? mq : todayKey().slice(0, 7);
    const dim = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
    const dayMap = new Map();
    let tOut = 0, tOutAll = 0, tPDis = 0, tPIn = 0;
    for (const s of state.khoSlips) {
      if (!s.dateKey || s.dateKey.slice(0, 7) !== month) continue;
      if (s.type !== 'out' && s.type !== 'process') continue;
      let cell = dayMap.get(s.dateKey);
      if (!cell) { cell = { out: 0, proc: 0 }; dayMap.set(s.dateKey, cell); }
      for (const l of s.lines) {
        if (l.voided) continue;
        if (s.type === 'out') { const q = l.qty || 0; tOutAll += q; if (s.exportType === 'Hủy hàng hỏng') { tOut += q; cell.out += q; } }
        else { const d = l.discard || 0; tPIn += l.inputQty || 0; tPDis += d; cell.proc += d; }
      }
    }
    const days = [];
    for (let d = 1; d <= dim; d++) {
      const key = month + '-' + String(d).padStart(2, '0');
      const v = dayMap.get(key) || { out: 0, proc: 0 };
      days.push({ date: key, outQty: round3(v.out), procQty: round3(v.proc) });
    }
    return send(res, 200, {
      month, days,
      totals: { outQty: round3(tOut), outTotal: round3(tOutAll), outPct: tOutAll ? +(tOut / tOutAll * 100).toFixed(1) : null, procQty: round3(tPDis), procInput: round3(tPIn), procPct: tPIn ? +(tPDis / tPIn * 100).toFixed(1) : null }
    });
  }

async function khoApiKhoDashboardGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { computeLedger, entryKeyOf, khoDiscardTotals, khoHeldQtyMap, khoPosCatalog, khoSummaryCounts, khoThresholdOf, khoThresholdsDb, needFeature, normUnitKey, refreshKho, round3, send, state, todayKey } = deps;

    if (!needFeature(req, res, 'kho-dashboard')) return;
    await refreshKho(false); // .81: đệm Kho TTL 25s — mở màn Tổng quan Kho trong TTL = 0 lượt đọc Sheets
    const from = url.searchParams.get('from') || todayKey(), to = url.searchParams.get('to') || todayKey();
    const inRange = s => (s.dateKey || '') >= from && (s.dateKey || '') <= to;
    const slips = state.khoSlips.filter(inRange);
    /* v150 compact cho Trang chủ Kho: chỉ đếm phiếu + hiệu suất chế
       biến mà màn hình dùng; không tính/gửi byDay, danh sách hết tồn/
       tồn thấp, phiếu gần đây, hủy và phiếu chờ xác nhận POS. */
    if (url.searchParams.get('compact') === '1') {
      let cIn = 0, cFin = 0, cBatches = 0, cYIn = 0, cYFin = 0;
      const counts = { in: 0, out: 0, check: 0, process: 0, recon: 0 };
      for (const sl of slips) {
        if (counts[sl.type] !== undefined) counts[sl.type]++;
        if (sl.type !== 'process') continue;
        cBatches++;
        for (const l of sl.lines) {
          if (l.voided) continue;
          const fin = l.v2 ? (Number(l.finishedQty) || 0) : (Number(l.usable) || 0);
          cIn += l.inputQty || 0; cFin += fin;
          if (!l.v2 || l.sameUnit) { cYIn += l.inputQty || 0; cYFin += fin; }
        }
      }
      /* v31: dashboard compact dùng đúng summary một nguồn/một mốc. */
      const cSum = await khoSummaryCounts();
      const cThresholds = await khoThresholdsDb().catch(() => []);
      return send(res, 200, {
        counts, summary: cSum, lowStockCount: cSum.lowStock, mismatchCount: cSum.mismatch,
        stockAlertCount: cSum.stockAlerts, heldQty: cSum.heldQty, thresholds: cThresholds,
        process: { input: round3(cIn), finished: round3(cFin), batches: cBatches,
          yieldPct: cYIn ? +(cYFin / cYIn * 100).toFixed(1) : null },
        posUpdatedAt: khoPosCatalog().updatedAt, error: state.khoTablesError
      }, { etag: true });
    }
    const byDay = {};
    /* .27: byDay LOẠI dòng đã void (trước .27 cộng cả dòng void — lệch
       quy tắc slipQty .64). Khối hủy của khoảng KHÔNG tính tại đây
       nữa: từ .28 dùng hàm dùng chung khoDiscardTotals (định nghĩa ở
       nhóm hàm Dashboard) — cùng công thức .27, một nguồn duy nhất. */
    for (const s of slips) { if (!byDay[s.dateKey]) byDay[s.dateKey] = { date: s.dateKey, inQty: 0, outQty: 0 }; for (const l of s.lines) { if (l.voided) continue; if (s.type === 'in') byDay[s.dateKey].inQty += l.qty || 0; if (s.type === 'out') byDay[s.dateKey].outQty += l.qty || 0; } }
    let pIn = 0, pFin = 0, pDis = 0, pLeft = 0, batches = 0, yIn = 0, yFin = 0;
    /* .47 (đặc tả mục 3.9): hiệu suất tính từ THÀNH PHẨM THẬT của mô hình 2;
       phiếu cũ (v1) chưa có thành phẩm tường minh trong cùng nghĩa → dùng
       "Dùng được" như trước để số lịch sử không nhảy. yieldPct CHỈ tính
       trên các dòng CÙNG ĐVT vào/ra (yIn/yFin): dòng đổi ĐVT (chai → hộp)
       cộng vào tỷ lệ sẽ cho % vô nghĩa (>100%). */
    for (const s of slips.filter(s => s.type === 'process')) { batches++; for (const l of s.lines) { if (l.voided) continue; /* .27: dòng chế biến đã void không vào tổng (thống nhất computeLedger .64) */ const fin = l.v2 ? (Number(l.finishedQty) || 0) : (Number(l.usable) || 0); pIn += l.inputQty || 0; pFin += fin; pDis += l.discard || 0; pLeft += Number(l.leftover) || 0; if (!l.v2 || l.sameUnit) { yIn += l.inputQty || 0; yFin += fin; } } }
    const ledger = computeLedger().filter(e => e.fromInbound);
    let dashThresholds = [];
    try { dashThresholds = await khoThresholdsDb(); } catch (e) { /* chưa đặt/đọc lỗi = không sắp hết */ }
    const dashThMap = new Map(dashThresholds.map(x => [normUnitKey(x.unit), x.threshold]));
    const dashHeldMap = await khoHeldQtyMap();
    const dashHeldQty = round3([...dashHeldMap.values()].reduce((a, x) => a + x, 0));
    const dashLow = ledger.filter(e => { const th = khoThresholdOf(dashThMap, e.unit); return th != null && e.stock > 0 && e.stock <= th; })
      .map(e => ({ ...e, threshold: khoThresholdOf(dashThMap, e.unit), heldQty: dashHeldMap.get(entryKeyOf(e.warehouse, e.code, e.name)) || 0 }));
    /* .68: phiếu nhập CHƯA xác nhận nhập POS — TOÀN THỜI GIAN (không
       theo khoảng from/to của các số khác) + riêng hôm nay; phiếu đã
       hủy toàn bộ không đếm (không còn gì để xác nhận). */
    const posUnc = state.khoSlips.filter(s => s.type === 'in' && !s.voidAll && !(s.posConfirm && s.posConfirm.confirmed));
    return send(res, 200, {
      posUnconfirmed: { total: posUnc.length, today: posUnc.filter(s => s.dateKey === todayKey()).length },
      counts: { in: slips.filter(s => s.type === 'in').length, out: slips.filter(s => s.type === 'out').length, check: slips.filter(s => s.type === 'check').length, process: slips.filter(s => s.type === 'process').length, recon: slips.filter(s => s.type === 'recon').length },
      byDay: Object.values(byDay).sort((a, b) => a.date.localeCompare(b.date)),
      process: { input: round3(pIn), finished: round3(pFin), usable: round3(pFin), discard: round3(pDis), leftover: round3(pLeft), loss: round3(pIn - pFin - pDis - pLeft), batches, yieldPct: yIn ? +(yFin / yIn * 100).toFixed(1) : null },
      /* .27: khối HỦY của khoảng from/to cho 2 thẻ liền nhau ở Tổng quan
         kho — tính server cho thống nhất. Từ .28: qua hàm dùng chung
         khoDiscardTotals — procQty/procInput của hàm khớp đúng pDis/pIn
         của khối process ở trên (cùng quy tắc loại dòng void). */
      discard: khoDiscardTotals(from, to),
      outStock: ledger.filter(e => e.stock <= 0), lowStock: dashLow, lowStockCount: dashLow.length,
      heldQty: dashHeldQty, thresholds: dashThresholds,
      /* .37 (Đ1): BỎ field undeducted khỏi payload dashboard — client
         Tổng quan kho KHÔNG đọc field này (panel "Đã bán chưa trừ kho"
         tự gọi /api/kho/undeducted riêng), bản cũ tính quét toàn bộ
         đơn 90 ngày + phát lại sổ chỉ để gửi thừa. */
      recent: state.khoSlips.slice(0, 10).map(s => ({ code: s.code, type: s.type, createdAt: s.createdAt, creatorName: s.creatorName, warehouse: s.warehouse, lines: s.lines.length })),
      posProducts: khoPosCatalog().count, posActiveProducts: khoPosCatalog().activeCount, posInactiveProducts: khoPosCatalog().inactiveCount, posUpdatedAt: khoPosCatalog().updatedAt, error: state.khoTablesError, /* .78: từ snapshot đồng bộ POS mới */
      headerWarn: state.khoHeaderWarn || '' /* .65: cảnh báo tiêu đề tab Kho lệch khuôn (xem loadKho) */
    });
  }

async function khoApiKhoSlipsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { buildCanon, canKhoApproveU, dbEnsureWeighSchema, dbQuery, deptEnvConfigured, isAdmin, khoReconDeductionOf, khoSlipsSummary, needFeatureAny, normProdName, posItemsPreferred, productLabel, refreshKho, send, state } = deps;

    const typeRaw = String(url.searchParams.get('type') || '');
    const type = ({ nhap: 'in', xuat: 'out', kiem: 'check', 'che-bien': 'process', process: 'process', in: 'in', out: 'out', check: 'check', recon: 'recon' })[typeRaw] || (typeRaw === 'can' || typeRaw === 'weigh' ? 'weigh' : '');
    /* Đọc: nhân viên kho qua tính năng thao tác, Admin qua màn số liệu kho-stats-* tương ứng. */
    const feats = { in: ['kho-inbound', 'kho-stats-in', 'kho-pos-confirm'], out: ['kho-outbound', 'kho-stats-out'], check: ['kho-stocktake', 'kho-stats-check'], process: ['kho-processing', 'kho-stats-process'], recon: ['kho-recon', 'kho-stats-recon'], weigh: ['kho-history', 'weigh'], '': ['kho-history'] }; /* .68: Kế toán đọc phiếu nhập qua 'kho-pos-confirm' để làm hàng đợi xác nhận POS */
    if (!canKhoApproveU(user) && !needFeatureAny(req, res, feats[type] || ['kho-history'])) return;
    await refreshKho(false); // .81: đệm Kho TTL 25s
    const from = String(url.searchParams.get('from') || ''), to = String(url.searchParams.get('to') || '');
    /* v59: dateKey thiếu thì suy từ createdAt (yyyy-mm-dd hoặc dd/mm/yyyy)
       để lọc Kỳ Hôm nay không lọt phiếu cũ/thiếu date_key. */
    const slipDateKey = (x) => {
      if (x.dateKey) return x.dateKey;
      const t = String(x.createdAt || x.time || '');
      let m = t.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + '-' + m[2] + '-' + m[3];
      m = t.match(/(\d{2})\/(\d{2})\/(\d{4})/); if (m) return m[3] + '-' + m[2] + '-' + m[1];
      m = String(x.code || '').match(/-(\d{2})(\d{2})(\d{2})-/);
      return m ? '20' + m[3] + '-' + m[2] + '-' + m[1] : '';
    };
    /* 22/12: tổng theo loại TRONG KỲ from/to (không theo bộ lọc type),
       đếm trên sổ đã nạp đệm + 1 truy vấn COUNT phiếu cân — không kéo
       toàn bộ phiếu cân/phiếu kho từ Neon khi lọc kỳ. */
    const inPeriod = state.khoSlips.filter(s => (!from || slipDateKey(s) >= from) && (!to || slipDateKey(s) <= to));
    let weighTotal = 0;
    if (deptEnvConfigured('kho')) {
      try {
        await dbEnsureWeighSchema();
        const fromMs = from ? Date.parse(from + 'T00:00:00+07:00') : 0;
        const toMs = to ? Date.parse(to + 'T00:00:00+07:00') + 86400000 : 0;
        const wr = await dbQuery(
          `SELECT COUNT(*) AS c FROM weigh_requests WHERE deleted_ms = 0
             AND ($1::bigint = 0 OR created_ms >= $1) AND ($2::bigint = 0 OR created_ms < $2)`,
          [fromMs || 0, toMs || 0], 'kho');
        weighTotal = Number(wr.rows[0].c) || 0;
      } catch (e) { console.error('Đếm phiếu cân theo kỳ lỗi:', e.message); }
    }
    const totals = {
      in: inPeriod.filter(s => s.type === 'in').length,
      out: inPeriod.filter(s => s.type === 'out').length,
      process: inPeriod.filter(s => s.type === 'process').length,
      check: inPeriod.filter(s => s.type === 'check').length,
      weigh: weighTotal
    };
    totals.nhap = totals.in; totals.xuat = totals.out; totals.cheBien = totals.process;
    totals.kiem = totals.check; totals.can = totals.weigh;
    let slips = state.khoSlips;
    if (type && type !== 'weigh') slips = slips.filter(s => s.type === type);
    if (type === 'weigh') slips = [];
    if (from) slips = slips.filter(s => slipDateKey(s) >= from);
    if (to) slips = slips.filter(s => slipDateKey(s) <= to);
    /* .37 (Đ5): chip "Chưa xác nhận POS" của Lịch sử phiếu chuyển
       thành bộ lọc PHÍA SERVER (posUnconfirmed=1) — cùng điều kiện
       client vẫn lọc tới .36, nay lọc trên toàn tập trước phân trang
       nên số trang/tổng không lệch khi bật chip. */
    if (url.searchParams.get('posUnconfirmed') === '1') slips = slips.filter(s => s.type === 'in' && !s.voidAll && !(s.posConfirm && s.posConfirm.confirmed));
    /* v5.291226.58 Kế toán lọc phiếu phía server: trạng thái POS/kiểm,
       kho và tìm mã/sản phẩm/người tạo/ID POS trước phân trang 20. */
    const acctStatus = String(url.searchParams.get('acctStatus') || '');
    if (['pending','confirmed','returned'].includes(acctStatus)) {
      slips = slips.filter(s => {
        if (s.voidAll || s.cancelled) return false;
        if (s.type === 'in') {
          const pc = s.posConfirm || {};
          if (acctStatus === 'confirmed') return !!(pc.confirmed && pc.posSlipId);
          if (acctStatus === 'returned') return !!(pc.returned || pc.status === 'returned_to_warehouse');
          return !(pc.confirmed && pc.posSlipId) && !(pc.returned || pc.status === 'returned_to_warehouse');
        }
        if (s.type === 'check') {
          const v = String(s.checkStatus || s.approvalStatus || '').toLowerCase();
          if (acctStatus === 'confirmed') return v === 'approved';
          if (acctStatus === 'returned') return v === 'rejected';
          return v !== 'approved' && v !== 'rejected';
        }
        return false;
      });
    }
    const acctWarehouse = String(url.searchParams.get('warehouse') || '').trim();
    if (acctWarehouse) slips = slips.filter(s => String(s.warehouse || '') === acctWarehouse);
    const acctQ = String(url.searchParams.get('q') || '').trim().toLowerCase();
    if (acctQ) slips = slips.filter(s => {
      const pc = s.posConfirm || {};
      const hay = [s.code, s.creatorName, s.by, s.warehouse, pc.posSlipId,
        ...(s.lines || []).flatMap(l => [l.name, l.prod, l.finishedName, l.productName, l.sampleCode, l.code, l.sku])]
        .filter(Boolean).join(' ').toLowerCase();
      return hay.includes(acctQ);
    });
    const total = slips.length;
    /* .37 (Đ5): ?summary=1 — chỉ Admin (5 màn Số liệu): trả các tổng
       đã gộp theo đúng công thức client .36 (khoSlipsSummary), client
       không tải từng phiếu cho phần thẻ/bảng tổng nữa. */
    if (url.searchParams.get('summary') === '1') {
      if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xem được số liệu tổng hợp.' });
      return send(res, 200, { summary: khoSlipsSummary(type, slips), total });
    }
    /* .37 (Đ5): PHÂN TRANG PHÍA SERVER — có page/size thì chỉ cắt +
       deep-copy + bổ sung hiển thị cho ĐÚNG trang trả về (bản cũ sao
       chép sâu cả 300 phiếu rồi client tự cắt). Không kèm page/size
       → giữ khuôn cũ (300 phiếu đầu) cho các đường gọi còn lại. Đáp
       luôn kèm total/page/size/totalPages. */
    const hasPage = url.searchParams.has('page') || url.searchParams.has('size');
    let page = 1, sizeOut, totalPages, pageItems;
    if (hasPage) {
      /* size hợp lệ 1–100 (client chỉ gửi 30/50/100 theo helper phân
         trang chung); ngoài khoảng → mặc định 50. */
      const reqSize = parseInt(url.searchParams.get('size') || '50') || 50;
      sizeOut = reqSize >= 1 && reqSize <= 100 ? reqSize : 50;
      totalPages = Math.max(1, Math.ceil(total / sizeOut));
      page = Math.min(Math.max(1, parseInt(url.searchParams.get('page') || '1') || 1), totalPages);
      pageItems = slips.slice((page - 1) * sizeOut, page * sizeOut);
    } else {
      sizeOut = Math.min(total, 300); totalPages = 1;
      pageItems = slips.slice(0, 300);
    }
    /* Bổ sung hiển thị như app kho: Mã SP tra ngược POS cho từng dòng phiếu (mơ hồ → để trống);
       dòng đối soát kèm Nguồn đơn + Sản phẩm (POS) từ DON_DA_NHAN (.73) + khối trừ kho của phiên.
       Kiểm kho MÙ cho người không phải Admin: xoá tồn hệ thống/chênh lệch khỏi payload. */
    const canon = buildCanon();
    const skuByKey = new Map();
    for (const i of posItemsPreferred()) { /* .102: chỉ snapshot tươi — như mọi điểm tra cứu khác */
      if (!i.sku) continue;
      const c = canon.get(i.sampleCode || i.sku) || i.sampleCode || i.sku || '';
      const k = c + '\u0002' + normProdName(productLabel(i, null));
      let set = skuByKey.get(k); if (!set) { set = new Set(); skuByKey.set(k, set); }
      set.add(i.sku);
    }
    const out = pageItems.map(s => {
      const c = JSON.parse(JSON.stringify(s));
      delete c.rowRefs;
      if (!canKhoApproveU(user) && c.type === 'check') for (const l of c.lines) { delete l.systemStock; delete l.variance; delete l.matchStatus; }
      if (c.type === 'recon') {
        for (const l of c.lines || []) { const rec = state.khoPosOrderById.get(String(l.code || '').trim()); l.source = rec ? (rec.source || '') : ''; l.productsText = rec ? (rec.productsText || '') : ''; }
        c.deduction = khoReconDeductionOf(s);
      } else {
        for (const l of c.lines || []) {
          if (!l || (l.sampleCode === undefined && !l.name)) continue;
          /* .58: dòng Nhập đã LƯU Mã sản phẩm ở cột [12] thì dùng số đã
             lưu (không tra lại — giữ nguyên dữ kiện lúc tạo phiếu); dòng
             chưa có (phiếu cũ / loại phiếu khác) mới tra danh mục như cũ. */
          if (l.sku) continue;
          const cc = canon.get(l.sampleCode || '') || l.sampleCode || '';
          const set = skuByKey.get(cc + '\u0002' + normProdName(l.name || ''));
          l.sku = set && set.size === 1 ? [...set][0] : '';
        }
      }
      return c;
    });
    const acctToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const acctMeta = {
      pendingPos: state.khoSlips.filter(s => s.type === 'in' && !s.voidAll && !s.cancelled && !(s.posConfirm && s.posConfirm.confirmed && s.posConfirm.posSlipId) && !(s.posConfirm && (s.posConfirm.returned || s.posConfirm.status === 'returned_to_warehouse'))).length,
      checkPending: state.khoSlips.filter(s => s.type === 'check' && !s.voidAll && !s.cancelled && !['approved','rejected'].includes(String(s.checkStatus || s.approvalStatus || '').toLowerCase())).length,
      today: {
        in: state.khoSlips.filter(s => slipDateKey(s) === acctToday && s.type === 'in').length,
        out: state.khoSlips.filter(s => slipDateKey(s) === acctToday && s.type === 'out').length,
        process: state.khoSlips.filter(s => slipDateKey(s) === acctToday && s.type === 'process').length
      },
      warehouses: [...new Set(state.khoSlips.map(s => String(s.warehouse || '').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'))
    };
    return send(res, 200, { slips: out, total, page, size: sizeOut, totalPages, totals, acctMeta }, { etag: true });
  }

async function khoApiKhoSlipsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DRY_RUN, KHO_DEFAULT_STAGES, KHO_DEFAULT_WAREHOUSE, KHO_TABS, WRITABLE, addKhoUnit, apiValuesGet, apiValuesUpdate, appendKhoRows, audit, buildCanon, cleanInboundLines, computeLedger, connIds, ensureRequiredKhoUnits, entryKeyOf, findConvStandard, https, isAdmin, khoAvailability, khoHeldQtyMap, khoInboundInFlight, khoPgActive, khoPosCatalogBlock, khoWriteGuardError, ledgerBalanceOf, loadKho, needAct, normProdName, normUnit, normUnitKey, nowFull, parseSlipPhotos, posSyncCheckInboundSlip, procKeyOf, procWipState, processKhoReconDeduction, readBody, requireWritable, resolveSkuForLine, round3, send, slipCode, slipCodeNextFree, slipPhotoCell, stampSheetCache, state } = deps;
  let { khoInSkuHeaderOk } = deps;

  try {
    const b = await readBody(req);
    const type = ({ nhap: 'in', xuat: 'out', kiem: 'check', 'che-bien': 'process' })[b.type] || b.type;
    const feat = { in: 'kho-inbound', out: 'kho-outbound', check: 'kho-stocktake', process: 'kho-processing', recon: 'kho-recon' }[type];
    if (!feat) return send(res, 400, { error: 'Loại phiếu không hợp lệ.' });
    /* Admin chỉ kiểm soát số liệu — chặn cứng tạo phiếu / chốt phiên đối soát theo bộ phận,
       kể cả khi tài khoản Admin có grant đặc biệt (June chốt 29/11, v1.291126.12). */
    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin chỉ kiểm soát số liệu — tạo phiếu là việc của nhân viên kho.' });
    if (!needAct(req, res, feat)) return;
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    { const gErr = await khoWriteGuardError(); if (gErr) return send(res, 400, { error: gErr }); } /* .65: Sheet Kho đang đọc lỗi → không tạo phiếu trên sổ thiếu */
    const linesIn = Array.isArray(b.lines) ? b.lines : [];
    if (!linesIn.length) return send(res, 400, { error: 'Chưa có dòng nào trong phiếu.' });
    const PREFIX = { in: 'NH', out: 'XH', check: 'KK', process: 'CB', recon: 'DS' };
    let code = slipCode(PREFIX[type]); /* .95: let — có thể đổi sang mã đã xác nhận khi trùng mã (khối xử lý ngay trước lúc ghi) */
    const dt = nowFull();
    const wh = String(b.warehouse || '').trim() || KHO_DEFAULT_WAREHOUSE; /* nhap/xuat/kiem mac dinh 263 Hoang Van Thai */
    const rows = [];
    /* Ảnh chứng từ (chỉ Nhập/Xuất, .53): ref phải hợp lệ mới ghi phiếu —
       ảnh không hợp lệ → 400, KHÔNG ghi dòng nào (tránh phiếu lưu mà mất
       ảnh). Ô ảnh nằm ở cột bổ sung cuối cùng của từng tab. */
    let photoCell = '';
    if (type === 'in' || type === 'out' || type === 'check' || type === 'process') {
      /* v142: ảnh phiếu nhập/xuất tùy chọn; có đính kèm thì vẫn kiểm ref hợp lệ. */
      const pc = slipPhotoCell(b);
      if (pc === null) return send(res, 400, { error: 'Ảnh chứng từ đính kèm không hợp lệ (ảnh phải được tải lên Drive qua nút ảnh trong form trước khi tạo phiếu). Phiếu chưa được lưu.' });
      photoCell = pc;
    }
    /* 22/12: chặn sản phẩm ngoài danh mục POS snapshot (nếu snapshot
       có dữ liệu) cho nhập/xuất/kiểm + thành phẩm chế biến. */
    if (type === 'in' || type === 'out' || type === 'check') {
      const posBlock = khoPosCatalogBlock(linesIn);
      if (posBlock) return send(res, 400, { error: posBlock });
    } else if (type === 'process') {
      const posBlock = khoPosCatalogBlock(linesIn.filter(l => String((l && l.finishedName) || '').trim())
        .map(l => ({ name: l.finishedName, sampleCode: l.finishedSku })));
      if (posBlock) return send(res, 400, { error: posBlock });
    }
    let inboundReqId = '';
    if (type === 'in') {
      /* PHIẾU NHẬP NHIỀU DÒNG: kiểm tra TOÀN BỘ dòng trước khi ghi bất
         kỳ dòng nào (1 phiếu = nhiều dòng cùng mã, tồn cộng từng dòng
         qua computeLedger). Ảnh tùy chọn, trừ dòng bất thường: bắt
         buộc lý do (cleanInboundLines) + ít nhất 1 ảnh chứng từ. */
      if (!wh.trim()) return send(res, 400, { error: 'Chưa chọn kho nhập hàng.' });
      /* 22/12: nhà cung cấp KHÔNG bắt buộc khi nhập. */
      const expectedDate = String(b.expectedDate || '').trim();
      if (expectedDate && !/^\d{4}-\d{2}-\d{2}$/.test(expectedDate)) return send(res, 400, { error: 'Ngày về dự kiến không hợp lệ.' });
      inboundReqId = String(b.clientRequestId || '').trim();
      if (inboundReqId && !/^[A-Za-z0-9._-]{8,80}$/.test(inboundReqId)) return send(res, 400, { error: 'Mã chống trùng phiếu không hợp lệ — tải lại form rồi tạo phiếu.' });
      /* Chống trùng khi gửi lại (mất mạng/bấm đúp): cùng clientRequestId
         đã có phiếu → trả đúng mã phiếu cũ, không ghi thêm dòng nào. */
      if (inboundReqId) {
        const dup = state.khoSlips.find(s => s.type === 'in' && s.clientRequestId === inboundReqId);
        if (dup) return send(res, 200, { ok: true, code: dup.code, duplicate: true, source: khoPgActive() ? 'pg' : 'sheet' });
        if (khoInboundInFlight.has(inboundReqId)) return send(res, 409, { error: 'Phiếu này đang được tạo — chờ vài giây rồi kiểm tra Lịch sử phiếu, không bấm tạo lại.' });
      }
      const cleaned = cleanInboundLines(linesIn, state.khoUnits || []);
      if (cleaned.error) return send(res, 400, { error: cleaned.error });
      const inLines = cleaned.lines;
      if (inLines.some(l => l.abnormal) && !photoCell) {
        return send(res, 400, { error: 'Có dòng hàng bất thường — bắt buộc chụp/chọn ít nhất 1 ảnh chứng từ và ghi lý do bất thường ở dòng đó. Phiếu chưa được lưu.' });
      }
      /* ĐVT mới (chưa có trong danh mục) được lưu bền trước khi ghi
         phiếu; lưu ĐVT lỗi thì chưa ghi phiếu để không mất ĐVT. */
      const knownUnitKeys = new Set(ensureRequiredKhoUnits(state.khoUnits || []).map(normUnitKey));
      for (const l of inLines) {
        if (knownUnitKeys.has(normUnitKey(l.unit))) continue;
        try {
          const added = await addKhoUnit(l.unit);
          l.unit = added.unit;
          knownUnitKeys.add(normUnitKey(l.unit));
          if (added.created) audit(req, user, 'Thêm đơn vị tính Kho', added.unit);
        } catch (e) { return send(res, 400, { error: `Chưa lưu được ĐVT mới "${l.unit}": ${e.message} Phiếu chưa được lưu.` }); }
      }
      const slipNote = String(b.note || '').trim().slice(0, 1000);
      for (const l of inLines) {
        const grossKg = l.weighings.length ? round3(l.weighings.reduce((a, w) => a + w.gross, 0)) : 0;
        const tareKg = l.weighings.length ? round3(l.weighings.reduce((a, w) => a + w.tare, 0)) : 0;
        const ext = JSON.stringify({ v: 1, reqId: inboundReqId, slipNote, weighings: l.weighings, abnormal: l.abnormal, abnormalReason: l.abnormalReason, unitPrice: l.unitPrice || 0 });
        /* .58: cột [12] Mã sản phẩm tra từ danh mục POS, client sku dự
           phòng. [10] ghi chú dòng · [13–16] kg/bì/đơn giá/thành tiền ·
           [17] JSON chi tiết (cân từng lần/bất thường/chống trùng). */
        rows.push([code, wh, String(b.supplier || '').trim(), dt, expectedDate, l.name, l.sampleCode, l.qty, l.unit, user.name, l.note || '', photoCell, resolveSkuForLine(l.sampleCode, l.name) || l.sku, grossKg || '', tareKg || '', l.unitPrice || '', l.total || '', ext]);
      }
    } else if (type === 'out') {
      /* CHẶN CỨNG VƯỢT TỒN cho phiếu Xuất (v1.291126.47 — đặc tả mục 3.6):
         cùng cơ chế với phiếu Chế biến — tổng SL xuất của từng sản phẩm
         (gộp dòng trùng) không vượt TỒN THỰC TẾ tại kho đã chọn. Phiếu xuất
         TỰ ĐỘNG của đối soát đi đường riêng (processKhoReconDeduction ghi
         thẳng tab, không qua endpoint này) nên không bị ảnh hưởng. */
      for (const l of linesIn) {
        if (!String(l.name || '').trim()) return send(res, 400, { error: 'Phiếu xuất có dòng chưa chọn sản phẩm.' });
        if (!(Number(l.qty) > 0)) return send(res, 400, { error: `Dòng "${l.name}": số lượng xuất phải lớn hơn 0.` });
        if (!String(l.unit || '').trim()) return send(res, 400, { error: `Dòng "${l.name}": chưa chọn ĐVT tính.` });
      }
      const canonO = buildCanon();
      const availO = khoAvailability(wh);
      const heldMapO = await khoHeldQtyMap(); /* giữ tạm cân trừ khỏi khả dụng */
      const needO = new Map();
      for (const l of linesIn) {
        const q = Number(l.qty) || 0;
        if (!(q > 0)) continue;
        const rawCode = String(l.sampleCode || '').trim();
        const k = entryKeyOf(wh, canonO.get(rawCode) || rawCode, l.name || '');
        const cur = needO.get(k) || { qty: 0, name: l.name || '', unit: String(l.unit || '').trim() };
        cur.qty = round3(cur.qty + q);
        needO.set(k, cur);
      }
      const fmtQtyO = n => round3(n).toLocaleString('vi-VN');
      for (const [k, n] of needO) {
        const have = availO.get(k) || { stock: 0, actual: 0 };
        const held = heldMapO.get(k) || 0;
        const available = round3(have.actual - held);
        if (n.qty > available + 1e-9) return send(res, 400, { error: `Vượt tồn, báo quản lí. "${n.name}"${n.unit ? ' (' + n.unit + ')' : ''} tại kho đang chọn chỉ còn khả dụng ${fmtQtyO(available)} (tồn sổ ${fmtQtyO(have.stock)}${held ? ', đang giữ tạm cân ' + fmtQtyO(held) : ''}), phiếu xuất cần ${fmtQtyO(n.qty)}.` });
      }
      for (const l of linesIn) rows.push([code, wh, String(b.exportType || ''), String(b.recipient || ''), dt, l.name || '', l.sampleCode || '', Number(l.qty) || 0, l.unit || '', String(b.note || l.note || ''), user.name, '', '', '', photoCell]);
    } else if (type === 'check') {
      /* 22/12: kiểm nhiều dòng + kho + ĐVT + ảnh + ghi chú; lưu CHỜ
         DUYỆT (Kế toán/Giám đốc/Admin), KHÔNG đổi tồn lúc lưu.
         Chênh lệch = đếm − tồn sổ lưu theo từng dòng. */
      const ledgerForUnit = computeLedger();
      for (const l of linesIn) {
        if (!String(l.name || '').trim()) return send(res, 400, { error: 'Phiếu kiểm có dòng chưa chọn sản phẩm.' });
        const countedRaw = l.counted != null && l.counted !== '' ? l.counted : (l.qty != null && l.qty !== '' ? l.qty : l.count);
        if (countedRaw == null || countedRaw === '' || !(Number(countedRaw) >= 0)) return send(res, 400, { error: `Dòng "${l.name}": số đếm thực tế chưa đúng.` });
        l._counted = Number(countedRaw);
        let unit = String(l.unit || '').trim();
        if (!unit) {
          const hit = ledgerForUnit.find(e => e.warehouse === wh && normProdName(e.name) === normProdName(l.name));
          unit = (hit && hit.unit) || '';
        }
        if (!unit) return send(res, 400, { error: `Dòng "${l.name}": chưa chọn ĐVT.` });
        l._unit = unit;
      }
      for (const l of linesIn) {
        const ss = ledgerBalanceOf(wh, l.sampleCode || '', l.name || ''), c = l._counted, v = round3(c - ss);
        rows.push([code, wh, dt, l.sampleCode || '', l.name || '', ss, c, v, String(b.note || l.note || ''), user.name,
          'Chờ duyệt kiểm', '', l._unit, photoCell, 'pending', '', '', '', String(b.supplier || '').trim()]);
      }
    } else if (type === 'process') {
      /* PHIẾU CHẾ BIẾN MÔ HÌNH 2 — KIỂM SOÁT NGUYÊN LIỆU (v1.291126.47,
         đặc tả đã duyệt 01/12): 1 phiếu = 1 CÔNG ĐOẠN; nguyên liệu vào ghi
         theo TỪNG LẦN CÂN (app cộng tổng); đầu ra tường minh THÀNH PHẨM /
         DƯ / HỦY (bỏ hẳn "Dùng được" tự khai); hủy > 0 bắt buộc LÝ DO + ẢNH
         bằng chứng đã tải qua /api/kho/photo; đổi ĐVT được (chai → hộp)
         kèm TỶ LỆ QUY ĐỔI thực tế + đối chiếu ĐỊNH MỨC (chỉ báo lệch,
         không chặn). Các chốt chặn cứng phía server:
         (a) SL vào (gộp dòng trùng sản phẩm) ≤ TỒN THỰC TẾ tại kho — đặc
             tả 3.5 (bản .46 chặn theo tồn sổ; .47 đổi cơ số theo chốt mới,
             lỗi kèm cả tồn thực tế + tồn sổ);
         (b) cùng ĐVT vào/ra: Thành phẩm + Dư + Hủy ≤ Vào — đặc tả 3.4,
             hao hụt không bao giờ âm;
         (c) mốc "sau công đoạn" (tùy chọn — 3.1) phải nằm trong [0, Vào].
         Định danh sản phẩm khớp đúng sổ kho: kho + mã đã chuẩn hoá + tên
         đã chuẩn hoá. Vi phạm → 400 kèm số, KHÔNG ghi dòng nào xuống Sheet. */
      const stage = String(b.stage || '').trim();
      if (!stage) return send(res, 400, { error: 'Phiếu chế biến phải chọn công đoạn (1 phiếu = 1 công đoạn).' });
      const stages = state.khoStages || KHO_DEFAULT_STAGES;
      if (stages.length && !stages.some(s => s.toLowerCase() === stage.toLowerCase())) return send(res, 400, { error: `Công đoạn "${stage}" không có trong danh mục công đoạn. Chọn lại từ danh mục (Admin quản trong Cài đặt Kho).` });
      const fmtQtyP = n => round3(n).toLocaleString('vi-VN');
      const cleanWeighings = w => (Array.isArray(w) ? w : [])
        .map(x => ({ q: round3(Number(x && (x.q != null ? x.q : x.qty)) || 0), b: Math.max(0, Math.floor(Number(x && x.b) || 0)) }))
        .filter(x => x.q > 0);
      const lines = linesIn.map((l, idx) => {
        const wIn = cleanWeighings(l.weighings || l.inputWeighings);
        const wFin = cleanWeighings(l.finishedWeighings);
        const iq = wIn.length ? round3(wIn.reduce((a, x) => a + x.q, 0)) : (Number(l.inputQty) || 0);
        const fq = wFin.length ? round3(wFin.reduce((a, x) => a + x.q, 0)) : (Number(l.finishedQty != null ? l.finishedQty : l.posQty) || 0);
        return {
          idx, name: String(l.name || ''), sampleCode: String(l.sampleCode || ''),
          inputQty: iq, inputUnit: String(l.inputUnit || '').trim(), weighings: wIn,
          afterStageQty: (l.afterStageQty === '' || l.afterStageQty == null) ? null : Number(l.afterStageQty),
          finishedSku: String(l.finishedSku || ''), finishedName: String(l.finishedName || ''),
          finishedQty: fq, finishedUnit: String(l.finishedUnit || '').trim(), finishedWeighings: wFin,
          leftover: Number(l.leftover) || 0, discard: Number(l.discard) || 0,
          inQtyConv: Number(l.inQtyConv) > 0 ? round3(Number(l.inQtyConv)) : null,
          discardReason: String(l.discardReason || l.reason || '').trim(),
          discardPhotoFileId: String(l.discardPhotoFileId || '').trim(), discardPhotoUrl: String(l.discardPhotoUrl || '').trim()
        };
      });
      for (const l of lines) {
        if (!l.name) return send(res, 400, { error: `Dòng ${l.idx + 1}: chưa chọn nguyên liệu.` });
        if (!(l.inputQty > 0)) return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): chưa nhập lượng nguyên liệu vào (theo các lần cân).` });
        if (l.leftover < 0 || l.discard < 0 || l.finishedQty < 0) return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): số lượng đầu ra không được âm.` });
        if (l.finishedQty > 0 && !l.finishedName) return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): có SL thành phẩm nhưng chưa chọn thành phẩm từ danh mục.` });
        if (l.afterStageQty != null && !(l.afterStageQty >= 0 && l.afterStageQty <= l.inputQty + 1e-9)) return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): lượng sau công đoạn (${fmtQtyP(l.afterStageQty)}) phải nằm trong khoảng 0 – lượng vào (${fmtQtyP(l.inputQty)}).` });
        if (l.discard > 0) {
          if (!l.discardReason) return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): có hàng hủy (${fmtQtyP(l.discard)}) — bắt buộc ghi LÝ DO hủy.` });
          const photoOk = !!l.discardPhotoFileId && l.discardPhotoFileId.length <= 200 && /^https:\/\/(drive|docs)\.google\.com\//.test(l.discardPhotoUrl);
          if (!photoOk) return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): có hàng hủy (${fmtQtyP(l.discard)}) — bắt buộc chụp ẢNH bằng chứng hủy (tải qua nút ảnh trên dòng phiếu).` });
        }
        /* (b) .84: chặn đầu ra vượt đầu vào CHỈ khi cùng ĐVT, hoặc khác
           ĐVT nhưng đã khai lượng vào quy đổi theo ĐVT chế biến
           (inQtyConv). Khác ĐVT chưa khai quy đổi: thành phẩm bao
           nhiêu cũng được (10 Kg → 200 Con), không so hai số khác
           đơn vị, hao hụt để trống. */
        const sameUnit = !l.finishedUnit || normUnit(l.inputUnit) === normUnit(l.finishedUnit);
        const outSum = round3((l.finishedQty || 0) + l.leftover + l.discard);
        const lossBase = sameUnit ? l.inputQty : l.inQtyConv;
        if (lossBase != null && outSum > lossBase + 1e-9) return send(res, 400, { error: `Đầu ra vượt đầu vào: dòng ${l.idx + 1} ("${l.name}") — Thành phẩm ${fmtQtyP(l.finishedQty)} + Dư ${fmtQtyP(l.leftover)} + Hủy ${fmtQtyP(l.discard)} = ${fmtQtyP(outSum)} ${l.finishedUnit || ''}, vượt lượng vào ${fmtQtyP(lossBase)} ${sameUnit ? (l.inputUnit || '') : (l.finishedUnit || '')} đúng ${fmtQtyP(round3(outSum - lossBase))}. Kiểm tra lại số đã cân/đếm.` });
        l.sameUnit = sameUnit;
        l.lossBase = lossBase;
      }
      /* .83: chặn vượt tồn kho chính thay bằng chặn tiêu hao vượt tồn dở dang của phiếu xuất (khối srcOut phía dưới). */
      /* .83: PHIẾU XUẤT SANG CHẾ BIẾN LÀ ĐIỀU KIỆN TIÊN QUYẾT — không
         có phiếu xuất còn tồn dở dang thì không tạo được phiếu chế biến. */
      const srcOut = String(b.srcOut || '').trim();
      if (!srcOut) return send(res, 400, { error: 'Chế biến bắt buộc có phiếu xuất kho sang chế biến trước. Hãy xuất nguyên liệu sang chế biến (phiếu Xuất, phân loại "Sang chế biến") rồi chọn mã phiếu xuất đó ở form chế biến.' });
      const { slips: wipSlips, ctrl: procCfg } = procWipState();
      const wip = wipSlips.find(x => x.code === srcOut);
      if (!wip) return send(res, 400, { error: `Không tìm thấy phiếu xuất sang chế biến ${srcOut} còn hiệu lực. Kiểm tra lại mã phiếu xuất (phiếu Xuất phân loại "Sang chế biến").` });
      if (wip.warehouse && wh && wip.warehouse !== wh) return send(res, 400, { error: `Phiếu xuất ${srcOut} thuộc kho "${wip.warehouse}", không khớp kho đang chọn "${wh}".` });
      const consumeNeed = new Map();
      for (const l of lines) {
        const raw = linesIn[l.idx] || {};
        const cur = wip.lines.find(x => procKeyOf(x.sampleCode, x.name) === procKeyOf(l.sampleCode, l.name));
        if (!cur) return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): nguyên liệu này không có trong phiếu xuất ${srcOut}. Một mẻ chỉ tiêu hao nguyên liệu của phiếu xuất đã chọn.` });
        l.exportUnit = cur.unit;
        /* Tiêu hao tồn dở dang theo ĐVT xuất: client gửi consumeExport;
           không gửi mà cùng ĐVT thì lấy lượng vào; khác ĐVT bắt buộc
           khai số tiêu hao + hệ số quy đổi của mẻ được lưu lại. */
        let consume = Number(raw.consumeExport) || 0;
        if (!(consume > 0)) {
          if (normUnit(l.inputUnit) === normUnit(cur.unit)) consume = l.inputQty;
          else return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): ĐVT chế biến (${l.inputUnit || '?'}) khác ĐVT xuất (${cur.unit}) — phải nhập số tiêu hao theo ĐVT xuất để app lưu hệ số quy đổi của mẻ.` });
        }
        l.consumeGross = round3(consume);
        l.convFactor = l.consumeGross > 0 ? +(l.inputQty / l.consumeGross).toFixed(6) : 1;
        /* .84: hệ số ĐVT thành phẩm trên 1 ĐVT xuất — cùng ĐVT dùng
           convFactor; khác ĐVT lấy lượng vào quy đổi (inQtyConv) chia
           tiêu hao xuất; chưa khai quy đổi → null (không quy đổi bừa). */
        l.finConvFactor = l.sameUnit ? l.convFactor
          : (l.inQtyConv != null && l.consumeGross > 0 ? +(l.inQtyConv / l.consumeGross).toFixed(6) : null);
        /* Dư ở lại tồn dở dang: trừ phần dư quy về ĐVT xuất khỏi tiêu
           hao ròng (dư theo ĐVT thành phẩm nên chia finConvFactor). */
        l.consumeExport = round3(l.consumeGross - (l.finConvFactor > 0 ? l.leftover / l.finConvFactor : 0));
        if (l.consumeExport < -1e-9) return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): phần dư vượt lượng tiêu hao của mẻ.` });
        l.unitCost = Number(raw.unitCost) > 0 ? Number(raw.unitCost) : null;
        l.costTotal = l.unitCost != null ? Math.round(l.unitCost * l.consumeGross) : null;
        l.costPerFinished = l.costTotal != null && l.finishedQty > 0 ? Math.round(l.costTotal / l.finishedQty) : null;
        const k = procKeyOf(l.sampleCode, l.name);
        const agg = consumeNeed.get(k) || { qty: 0, cur };
        agg.qty = round3(agg.qty + l.consumeExport);
        consumeNeed.set(k, agg);
        /* Định mức hao hụt: chưa đặt = chưa gắn cờ. Vượt định mức bắt
           buộc lí do, phiếu vẫn chốt tồn thành phẩm kèm cờ chờ duyệt
           (không tắc vận hành). */
        const lossPct = l.lossBase != null && l.lossBase > 0 ? +(((l.lossBase - l.finishedQty - l.leftover - l.discard) / l.lossBase) * 100).toFixed(1) : null;
        const std = procCfg.lossStandards.find(x =>
          (!x.stage || x.stage.toLowerCase() === stage.toLowerCase()) &&
          (!x.productName && !x.productCode || procKeyOf(x.productCode, x.productName) === k));
        l.lossStdPct = std ? std.maxLossPct : null;
        l.lossFlag = !!(std && lossPct != null && lossPct > std.maxLossPct + 1e-9);
        l.lossReason = String(raw.lossReason || b.lossReason || '').trim();
        if (l.lossFlag && !l.lossReason) return send(res, 400, { error: `Dòng ${l.idx + 1} ("${l.name}"): hao hụt ${lossPct}% vượt định mức ${std.maxLossPct}% — bắt buộc ghi lí do hao hụt, phiếu sẽ gắn cờ chờ quản lí duyệt.` });
      }
      for (const { qty, cur } of consumeNeed.values()) {
        if (qty > cur.remaining + 1e-9) return send(res, 400, { error: `Tiêu hao vượt tồn dở dang: "${cur.name}" phiếu xuất ${srcOut} chỉ còn ${fmtQtyP(cur.remaining)} ${cur.unit}, mẻ này cần ${fmtQtyP(qty)} ${cur.unit}. Giảm lượng chế biến hoặc xuất thêm phiếu mới.` });
      }
      const prevSlip = String(b.prevSlip || '').trim();
      for (const l of lines) {
        const std = l.finishedQty > 0 ? findConvStandard(state.khoStandards || [], l) : null;
        const ratio = l.inputQty > 0 && l.finishedQty > 0 ? +(l.finishedQty / l.inputQty).toFixed(4) : null;
        const loss = l.lossBase != null ? round3(l.lossBase - l.finishedQty - l.leftover - l.discard) : null;
        /* Cột 9 "Dùng được" của bố cục cũ: ghi số SUY RA (thành phẩm cùng
           ĐVT + dư) để các công cụ đọc cũ không tính hao hụt âm cho phiếu
           mới; app .47 đọc theo các cột mô hình 2, không dùng cột này. */
        const usableDerived = round3(l.sameUnit ? l.finishedQty + l.leftover : 0);
        const ext = { v: 2, photos: parseSlipPhotos(photoCell), wIn: l.weighings, wFin: l.finishedWeighings, prev: prevSlip, ratio, std: std ? std.ratio : null, srcOut, consumeExport: l.consumeExport, consumeGross: l.consumeGross, exportUnit: l.exportUnit, convFactor: l.convFactor, inQtyConv: l.inQtyConv, finConvFactor: l.finConvFactor, unitCost: l.unitCost, costTotal: l.costTotal, costPerFinished: l.costPerFinished, lossStdPct: l.lossStdPct, lossFlag: l.lossFlag, lossReason: l.lossReason };
        rows.push([
          code, wh, dt, l.sampleCode || '', l.name || '', l.inputQty,
          l.finishedSku || '', l.finishedName || '', l.finishedQty,
          usableDerived, l.discard, loss == null ? '' : loss,
          l.inputQty ? +(usableDerived / l.inputQty * 100).toFixed(1) : 0,
          l.lossBase ? +(l.discard / l.lossBase * 100).toFixed(1) : 0,
          loss == null || !l.lossBase ? '' : +(loss / l.lossBase * 100).toFixed(1),
          String(b.note || ''), user.name, '',
          stage, l.inputUnit, l.afterStageQty == null ? '' : l.afterStageQty, l.leftover,
          l.finishedUnit, l.discardReason,
          l.discardPhotoFileId ? `${l.discardPhotoFileId}|${l.discardPhotoUrl}` : '',
          JSON.stringify(ext)
        ]);
      }
    } else if (type === 'recon') {
      /* Cột F "Nguồn đơn (POS)" + G "Sản phẩm (POS)": lấy từ bản ghi của chính mã đơn trong
         tab DON_DA_NHAN (Sheet Kho, .73) — đơn không có trong tab thì để trống. Mỗi lượt
         quét = 1 dòng (quét trùng được phép, client đã hỏi xác nhận). */
      for (const l of linesIn) {
        const c = String(l.code || '').trim(); if (!c) continue;
        const rec = state.khoPosOrderById.get(c);
        rows.push([code, wh, dt, user.name, c, rec ? (rec.source || '') : '', rec ? (rec.productsText || '') : '', 'Đã quét xuất kho', '']);
      }
      if (!rows.length) return send(res, 400, { error: 'Chưa quét đơn nào.' });
    }
    /* .95 (June chốt 04/12 06:35–06:36): MÃ PHIẾU TRÙNG — cảnh báo +
       người nhập XÁC NHẬN mới tạo. Mã sinh theo giây: mã gốc đã có
       phiếu giữ → KHÔNG ghi gì, trả 409 { codeCollision, baseCode,
       proposedCode (hậu tố -2/-3… trống gần nhất), conflicting (phiếu
       đang giữ mã gốc) }. Client hiện hộp xác nhận; người nhập đồng ý
       thì gửi lại kèm confirmedCode — server kiểm tra LẠI mã đó còn
       trống mới ghi (bị lấy mất trong lúc chờ → 409 vòng mới với hậu
       tố tiếp theo). Mã xác nhận chỉ chấp nhận đúng mã gốc hoặc mã
       gốc + hậu tố -<số>. */
    {
      const confirmedCode = String(b.confirmedCode || '').trim();
      const collision409 = holder => send(res, 409, {
        codeCollision: true, baseCode: code, proposedCode: slipCodeNextFree(code),
        conflicting: { code: holder.code, creator: holder.creatorName || '', createdAt: holder.createdAt || '' }
      });
      if (confirmedCode) {
        const escRe = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (confirmedCode !== code && !new RegExp('^' + escRe + '-\\d+$').test(confirmedCode)) {
          return send(res, 400, { error: 'Mã phiếu xác nhận không hợp lệ — mã phải là mã gốc hoặc mã gốc kèm hậu tố -2, -3…' });
        }
        const holder = state.khoSlips.find(s => s.code === confirmedCode);
        if (holder) return collision409(holder);
        if (confirmedCode !== code) { code = confirmedCode; for (const r of rows) r[0] = code; }
      } else {
        const holder = state.khoSlips.find(s => s.code === code);
        if (holder) return collision409(holder);
      }
    }
    /* Chống trùng đồng thời cho phiếu nhập: khóa reqId ngay trước khi
       ghi (kiểm lại phiếu đã có sau các bước chờ ở trên), gỡ khóa ở
       cả đường thành công lẫn lỗi phía dưới. */
    if (type === 'in' && inboundReqId) {
      const dup2 = state.khoSlips.find(s => s.type === 'in' && s.clientRequestId === inboundReqId);
      if (dup2) return send(res, 200, { ok: true, code: dup2.code, duplicate: true, source: khoPgActive() ? 'pg' : 'sheet' });
      if (khoInboundInFlight.has(inboundReqId)) return send(res, 409, { error: 'Phiếu này đang được tạo — chờ vài giây rồi kiểm tra Lịch sử phiếu, không bấm tạo lại.' });
      khoInboundInFlight.add(inboundReqId);
    }
    try {
      /* .58: phiếu Nhập dùng cột [12] 'Mã sản phẩm' — bảo đảm ô tiêu đề
         M1 có đúng tên cột trước khi ghi dòng đầu tiên mang mã (tab cũ
         chưa có cột này). Best-effort: lỗi bước này không chặn tạo phiếu.
         .65: chỉ kiểm tra 1 LẦN cho mỗi tiến trình (cờ khoInSkuHeaderOk)
         — bản cũ đọc lại A1:M1 ở MỌI lần tạo phiếu nhập, thừa 1 vòng
         Google cho mỗi phiếu; tiêu đề đã đúng thì không tự mất giữa
         chừng, app khởi động lại sẽ kiểm tra lại. Cột bổ sung phiếu
         nhập nhiều dòng [13–17] cũng gắn tiêu đề tại đây. */
      if (type === 'in' && WRITABLE && !DRY_RUN && !khoInSkuHeaderOk) {
        try {
          const head = await apiValuesGet(connIds().kho, KHO_TABS.in, 'A1:R1');
          const h = head[0] || [];
          if (!head.length || String(h[12] || '').trim() !== 'Mã sản phẩm') await apiValuesUpdate(connIds().kho, KHO_TABS.in, 'M1', [['Mã sản phẩm']], true);
          const extraHead = ['Kg cả bì', 'Bì', 'Đơn giá', 'Thành tiền', 'Chi tiết nhập (JSON)'];
          if (extraHead.some((label, i) => String(h[13 + i] || '').trim() !== label)) await apiValuesUpdate(connIds().kho, KHO_TABS.in, 'N1', [extraHead], true);
          khoInSkuHeaderOk = true;
        } catch (e) { console.error('Ghi tiêu đề cột bổ sung (NHẬP_HÀNG M1:R1) lỗi (bỏ qua):', e.message); }
      }
      await appendKhoRows(KHO_TABS[type], rows);
      await loadKho();
      stampSheetCache('kho'); // .81: vừa đọc lại sau ghi → đóng dấu đệm Kho
      audit(req, user, 'Tạo phiếu kho: ' + ({ in: 'Nhập hàng', out: 'Xuất hàng', check: 'Kiểm kho', process: 'Chế biến / Sơ chế', recon: 'Đối soát đơn' }[type] || type), `Mã phiếu ${code} · ${rows.length} dòng · kho ${wh}`);
      /* .71: phiếu NHẬP — kiểm ngay các dòng so với snapshot POS mới
         nhất: sản phẩm chưa có trên POS → danh sách chờ + báo Kế
         toán mở. Hàm tự nuốt lỗi, không chặn việc tạo phiếu. */
      if (type === 'in') {
        const created = state.khoSlips.find(s => s.code === code && s.type === 'in');
        if (created) await posSyncCheckInboundSlip(created);
      }
      /* .94: kèm nguồn Kho HIỆU LỰC lúc ghi phiếu để client báo câu chữ
         đúng nơi đã lưu (pg → "đã lưu vào cơ sở dữ liệu"; sheet → câu cũ
         "đã ghi xuống Google Sheet") — giống khuôn nhãn động của Sale. */
      const resp = { ok: true, code, source: khoPgActive() ? 'pg' : 'sheet',
        status: { in: 'Đã nhập', out: 'Đã xuất', check: 'Chờ duyệt kiểm', process: 'Đã chế biến', recon: 'Đã đối soát' }[type] || '',
        ...(type === 'check' ? { checkStatus: 'pending', approvalStatus: 'pending' } : {}) };
      /* Chốt phiên ĐỐI SOÁT → tự trừ kho cho các đơn đã quét (processKhoReconDeduction).
         Lỗi ở bước trừ kho KHÔNG làm hỏng việc chốt phiên: trả kèm tóm tắt để client báo lại. */
      if (type === 'recon') {
        try { resp.deduction = await processKhoReconDeduction(user, { code, warehouse: wh, lines: linesIn }); }
        catch (e) { resp.deduction = { error: e.message || 'Không trừ kho tự động được.' }; }
      }
      if (inboundReqId) khoInboundInFlight.delete(inboundReqId);
      return send(res, 200, resp);
    } catch (e) {
      if (inboundReqId) khoInboundInFlight.delete(inboundReqId);
      return send(res, 400, { error: e.message });
    }
  
  } finally { if (deps.__set_khoInSkuHeaderOk) deps.__set_khoInSkuHeaderOk(khoInSkuHeaderOk); }
}

async function khoApiKhoSlipsKiemApprovePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_TABS, apiValuesUpdate, audit, canKhoApproveU, connIds, dbEnsureKhoSchema, dbQuery, insertNotifications, khoPgActive, khoWriteGuardError, loadKho, loadMessages, needUser, nowFull, nowVi, readBody, refreshKho, requireWritable, send, stampSheetCache, state } = deps;

    if (!needUser(req, res)) return;
    if (!canKhoApproveU(user)) return send(res, 403, { error: 'Chỉ Kế toán/Giám đốc/Admin mới duyệt phiếu kiểm kho được.' });
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    { const gErr = await khoWriteGuardError(); if (gErr) return send(res, 400, { error: gErr }); }
    const b = await readBody(req);
    const code = String(b.code || '').trim();
    const approve = b.approve === true || b.approve === 'true' || b.decision === 'approved' || b.action === 'approve';
    const reject = b.approve === false || b.approve === 'false' || b.decision === 'rejected' || b.action === 'reject';
    const reason = String(b.reason || b.note || '').trim().slice(0, 1000);
    if (!code) return send(res, 400, { error: 'Thiếu mã phiếu kiểm.' });
    if (!approve && !reject) return send(res, 400, { error: 'Thiếu quyết định duyệt/từ chối (approve: true/false).' });
    if (reject && !reason) return send(res, 400, { error: 'Từ chối phiếu kiểm bắt buộc ghi lý do.' });
    await refreshKho(false);
    const slip = state.khoSlips.find(s => s.code === code && s.type === 'check');
    if (!slip) return send(res, 404, { error: 'Không tìm thấy phiếu kiểm ' + code + '.' });
    if (!slip.checkStatus) return send(res, 400, { error: 'Phiếu kiểm này là phiếu cũ, không ở trạng thái chờ duyệt.' });
    if (slip.checkStatus !== 'pending') return send(res, 409, { error: 'Phiếu kiểm này đã được xử lí rồi (' + slip.checkStatus + ').' });
    const status = approve ? 'approved' : 'rejected';
    const statusText = approve ? 'Đã kiểm – đã điều chỉnh tồn' : 'Đã kiểm – không điều chỉnh';
    const at = nowFull();
    try {
      if (khoPgActive()) {
        await dbEnsureKhoSchema();
        const upd = await dbQuery(
          `UPDATE kho_slip_lines SET cells =
             jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(cells,
               '{10}', to_jsonb($2::text)), '{14}', to_jsonb($3::text)),
               '{15}', to_jsonb($4::text)), '{16}', to_jsonb($5::text)),
               '{17}', to_jsonb($6::text)),
             data = COALESCE(data, '{}'::jsonb) || jsonb_build_object('checkStatus', $3::text, 'decidedBy', $4::text, 'decidedAt', $5::text, 'rejectReason', $6::text)
           WHERE slip_id = (SELECT id FROM kho_slips WHERE code = $1 AND type = 'check')`,
          [code, statusText, status, user.name, at, reject ? reason : ''], 'kho');
        if (!upd.rowCount) return send(res, 404, { error: 'Không tìm thấy dòng phiếu kiểm trong Neon Kho.' });
      } else {
        for (const ref of slip.rowRefs || []) {
          await apiValuesUpdate(connIds().kho, KHO_TABS.check, 'K' + ref.row, [[statusText]], true);
          await apiValuesUpdate(connIds().kho, KHO_TABS.check, 'O' + ref.row, [[status, user.name, at, reject ? reason : '']], true);
        }
      }
    } catch (e) { return send(res, 400, { error: 'Chưa lưu được quyết định duyệt kiểm: ' + e.message }); }
    await loadKho(); stampSheetCache('kho');
    audit(req, user, approve ? 'Duyệt phiếu kiểm kho — điều chỉnh tồn' : 'Từ chối phiếu kiểm kho',
      `Phiếu ${code} · kho ${slip.warehouse || ''} · ${(slip.lines || []).map(l => l.name + ' chênh ' + (l.variance > 0 ? '+' : '') + l.variance + (l.unit ? ' ' + l.unit : '')).join(', ')}${reject ? ' · lý do: ' + reason : ''}`);
    try {
      await insertNotifications([[nowVi(), user.name, slip.creatorName,
        approve ? `Phiếu kiểm ${code} đã được DUYỆT, tồn đã điều chỉnh theo chênh lệch. Người duyệt: ${user.name}.`
                : `Phiếu kiểm ${code} bị TỪ CHỐI, tồn không đổi. Lý do: ${reason}. Người xử lí: ${user.name}.`, '']]);
      await loadMessages();
    } catch (e) { console.error('Báo duyệt kiểm lỗi:', e.message); }
    return send(res, 200, { ok: true, code, checkStatus: status, approvalStatus: status, status: statusText,
      decidedBy: user.name, decidedAt: at, rejectReason: reject ? reason : '',
      lines: (slip.lines || []).map(l => ({ name: l.name, sampleCode: l.sampleCode || '', unit: l.unit || '', counted: l.counted, systemStock: l.systemStock, variance: l.variance, delta: approve ? l.variance : 0 })) });
  }

async function khoApiKhoSlipsVoidPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_VOID_TAB, audit, canAct, connIds, ensureKhoVoidTab, insertRowsTop, isAdmin, khoPgActive, khoWriteGuardError, loadKho, mirrorPendingKhoVoids, nowFull, readBody, requireWritable, send, stampSheetCache, state } = deps;

    const b = await readBody(req);
    const code = String(b.code || '').trim();
    const reason = String(b.reason || '').trim();
    if (!code) return send(res, 400, { error: 'Thiếu mã phiếu cần hủy.' });
    if (!reason) return send(res, 400, { error: 'Phải nhập LÝ DO hủy.' });
    /* .65: chốt đọc Sheet Kho TRƯỚC khi tra phiếu — guard có thể nạp lại
       loadKho làm mới state.khoSlips, tra phiếu phải lấy bản mới nhất. */
    { const gErr = await khoWriteGuardError(); if (gErr) return send(res, 400, { error: gErr }); }
    const slip = state.khoSlips.find(s => s.code === code);
    if (!slip) return send(res, 404, { error: 'Không tìm thấy phiếu ' + code + '.' });
    if (!['in', 'out', 'check', 'process'].includes(slip.type)) return send(res, 400, { error: 'Phiếu đối soát không hủy theo dòng được — hãy xử lý ở màn Đối soát.' });
    if (slip.type === 'in' && slip.posConfirm && slip.posConfirm.confirmed && slip.posConfirm.posSlipId) return send(res, 409, { error: `Phiếu ${code} đã đẩy POS với ID phiếu ${slip.posConfirm.posSlipId} — đã khóa, không hủy trực tiếp được.` });
    const feat = { in: 'kho-inbound', out: 'kho-outbound', check: 'kho-stocktake', process: 'kho-processing' }[slip.type];
    /* v2.201226.79 June: có chức năng xóa phiếu nhập/xuất, bắt buộc
       lý do ở trên. Xóa mềm giữ vết/audit, không xóa cứng. Kho có
       quyền thao tác nhập/xuất tương ứng được xóa; kiểm/chế biến
       vẫn chỉ Admin để không mở rộng ngoài yêu cầu. */
    if (!isAdmin(user)
        && !(['in', 'out'].includes(slip.type)
          && user.dept === 'kho' && canAct(user, feat))) {
      return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xóa phiếu này.' });
    }
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    let targets;
    if (b.lineNo !== undefined && b.lineNo !== null && b.lineNo !== '') {
      const n = Number(b.lineNo);
      if (!Number.isInteger(n) || n < 1 || n > (slip.lines || []).length) return send(res, 400, { error: 'Số thứ tự dòng cần hủy không hợp lệ.' });
      targets = [n];
    } else {
      targets = (slip.lines || []).map((_, i) => i + 1);
    }
    /* .83: phiếu xuất sang chế biến đã bị tiêu hao thì KHÔNG hủy/sửa
       trực tiếp — điều chỉnh bằng phiếu điều chỉnh có duyệt. */
    if (slip.type === 'out' && String(slip.exportType || '').trim() === 'Sang chế biến') {
      const consumed = state.khoSlips.some(ps => ps.type === 'process' && !ps.voidAll && (ps.lines || []).some(pl => !pl.voided && pl.srcOut === slip.code));
      if (consumed) return send(res, 400, { error: `Phiếu xuất ${code} đã được chế biến tiêu hao — không hủy trực tiếp được. Hãy tạo phiếu điều chỉnh tồn dở dang (màn Số liệu chế biến) để quản lí duyệt.` });
    }
    const todo = targets.filter(n => !(slip.lines[n - 1] || {}).voided);
    if (!todo.length) return send(res, 400, { error: targets.length === 1 ? 'Dòng này đã hủy rồi.' : 'Cả phiếu này đã hủy rồi.' });
    const at = nowFull();
    const rows = todo.map(n => [slip.code, n, String((slip.lines[n - 1] || {}).name || ''), reason, user.name, at]);
    try {
      await ensureKhoVoidTab();
      await insertRowsTop(connIds().kho, KHO_VOID_TAB, rows, true);
      await loadKho();
      stampSheetCache('kho'); // .81: vừa đọc lại sau ghi → đóng dấu đệm Kho
    } catch (e) { return send(res, 400, { error: e.message }); }
    /* .84 bổ sung: chế độ pg → GƯƠNG bản đầy đủ của phiếu hủy xuống
       Sheet PHIẾU_HỦY. Đây là bước PHỤ sau khi Postgres đã ghi xong:
       Sheet lỗi thì thao tác hủy VẪN thành công — dòng hủy nằm ở trạng
       thái chưa-gương (sheet_mirrored_at rỗng) chờ quét bù. */
    let mirror = null;
    if (khoPgActive()) mirror = await mirrorPendingKhoVoids('sau khi hủy phiếu');
    const typeLabel = { in: 'Nhập hàng', out: 'Xuất hàng', check: 'Kiểm kho', process: 'Chế biến / Sơ chế' }[slip.type];
    const wholeSlip = targets.length === (slip.lines || []).length;
    audit(req, user, 'Xóa phiếu kho (hủy mềm): ' + typeLabel, `Mã phiếu ${code} · ${wholeSlip ? 'hủy cả phiếu' : 'hủy dòng ' + todo.join(', ')} (${todo.length} dòng) · Lý do: ${reason}${mirror ? (mirror.pending === 0 ? ' · Đã gương xuống Sheet PHIẾU_HỦY' : ` · CHƯA gương được xuống Sheet (còn ${mirror.pending} dòng chờ quét bù)`) : ''}`);
    return send(res, 200, { ok: true, code, voidedLines: todo, ...(mirror ? { sheetMirrored: mirror.pending === 0, sheetMirrorPending: mirror.pending } : {}) });
  }

async function khoApiKhoSlipsPosConfirmPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_POS_CONFIRM_TAB, audit, canAct, connIds, ensureKhoPosConfirmTab, insertRowsTop, isAdmin, khoWriteGuardError, loadKho, nowFull, readBody, requireWritable, send, stampSheetCache, state } = deps;

    const b = await readBody(req);
    const code = String(b.code || '').trim();
    const action = String(b.action || '').trim();
    const posSlipId = String(b.posSlipId || b.pos_slip_id || '').trim();
    const reason = String(b.reason || '').trim().slice(0, 1000);
    if (!code) return send(res, 400, { error: 'Thiếu mã phiếu cần xác nhận.' });
    if (!['confirm', 'return'].includes(action)) return send(res, 400, { error: 'Hành động không hợp lệ (chỉ confirm / return).' });
    if (!isAdmin(user) && !(['ketoan','ketoanth','ketoannb'].includes(user.dept) && canAct(user, 'kho-pos-confirm'))) {
      return send(res, 403, { error: 'Chỉ Kế toán và Admin mới xác nhận nhập POS được.' });
    }
    if (action === 'confirm' && !posSlipId) return send(res, 400, { error: 'Kế toán phải điền ID phiếu POS mới được coi là hoàn thành.' });
    if (action === 'confirm' && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(posSlipId)) return send(res, 400, { error: 'ID phiếu POS không hợp lệ — kiểm tra lại ID trên POS.' });
    if (action === 'return' && !reason) return send(res, 400, { error: 'Trả Kho sửa phải nhập lý do.' });
    { const gErr = await khoWriteGuardError(); if (gErr) return send(res, 400, { error: gErr }); }
    const slip = state.khoSlips.find(s => s.code === code);
    if (!slip) return send(res, 404, { error: 'Không tìm thấy phiếu ' + code + '.' });
    if (slip.type !== 'in') return send(res, 400, { error: 'Chỉ phiếu NHẬP mới xác nhận nhập POS được.' });
    if (slip.voidAll) return send(res, 400, { error: 'Phiếu này đã HỦY toàn bộ — không còn hiệu lực để xác nhận nhập POS.' });
    const cur = state.khoPosConfirms.get(code);
    const confirmed = !!(cur && cur.confirmed && cur.posSlipId);
    if (confirmed) return send(res, 409, { error: `Phiếu ${code} đã đẩy POS với ID phiếu ${cur.posSlipId} bởi ${cur.by || 'Kế toán'} lúc ${cur.at || ''} — đã khóa.` });
    if (action === 'confirm') {
      const dup = [...state.khoPosConfirms.entries()].find(([otherCode, pc]) => otherCode !== code && pc && pc.confirmed && String(pc.posSlipId || '').trim().toLowerCase() === posSlipId.toLowerCase());
      if (dup) return send(res, 409, { error: `ID phiếu POS ${posSlipId} đã dùng cho phiếu nhập ${dup[0]} — không xác nhận trùng được.` });
    }
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const at = nowFull();
    const actionLabel = action === 'confirm' ? 'Xác nhận' : 'Trả Kho sửa';
    try {
      await ensureKhoPosConfirmTab();
      await insertRowsTop(connIds().kho, KHO_POS_CONFIRM_TAB, [[code, actionLabel, user.name, at, action === 'confirm' ? posSlipId : '', action === 'return' ? reason : '']], true);
      await loadKho();
      stampSheetCache('kho');
    } catch (e) { return send(res, 400, { error: e.message }); }
    audit(req, user, action === 'confirm' ? 'Kế toán xác nhận đẩy POS' : 'Kế toán trả Kho sửa phiếu nhập', `Phiếu nhập ${code}${action === 'confirm' ? ' · ID phiếu POS ' + posSlipId : ' · Lý do: ' + reason} · kho ${slip.warehouse || ''} · ${slip.creatorName || ''} tạo ${slip.createdAt || ''}`);
    return send(res, 200, { ok: true, code, confirmed: action === 'confirm', status: action === 'confirm' ? 'pos_pushed' : 'returned_to_warehouse', posSlipId: action === 'confirm' ? posSlipId : '', reason: action === 'return' ? reason : '', by: user.name, at });
  }

async function khoApiPosSyncStatusGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { posSyncPublicStatus, send } = deps;

    return send(res, 200, posSyncPublicStatus());
  }

async function khoApiPosSyncRunPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, isAdmin, posSyncPublicStatus, readBody, requireWritable, runPosSyncAll, runPosSyncSource, send, todayKey } = deps;

    if (!isAdmin(user) && !canAct(user, 'settings-connections')) return send(res, 403, { error: 'Chỉ Admin mới chạy đồng bộ POS thủ công được.' });
    const b = await readBody(req);
    const source = String(b.source || b.which || '');
    if (!['stock', 'orders', 'full', 'all'].includes(source)) return send(res, 400, { error: 'Nguồn đồng bộ không hợp lệ (stock / orders / full / all).' });
    const dateKey = String(b.date || '').trim();
    if (dateKey && source !== 'orders') return send(res, 400, { error: 'Ngày lấy bù chỉ áp dụng cho nguồn đơn & số liệu ship.' });
    if (dateKey) {
      const dd = new Date(dateKey + 'T12:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || isNaN(dd) || dd.toISOString().slice(0, 10) !== dateKey) return send(res, 400, { error: 'Ngày không hợp lệ — kiểm tra lại ngày đã chọn.' });
      if (dateKey > todayKey()) return send(res, 400, { error: 'Không lấy được ngày ở tương lai — hãy chọn hôm nay hoặc một ngày đã qua.' });
    }
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    try {
      const r = source === 'all'
        ? await runPosSyncAll({ source: 'tay', by: user.name })
        : await runPosSyncSource(source, { source: 'tay', by: user.name, dateKey });
      return send(res, 200, { ok: true, source, ...r, status: posSyncPublicStatus() });
    } catch (e) {
      return send(res, e.code === 'NO_KEY' ? 422 : 400, { error: e.message, status: posSyncPublicStatus() });
    }
  }

async function khoApiPosSyncConfigPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, canAct, isAdmin, posSyncCfg, posSyncPublicStatus, posSyncSaveCfg, readBody, send } = deps;

    if (!isAdmin(user) && !canAct(user, 'settings-connections')) return send(res, 403, { error: 'Chỉ Admin mới đổi cấu hình đồng bộ POS được.' });
    const b = await readBody(req);
    if (typeof b.autoEnabled !== 'boolean') return send(res, 400, { error: 'Thiếu trạng thái bật/tắt tự động.' });
    const cfg = posSyncCfg();
    cfg.autoEnabled = b.autoEnabled;
    await posSyncSaveCfg(cfg);
    audit(req, user, 'Đồng bộ POS — tự động', cfg.autoEnabled ? 'bật (tồn kho 4 giờ · đơn/ship 30 phút · chốt 7 ngày 21:45)' : 'tắt');
    return send(res, 200, { ok: true, autoEnabled: cfg.autoEnabled, status: posSyncPublicStatus(cfg) });
  }

async function khoApiKhoPosSyncGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { khoPosCatalog, needFeature, posSyncCfg, posSyncPublicStatus, send, state } = deps;

    if (!needFeature(req, res, 'kho-pos-sync')) return;
    const cfg = posSyncCfg();
    const pub = f => ({ time: f.time, enabled: f.enabled, lastRun: f.lastRun });
    /* .71: kèm snapshot (mốc thời gian) + danh sách sản phẩm chờ Kế
       toán mở trên POS để panel vẽ khối "Sản phẩm chờ mở trên POS". */
    return send(res, 200, { hasKey: !!cfg.apiKey, shopId: cfg.shopId, stock: pub(cfg.stock), orders: pub(cfg.orders), snapshotAt: cfg.snapshot ? cfg.snapshot.at : '', pendingOpen: cfg.pendingOpen || [], posCatalog: khoPosCatalog(), khoLoadStats: state.khoLoadStats || null, catalogSource: 'Neon Kho', ...posSyncPublicStatus(cfg) });
  }

async function khoApiKhoPosSyncKeyPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, needAct, posSyncCfg, posSyncSaveCfg, readBody, send } = deps;

    const u = needAct(req, res, 'settings-security'); if (!u) return;
    const b = await readBody(req);
    const apiKey = String(b.apiKey || '').trim();
    const hasShop = b.shopId !== undefined && String(b.shopId).trim() !== '';
    if (!apiKey && !hasShop) return send(res, 400, { error: 'Chưa nhập API key hoặc ID cửa hàng để lưu.' });
    let shopId = null;
    if (hasShop) {
      const s = String(b.shopId).trim();
      if (!/^\d+$/.test(s) || !(Number(s) > 0)) return send(res, 400, { error: 'ID cửa hàng không hợp lệ — phải là dãy số (ví dụ 20000801).' });
      shopId = Number(s);
    }
    const cfg = posSyncCfg();
    if (apiKey) cfg.apiKey = apiKey;
    if (shopId !== null) cfg.shopId = shopId;
    await posSyncSaveCfg(cfg);
    audit(req, u, 'Cập nhật kết nối POS đồng bộ (Cài đặt → Bảo mật)', `Shop ${cfg.shopId}${apiKey ? ' · đã cập nhật API key' : ' · giữ nguyên API key'}`);
    return send(res, 200, { ok: true, hasKey: !!cfg.apiKey, shopId: cfg.shopId });
  }

async function khoApiKhoEventPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { appendKhoEvent, audit, isAdmin, khoEvents, needUser, nowText, readBody, requireWritable, send, todayKey } = deps;

    if (!needUser(req, res)) return;
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const b = await readBody(req);
    const type = String(b.type || '').trim();
    if (!['check-explain','check-approve','process-record','process-close','schedule'].includes(type)) return send(res, 400, { error: 'Loại sự kiện Kho không hợp lệ.' });
    if ((type === 'check-approve' || type === 'process-close') && !isAdmin(user) && user.dept !== 'kho') return send(res, 403, { error: 'Chỉ Kho / Admin mới duyệt được.' });
    const qty = b.qty == null || b.qty === '' ? null : Number(b.qty);
    if (qty != null && (!Number.isFinite(qty) || qty < 0)) return send(res, 400, { error: 'Số lượng không hợp lệ.' });
    if (type === 'process-record' && b.kind === 'discard' && qty > 0 && (!String(b.reason || '').trim() || !String(b.photoFileId || '').trim())) return send(res, 400, { error: 'Hàng hủy bắt buộc ảnh + lý do.' });
    const ev = { id: 'ke' + Date.now().toString(36), type, kind: String(b.kind || ''), ref: String(b.ref || ''),
      title: String(b.title || '').slice(0, 200), date: /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || '')) ? String(b.date) : todayKey(),
      qty, unit: String(b.unit || ''), note: String(b.note || b.reason || '').trim().slice(0, 1000),
      photoFileId: String(b.photoFileId || ''), by: user.name, at: nowText() };
    await appendKhoEvent(ev);
    audit(req, user, 'Kho — ' + type, `${ev.ref} ${ev.title} ${ev.qty != null ? ev.qty + ' ' + ev.unit : ''} ${ev.note}`.trim());
    return send(res, 200, { ok: true, event: ev, events: khoEvents() });
  }

async function khoApiKhoArrivalsConfirmPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, khoArrivals, needAct, nowText, readBody, saveKhoArrivals, send } = deps;

    if (!needAct(req, res, 'kho-calendar')) return;
    const b = await readBody(req);
    const conf = khoArrivals();
    conf[String(b.code || '')] = { confirmed: true, by: user.name, at: nowText() };
    await saveKhoArrivals(conf);
    audit(req, user, 'Xác nhận hàng về', `Phiếu nhập ${String(b.code || '')}`);
    return send(res, 200, { ok: true });
  }

async function khoApiWeighGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbConfigured, isAdmin, needFeature, refreshKho, send, vtDeltaCompute, vtDeltaRemember, weighCfg, weighListRows, weighRangeCounts, weighRangeMs, getWeighRevision, weighListState, weighSpeakerStatus, weighSweep, weighUnackedAlert } = deps;

    if (!['sale','kho','admin','giamdoc','quantri','tester'].includes(user.dept) && !needFeature(req, res, 'weigh')) return;
    if (!dbConfigured()) return send(res, 200, { ok: true, dbReady: false, requests: [], cfg: weighCfg(), speaker: weighSpeakerStatus(0) });
    const curRev=getWeighRevision||(()=>0); const range = weighRangeMs(url.searchParams.get('from'), url.searchParams.get('to'));
    /* v2.201226.3: poll gửi rev đã có; revision chưa đổi thì trả
       vài chục byte thay vì toàn bộ phiếu (giảm truyền Neon). */
    const clientRev = Number(url.searchParams.get('rev'));
    if (Number.isFinite(clientRev) && clientRev === curRev() && clientRev > 0)
      return send(res, 200, { ok: true, dbReady: true, unchanged: true, weighRev: curRev() });
    /* v99: cache dùng chung 3,5s + single-flight theo revision.
       Nhiều Sale/Kho/Admin poll cùng lúc chỉ một lượt Neon; mọi ghi
       cân qua weighTouch xóa cache ngay nên loa không chậm. */
    const listState=weighListState||{cache:{at:0,rev:-1,key:"",data:null},flight:null}; const cacheKey = range ? range.fromMs+'-'+range.toMs : '7d';
    let shared;
    if (listState.cache.data && listState.cache.rev===curRev()
        && listState.cache.key===cacheKey && Date.now()-listState.cache.at<3500) {
      shared = listState.cache.data;
    } else if (listState.flight && listState.flight.key===cacheKey
        && listState.flight.rev===curRev()) {
      shared = await listState.flight.promise;
    } else {
      const rev=curRev();
      const promise=(async()=>{
        await weighSweep();
        const [requests, counts, alertRows] = await Promise.all([
          weighListRows(range), weighRangeCounts().catch(() => null),
          weighUnackedAlert().catch(() => null)]);
        const data={requests,counts,alertRows};
        if(rev===curRev()) listState.cache={at:Date.now(),rev,key:cacheKey,data};
        return data;
      })();
      listState.flight={key:cacheKey,rev,promise};
      try{ shared=await promise; }
      finally{ if(listState.flight&&listState.flight.promise===promise)listState.flight=null; }
    }
    const {requests,counts,alertRows}=shared;
    const unacked = alertRows ? alertRows.length : requests.filter(r => r.unacked).length;
    /* v22 delta phiếu cân theo id phiếu: rev đổi không còn trả
       toàn danh sách 7 ngày cho mọi máy poll. Client gửi kèm rev
       hiện tại + weighSince=<token>; token khớp snapshot RAM thì
       trả delta upsert/remove requests + counts/cfg/speaker đầy
       đủ. unchanged giữ nguyên ở trên; lần đầu/token lệch →
       đầy đủ như cũ. Bảng cân giữ nguyên Neon Kho. */
    const weighSince = String(url.searchParams.get('weighSince') || '');
    const weighToken = vtDeltaRemember('weigh', cacheKey, { requests }, r => r.id);
    const weighDelta = weighSince
      ? vtDeltaCompute('weigh', cacheKey, weighSince, { requests }, r => r.id) : null;
    const weighBase = {
      ok: true, dbReady: true, cfg: weighCfg(), counts, weighRev: curRev(), weighSince: weighToken,
      range: range ? { fromMs: range.fromMs, toMs: range.toMs } : null,
      speaker: weighSpeakerStatus(unacked), unackedCount: unacked,
      me: { id: user.id, name: user.name, dept: user.dept, admin: isAdmin(user) }
    };
    if (weighDelta) return send(res, 200, { ...weighBase, delta: true, deltaRequests: weighDelta.requests }, { etag: true });
    return send(res, 200, { ...weighBase, requests }, { etag: true });
  }

async function khoApiWeighPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_DEFAULT_WAREHOUSE, WEIGH_NOTE_MAX, audit, computeLedger, dbConfigured, dbEnsureWeighSchema, dbQuery, dispProdName, needAct, normProdName, nowText, productLabel, readBody, refreshKho, send, slipCode, state, weighCleanNote, weighEvent, weighNotify, weighSampleCandidate, weighSampleCodeOf, weighStaffNames } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'sale') return send(res, 403, { error: 'Chỉ Sale mới tạo phiếu yêu cầu cân.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    const linesIn = (Array.isArray(b.lines) ? b.lines : []).slice(0, 20)
      .map(l => ({
        name: dispProdName(l && l.name), code: String((l && l.code) || '').trim(),
        sampleCode: String((l && l.sampleCode) || '').trim(),
        warehouse: String((l && l.warehouse) || '').trim(), catalogUnit: String((l && (l.catalogUnit || l.unit)) || '').trim(),
        saleNote: weighCleanNote(l && (l.saleNote != null ? l.saleNote : (l.note != null ? l.note : l.sale_note))),
        photoFileId: String((l && l.photoFileId) || '').trim(), photoUrl: String((l && l.photoUrl) || '').trim()
      })).filter(l => l.name);
    if (!linesIn.length) return send(res, 400, { error: 'Chọn ít nhất 1 sản phẩm cần cân.' });
    const badNote = linesIn.find(l => l.saleNote.length > WEIGH_NOTE_MAX);
    if (badNote) return send(res, 400, { error: `Note cho Kho của ${badNote.name} tối đa ${WEIGH_NOTE_MAX} ký tự nhé.` });
    /* v3.15: sản phẩm Sale chọn lấy từ kho làm nguồn duy nhất — máy
       chủ đối chiếu danh mục kho thật (đã nhập/chế biến), ngoài kho
       là chặn, tên/mã/kho/đơn vị danh mục lấy theo sổ kho. */
    await refreshKho(false);
    const catalog = computeLedger().filter(e => e.fromInbound || e.processIn > 0);
    for (const l of linesIn) {
      const hit = catalog.find(e => normProdName(e.name) === normProdName(l.name)
        && (!l.warehouse || e.warehouse === l.warehouse) && (!l.code || String(e.code || '') === l.code))
        || catalog.find(e => normProdName(e.name) === normProdName(l.name) && (!l.warehouse || e.warehouse === l.warehouse));
      if (!hit) {
        /* Tim phieu can gom ca danh muc POS da keo mot lan ve Neon
           (pos_stock_snapshot) ke ca chua nhap so Kho — tao phieu
           phai chap nhan dung nguon do, khong bat Sale chon duoc
           roi bao khong co trong kho. Van doi chieu snapshot that,
           khong nhan ten tu do. */
        const snap = (state.posSyncStockItems || []).find(i =>
          normProdName(productLabel(i, null)) === normProdName(l.name)
          && (!l.code || [i.sku, i.sampleCode].includes(l.code))
          && (!l.sampleCode || [i.sku, i.sampleCode].includes(l.sampleCode)))
          || (state.posSyncStockItems || []).find(i =>
            normProdName(productLabel(i, null)) === normProdName(l.name));
        if (!snap) return send(res, 400, { error: `Sản phẩm "${l.name}" không có trong danh mục Neon Kho — chỉ chọn sản phẩm từ gợi ý nhé.` });
        l.name = productLabel(snap, null); l.code = String(snap.sampleCode || snap.sku || '');
        l.warehouse = l.warehouse || snap.warehouse || KHO_DEFAULT_WAREHOUSE;
        l.catalogUnit = snap.unit || l.catalogUnit || '';
        l.sampleCode = snap.sampleCode || weighSampleCandidate(l.sampleCode, l.name, l.code);
        continue;
      }
      l.name = hit.name; l.code = String(hit.code || ''); l.warehouse = hit.warehouse || ''; l.catalogUnit = hit.unit || '';
      /* v3.73: chốt mã mẫu từ danh mục POS lúc tạo phiếu (lưu bền);
         mã Sale chọn chỉ nhận khi khớp danh mục thật. */
      l.sampleCode = weighSampleCodeOf({ product_code: l.code, product_name: l.name, warehouse: l.warehouse })
        || weighSampleCandidate(l.sampleCode, l.name, l.code);
    }
    await dbEnsureWeighSchema();
    let code = slipCode('CAN');
    const taken = (await dbQuery('SELECT id FROM weigh_requests WHERE code=$1', [code])).rows.length;
    if (taken) { let n = 2; while ((await dbQuery('SELECT id FROM weigh_requests WHERE code=$1', [code + '-' + n])).rows.length) n++; code = code + '-' + n; }
    const now = Date.now();
    const ins = await dbQuery(
      `INSERT INTO weigh_requests (code, sale_id, sale_name, pos_order_id, note, created_at_text, created_ms)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [code, user.id, user.name, String(b.posOrderId || '').trim(), String(b.note || '').trim().slice(0, 300), nowText(), now]);
    const reqId = Number(ins.rows[0].id);
    for (let i = 0; i < linesIn.length; i++) {
      const l = linesIn[i];
      await dbQuery(
        `INSERT INTO weigh_lines (request_id, line_no, product_name, product_code, sample_code, warehouse, unit, catalog_unit, requested_qty, sale_note, status, created_ms, backup_photo_file_id, backup_photo_url, backup_photo_by, backup_photo_at_text, backup_photo_ms)
         VALUES ($1,$2,$3,$4,$5,$6,'Kg',$7,NULL,$8,'waiting',$9,$10,$11,$12,$13,$14)`,
        [reqId, i + 1, l.name, l.code, l.sampleCode || '', l.warehouse, l.catalogUnit, l.saleNote, now,
          /^https:\/\/(drive|docs)\.google\.com\//.test(l.photoUrl) ? l.photoFileId : '',
          /^https:\/\/(drive|docs)\.google\.com\//.test(l.photoUrl) ? l.photoUrl : '',
          /^https:\/\/(drive|docs)\.google\.com\//.test(l.photoUrl) ? user.name : '',
          /^https:\/\/(drive|docs)\.google\.com\//.test(l.photoUrl) ? nowText() : '',
          /^https:\/\/(drive|docs)\.google\.com\//.test(l.photoUrl) ? now : 0]);
    }
    const lineSummary = linesIn.map(l => `${l.name}${l.sampleCode ? ' [Mã mẫu ' + l.sampleCode + ']' : ''}${l.saleNote ? ' (Note: ' + l.saleNote + ')' : ''}`).join(', ');
    await weighEvent(code, 0, 'Sale tạo phiếu', user, `${linesIn.length} dòng: ${lineSummary}${b.posOrderId ? ' · Đơn POS ' + String(b.posOrderId).trim() : ''}`);
    audit(req, user, 'Cân hàng — tạo phiếu', `${code} · ${lineSummary}`);
    await weighNotify(weighStaffNames('kho'), `Cân hàng: phiếu mới ${code} của ${user.name} — ${lineSummary}. Kho xác nhận nhận việc trên app giúp nhé.`);
    return send(res, 200, { ok: true, id: reqId, code });
  }

async function khoApiWeighHeartbeatPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { needAct, send, weighSpeakerBeat } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'kho') return send(res, 403, { error: 'Chỉ thiết bị Kho mới gửi tín hiệu loa.' });
    const sp = await weighSpeakerBeat(user);
    return send(res, 200, { ok: true, lastSeenMs: sp.lastSeenMs });
  }

async function khoApiWeighAckPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, dbEnsureWeighSchema, dbQuery, isAdmin, needAct, nowText, readBody, send, weighEvent, weighNotify, weighRequestedText } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'kho' && !isAdmin(user)) return send(res, 403, { error: 'Chỉ Kho mới xác nhận nhận việc cân.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    await dbEnsureWeighSchema();
    const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Boolean);
    const targets = ids.length
      ? (await dbQuery(`SELECT * FROM weigh_requests r WHERE r.id IN (${ids.map((_, i) => '$' + (i + 1)).join(',')}) AND r.ack_by='' AND r.deleted_ms=0 AND r.cancelled_ms=0 AND EXISTS (SELECT 1 FROM weigh_lines l WHERE l.request_id=r.id AND l.status='waiting')`, ids)).rows
      : (await dbQuery(`SELECT r.id, r.code, r.sale_id, r.sale_name, r.pos_order_id, r.note, r.ack_by, r.ack_at_text, r.ack_ms, r.created_at_text, r.created_ms, r.cancelled_ms, r.cancelled_by, r.cancelled_at_text, r.cancel_reason FROM weigh_requests r
           WHERE r.ack_by='' AND r.deleted_ms=0 AND r.cancelled_ms=0
             AND r.id IN (SELECT request_id FROM weigh_lines WHERE status='waiting') ORDER BY r.id`)).rows;
    const ackedCodes = [];
    for (const r of targets) {
      const ackUpd = await dbQuery('UPDATE weigh_requests SET ack_by=$2, ack_by_id=$3, ack_at_text=$4, ack_ms=$5 WHERE id=$1 AND ack_by=\'\' RETURNING id',
        [r.id, user.name, user.id, nowText(), Date.now()]);
      if (!ackUpd.rows.length) continue; /* Kho khac vua nhan, khong bao trung */
      ackedCodes.push(String(r.code));
      const ackLines = (await dbQuery('SELECT product_name, requested_qty, sale_note FROM weigh_lines WHERE request_id=$1 ORDER BY line_no, id', [r.id])).rows;
      const ackSummary = ackLines.map(x => `${x.product_name} (${weighRequestedText(x)})`).join(', ');
      await weighEvent(r.code, 0, 'Kho xác nhận nhận việc', user, ackSummary);
      await weighNotify([r.sale_name], `Cân hàng: Kho (${user.name}) đã nhận phiếu ${r.code} và sẽ cân ngay — ${ackSummary}.`);
    }
    audit(req, user, 'Cân hàng — Kho nhận việc', ackedCodes.join(', ') || '(không có phiếu chờ)');
    return send(res, 200, { ok: true, acked: ackedCodes });
  }

async function khoApiWeighPhotoPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { PHOTO_FOLDER_DEFS, audit, crypto, ensurePhotoFolderId, needAct, nowParts, readBody, send, uploadToDrive } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'kho') return send(res, 403, { error: 'Chỉ Kho mới tải ảnh cân.' });
    const b = await readBody(req);
    const m = String(b.dataUrl || '').match(/^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!m) return send(res, 400, { error: 'Ảnh không đúng định dạng (cần ảnh dạng data URL base64).' });
    const mime = m[1].toLowerCase();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) return send(res, 400, { error: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.' });
    const buf = Buffer.from(m[2], 'base64');
    if (!buf.length) return send(res, 400, { error: 'Ảnh rỗng.' });
    if (buf.length > 2.5 * 1024 * 1024) return send(res, 400, { error: 'Ảnh quá lớn (tối đa 2,5MB). Hãy chụp lại hoặc để app nén nhỏ hơn.' });
    const np = nowParts();
    const ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
    const name = `CAN-HANG_${np.year}${np.month}${np.day}-${np.hour}${np.minute}${np.second}_${crypto.randomBytes(3).toString('hex')}.${ext}`;
    try {
      const folderId = await ensurePhotoFolderId('weigh');
      const up = await uploadToDrive({ name, mimeType: mime, buffer: buf, folderId });
      if (!up.id || !up.webViewLink) throw new Error('Drive không trả về thông tin file.');
      audit(req, user, 'Cân hàng — tải ảnh cân', name);
      return send(res, 200, { ok: true, fileId: up.id, webViewLink: up.webViewLink, folderKind: 'weigh', folderId, folderName: PHOTO_FOLDER_DEFS.weigh.name });
    } catch (e) { return send(res, 400, { error: 'Tải ảnh lên Google Drive thất bại: ' + e.message }); }
  }

async function khoApiWeighPhotoFileGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbConfigured, dbEnsureWeighSchema, dbQuery, needFeature, send, sendDrivePhoto } = deps;

    /* Ảnh cân qua máy chủ app (cùng nguồn) để Sale phóng to + copy
       dán gửi khách — fileId phải thuộc 1 dòng cân thật. */
    if (!needFeature(req, res, 'weigh')) return;
    const fileId = String(url.searchParams.get('fileId') || '').trim();
    if (!fileId || !dbConfigured()) return send(res, 404, { error: 'Không tìm thấy ảnh cân.' });
    await dbEnsureWeighSchema();
    const hit = (await dbQuery('SELECT id FROM weigh_lines WHERE photo_file_id=$1 OR backup_photo_file_id=$1 LIMIT 1', [fileId])).rows[0];
    if (!hit) return send(res, 404, { error: 'Không tìm thấy ảnh cân.' });
    try { return await sendDrivePhoto(req, res, fileId, 'ảnh cân'); }
    catch (e) { return send(res, 400, { error: 'Không tải được ảnh cân từ Drive: ' + e.message }); }
  }

async function khoApiWeighReadScaleTestPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, isAdmin, send, weighGeminiTest } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới kiểm tra kết nối đọc số.' });
    const out = await weighGeminiTest();
    audit(req, user, 'Cân hàng — kiểm tra đọc số', out.ok ? ('tốt · ' + out.model) : (out.reason || 'lỗi'));
    return send(res, 200, out);
  }

async function khoApiWeighReadScalePostHandler(__deps, __ctx) {
  const { req, res, url, user, method, path: p } = __ctx;
  const { audit, isAdmin, needAct, readBody, send, weighReadScale } = __deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'kho' && !isAdmin(user)) return send(res, 403, { error: 'Chỉ Kho/Admin mới dùng đọc số cân tự động.' });
    const b = await readBody(req);
    const t0 = Date.now();
    const out = await weighReadScale(Array.isArray(b.dataUrls) && b.dataUrls.length ? b.dataUrls : b.dataUrl, { live: !!b.live });
    out.durationMs = Date.now() - t0;
    const ctx = b.ctx && typeof b.ctx === 'object' ? b.ctx : {};
    const ctxText = [ctx.code, ctx.prod].filter(Boolean).join(' · ');
    audit(req, user, 'Cân hàng — quét số cân' + (b.live ? ' (camera trực tiếp)' : ''), (ctxText ? ctxText + ' · ' : '') + (out.ok
      ? `đọc ${out.qtyKg} kg · conf ${out.confidence} · ${out.model || ''} · ${out.images || 1} ảnh · ${out.durationMs}ms`
      : `không đọc được · ${out.reason || 'lỗi'} · ${out.model || ''} · ${out.durationMs}ms`));
    return send(res, 200, out);
  }

async function khoApiWeighScanCountGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { isAdmin, loadAuditRows, send } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xem số lượt quét.' });
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const get = t => parts.find(x => x.type === t).value;
    let resetDate = `${get('year')}-${get('month')}-${get('day')}`;
    if (Number(get('hour')) < 15) {
      const d = new Date(resetDate + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1);
      resetDate = d.toISOString().slice(0, 10);
    }
    const resetKey = resetDate + ' 15:00:00';
    const used = await loadAuditRows({ countOnly: true, actionLike: ['%quét số cân%'], fromKey: resetKey });
    return send(res, 200, { ok: true, used, limit: 500, resetAt: resetKey });
  }

async function khoApiWeighScanLogGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbEnsureWeighSchema, dbQuery, isAdmin, loadAuditRows, send } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xuất nhật ký quét cân.' });
    const rows = await loadAuditRows({ actionLike: ['%quét số cân%', '%kiểm tra đọc số%'], limit: 1000 });
    let lines = [];
    try {
      await dbEnsureWeighSchema();
      lines = (await dbQuery(`SELECT r.code, l.line_no, l.product_name, l.qty, l.machine_qty, l.machine_conf, l.machine_source, l.weighed_by, l.weighed_at_text, l.photo_file_id, l.photo_url, l.status
        FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id
        WHERE l.machine_qty IS NOT NULL ORDER BY l.weighed_ms DESC LIMIT 500`)).rows;
    } catch {}
    return send(res, 200, { ok: true, scans: rows, lines });
  }

async function khoApiWeighLineWeighPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WEIGH_STATUS_LABEL, audit, dbConfigured, dbEnsureWeighSchema, dbQuery, https, isAdmin, needAct, nowText, readBody, round3, send, weighActualDiffText, weighCfg, weighEvent, weighNotify, weighRequestedText } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'kho' && !isAdmin(user)) return send(res, 403, { error: 'Chỉ Kho mới cân hàng.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    let qty = Number(String(b.qty == null ? '' : b.qty).replace(',', '.'));
    const machineQtyRaw = (b.machineQty == null || b.machineQty === '') ? null
      : Number(String(b.machineQty).replace(',', '.'));
    /* v86: client cũ biến kg thập phân 1.555 thành 1555 khi đọc
       form. Số máy quét hợp lệ là chuẩn, tự chữa đúng trường hợp
       qty gấp đúng 1000 lần số máy quét, không nới giới hạn khác. */
    if (Number.isFinite(qty) && Number.isFinite(machineQtyRaw)
        && machineQtyRaw > 0 && machineQtyRaw <= 30
        && Math.abs(qty / 1000 - machineQtyRaw) <= 0.0005)
      qty = machineQtyRaw;
    if (!Number.isFinite(qty) || qty <= 0 || qty > 500) return send(res, 400, { error: 'Số lượng cân (kg) chưa đúng — kiểm tra lại số trên cân.' });
    const photoFileId = String(b.photoFileId || '').trim();
    const photoUrl = String(b.photoUrl || '').trim();
    const photoPending = !!b.photoPending && !photoFileId;
    if (!photoPending && (!photoFileId || !/^https:\/\/(drive|docs)\.google\.com\//.test(photoUrl))) return send(res, 400, { error: 'Cần chụp ảnh cân rõ sản phẩm và số cân trước khi bấm Đã cân.' });
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.sale_name, r.ack_by, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (Number(l.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
    if (Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy.' });
    if (l.status !== 'waiting') return send(res, 400, { error: `Dòng này đang ở trạng thái ${WEIGH_STATUS_LABEL[l.status] || l.status} — không cân lại tại đây.` });
    const cfg = weighCfg();
    const now = Date.now();
    const machineQty = machineQtyRaw;
    const machineConf = (b.machineConf == null || b.machineConf === '') ? null : Number(b.machineConf);
    const machineSource = ['opencv', 'gemini'].includes(String(b.machineSource || '')) ? String(b.machineSource) : '';
    /* v77 June chốt không nhập tay: chỉ lưu đúng số máy quét. */
    if (!Number.isFinite(machineQty) || !machineSource || !(machineConf >= 0.5) || Math.abs(qty - machineQty) > 0.0005)
      return send(res, 400, { error: 'Chưa quét được số cân — chụp thẳng màn hình cân gần hơn rồi chụp lại, không nhập tay.' });
    const weighUpd = await dbQuery(
      `UPDATE weigh_lines SET status='weighed', weighed_by=$2, weighed_by_id=$3, weighed_at_text=$4, weighed_ms=$5,
         qty=$6, machine_qty=$7, machine_conf=$8, machine_source=$12, photo_file_id=$9, photo_url=$10, hold_until_ms=$11, remind_sent=false
       WHERE id=$1 AND status='waiting' RETURNING id`,
      [l.id, user.name, user.id, nowText(), now, round3(qty),
       Number.isFinite(machineQty) ? round3(machineQty) : null,
       Number.isFinite(machineConf) ? machineConf : null,
       photoFileId, photoUrl, 0, machineSource]); /* hold_until=0: không hết hạn tự nhả */
    if (!weighUpd.rows.length) return send(res, 409, { error: 'Dòng cân vừa đổi trạng thái — tải lại danh sách rồi thử lại.' });
    if (!l.ack_by) {
      await dbQuery('UPDATE weigh_requests SET ack_by=$2, ack_by_id=$3, ack_at_text=$4, ack_ms=$5 WHERE id=$1 AND ack_by=\'\'',
        [l.request_id, user.name, user.id, nowText(), now]);
      await weighEvent(l.req_code, 0, 'Kho xác nhận nhận việc', user, `${l.product_name} (${weighRequestedText(l)})`);
    }
    await weighEvent(l.req_code, l.id, 'Kho đã cân', user,
      `${l.product_name} · ${weighActualDiffText(l, qty)}${Number.isFinite(machineQty) ? ` · máy đọc ${round3(machineQty)} kg (${machineSource || 'máy'})` : ''}`);
    audit(req, user, 'Cân hàng — đã cân', `${l.req_code} · ${l.product_name} · ${weighActualDiffText(l, qty)}`);
    await weighNotify([l.sale_name], `Cân hàng: ${l.product_name} đã cân — ${weighActualDiffText(l, qty)} (phiếu ${l.req_code}, Kho ${user.name}). Hàng đang giữ chờ bạn bấm Mua hàng/Hủy mua. ${photoPending ? 'Ảnh đang lưu.' : 'Ảnh đã lưu.'}`);
    return send(res, 200, { ok: true, photoPending, holdUntilMs: 0, holdMinutes: 0, heldQty: round3(qty) });
  }

async function khoApiWeighLinePhotoPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbConfigured, dbEnsureWeighSchema, dbQuery, https, isAdmin, needAct, readBody, send, weighEvent, weighNotify } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'kho' && !isAdmin(user)) return send(res, 403, { error: 'Chỉ Kho mới gắn ảnh cân.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    const photoFileId = String(b.photoFileId || '').trim();
    const photoUrl = String(b.photoUrl || '').trim();
    if (!photoFileId || !/^https:\/\/(drive|docs)\.google\.com\//.test(photoUrl))
      return send(res, 400, { error: 'Ảnh cân chưa lưu xong trên Drive.' });
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.sale_name FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (!['weighed','confirmed','ordered'].includes(l.status))
      return send(res, 400, { error: 'Dòng cân chưa lưu số kg.' });
    if (String(l.photo_file_id || '') === photoFileId)
      return send(res, 200, { ok: true, lineId: l.id, photoFileId, photoUrl, duplicate: true });
    await dbQuery('UPDATE weigh_lines SET photo_file_id=$2, photo_url=$3 WHERE id=$1',
      [l.id, photoFileId, photoUrl]);
    await weighEvent(l.req_code, l.id, 'Ảnh cân đã lưu Drive', user, l.product_name);
    await weighNotify([l.sale_name], `Cân hàng: ảnh ${l.product_name} phiếu ${l.req_code} đã lưu.`);
    return send(res, 200, { ok: true, lineId: l.id, photoFileId, photoUrl });
  }

async function khoApiWeighLineBackupPhotoPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, dbEnsureWeighSchema, dbQuery, https, isAdmin, needAct, nowText, readBody, send, weighEvent } = deps;

    /* v2.221226.55 June: Chụp ảnh dự phòng, điền mã cân bằng tay —
       lưu Drive gắn đúng phiếu/dòng, KHÔNG quét kg, KHÔNG Gemini,
       KHÔNG đổi kg/trạng thái dòng (vẫn chờ cân). Kho/Admin mọi
       phiếu; Sale chỉ phiếu của mình. */
    if (!needAct(req, res, 'weigh')) return;
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    const photoFileId = String(b.photoFileId || '').trim();
    const photoUrl = String(b.photoUrl || '').trim();
    /* v55: mã cân do người chụp điền tay, máy chủ không tự sinh. */
    const manualCode = String(b.manualCode || b.backupCode || '').trim().replace(/\s+/g, ' ').slice(0, 64);
    if (!manualCode || !/[\p{L}\p{N}]/u.test(manualCode))
      return send(res, 400, { error: 'Chưa điền mã cân bằng tay.' });
    if (!photoFileId || !/^https:\/\/(drive|docs)\.google\.com\//.test(photoUrl))
      return send(res, 400, { error: 'Ảnh dự phòng chưa lưu xong trên Drive.' });
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.sale_id, r.sale_name, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (Number(l.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
    if (Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy.' });
    const isOwnerSale = user.dept === 'sale'
      && (String(l.sale_id || '') ? String(l.sale_id) === String(user.id) : l.sale_name === user.name);
    if (!(user.dept === 'kho' || isAdmin(user) || isOwnerSale))
      return send(res, 403, { error: 'Chỉ Kho hoặc Sale chủ phiếu mới chụp ảnh dự phòng.' });
    if (['cancelled'].includes(l.status))
      return send(res, 400, { error: 'Dòng cân này đã hủy — không gắn ảnh dự phòng.' });
    if (String(l.backup_photo_file_id || '') === photoFileId)
      return send(res, 200, { ok: true, lineId: l.id, photoFileId, photoUrl, duplicate: true, backupPhotoCode: l.backup_photo_code || manualCode, backupPhotoBy: l.backup_photo_by || '', backupPhotoAt: l.backup_photo_at_text || '' });
    const atText = nowText();
    await dbQuery('UPDATE weigh_lines SET backup_photo_file_id=$2, backup_photo_url=$3, backup_photo_by=$4, backup_photo_at_text=$5, backup_photo_ms=$6, backup_photo_code=$7 WHERE id=$1',
      [l.id, photoFileId, photoUrl, user.name, atText, Date.now(), manualCode]);
    await weighEvent(l.req_code, l.id, 'Ảnh dự phòng phiếu cân', user, `${l.product_name} · mã cân ${manualCode}`);
    audit(req, user, 'Cân hàng — ảnh dự phòng', `${l.req_code} · ${l.product_name} · mã cân ${manualCode} · không quét kg`);
    return send(res, 200, { ok: true, lineId: l.id, photoFileId, photoUrl, backupPhotoCode: manualCode, backupPhotoBy: user.name, backupPhotoAt: atText, status: l.status, qty: l.qty == null ? null : Number(l.qty) });
  }

async function khoApiWeighLineBackupCodeDeletePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, dbEnsureWeighSchema, dbQuery, isAdmin, needAct, nowText, readBody, send, weighEvent, weighRevision } = deps;

    /* v2.221226.65: Kho/Admin xóa riêng mã cân điền tay trên
       phiếu cân. Chỉ làm rỗng backup_photo_code; không xóa phiếu,
       dòng, ảnh dự phòng, kg hay trạng thái. Bắt xác nhận ở giao
       diện + lý do; lịch sử weigh_events/audit giữ mã đã xóa,
       phiếu, người xóa, thời gian và lý do. */
    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'kho' && !isAdmin(user))
      return send(res, 403, { error: 'Chỉ Kho hoặc Admin mới xóa được mã cân.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    const reason = String(b.reason || '').trim().replace(/\s+/g, ' ').slice(0, 300);
    if (!reason) return send(res, 400, { error: 'Nhập lý do xóa mã cân.' });
    const expectedCode = String(b.code || b.backupPhotoCode || '').trim().replace(/\s+/g, ' ').slice(0, 64);
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (Number(l.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
    if (Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy.' });
    const deletedCode = String(l.backup_photo_code || '').trim().replace(/\s+/g, ' ');
    if (!deletedCode) return send(res, 200, { ok: true, lineId: l.id, ticketCode: l.req_code, deletedCode: expectedCode, alreadyDeleted: true, backupPhotoCode: '', weighRev: curRev() });
    if (expectedCode && expectedCode !== deletedCode)
      return send(res, 409, { error: 'Mã cân vừa thay đổi — tải lại phiếu rồi thử lại.', code: 'WEIGH_CODE_CHANGED' });
    const upd = await dbQuery(
      "UPDATE weigh_lines SET backup_photo_code='' WHERE id=$1 AND backup_photo_code=$2 RETURNING id",
      [l.id, l.backup_photo_code]);
    if (!upd.rows.length)
      return send(res, 409, { error: 'Mã cân vừa thay đổi — tải lại phiếu rồi thử lại.', code: 'WEIGH_CODE_CHANGED' });
    const atText = nowText();
    await weighEvent(l.req_code, l.id, 'Xóa mã cân', user,
      `${l.product_name} · mã cân đã xóa ${deletedCode} · lý do: ${reason}`);
    audit(req, user, 'Cân hàng — xóa mã cân',
      `${l.req_code} · ${l.product_name} · mã cân đã xóa ${deletedCode} · ${atText} · lý do: ${reason}`);
    return send(res, 200, { ok: true, lineId: l.id, ticketCode: l.req_code,
      deletedCode, deletedBy: user.name, deletedAt: atText, reason,
      backupPhotoCode: '', weighRev: curRev(), status: l.status,
      qty: l.qty == null ? null : Number(l.qty) });
  }

async function khoApiWeighLineOutPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WEIGH_STATUS_LABEL, audit, dbConfigured, dbEnsureWeighSchema, dbQuery, isAdmin, needAct, nowText, readBody, send, weighEvent, weighNotify, weighRequestedText } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'kho' && !isAdmin(user)) return send(res, 403, { error: 'Chỉ Kho mới báo hết hàng.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.sale_name, r.ack_by, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (Number(l.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
    if (Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy.' });
    if (l.status !== 'waiting') return send(res, 400, { error: `Dòng này đang ở trạng thái ${WEIGH_STATUS_LABEL[l.status] || l.status}.` });
    const outUpd = await dbQuery("UPDATE weigh_lines SET status='out', weighed_by=$2, weighed_by_id=$3, weighed_at_text=$4, weighed_ms=$5 WHERE id=$1 AND status='waiting' RETURNING id",
      [l.id, user.name, user.id, nowText(), Date.now()]);
    if (!outUpd.rows.length) return send(res, 409, { error: 'Dòng cân vừa đổi trạng thái — tải lại danh sách rồi thử lại.' });
    if (!l.ack_by) {
      await dbQuery('UPDATE weigh_requests SET ack_by=$2, ack_by_id=$3, ack_at_text=$4, ack_ms=$5 WHERE id=$1 AND ack_by=\'\'',
        [l.request_id, user.name, user.id, nowText(), Date.now()]);
      await weighEvent(l.req_code, 0, 'Kho xác nhận nhận việc', user, `${l.product_name} (${weighRequestedText(l)})`);
    }
    await weighEvent(l.req_code, l.id, 'Kho báo hết hàng', user, `${l.product_name} · ${weighRequestedText(l)}`);
    audit(req, user, 'Cân hàng — hết hàng', `${l.req_code} · ${l.product_name}`);
    await weighNotify([l.sale_name], `Cân hàng: ${l.product_name} đã HẾT HÀNG — ${weighRequestedText(l)} (phiếu ${l.req_code}, Kho ${user.name} báo). Sale báo khách giúp nhé.`);
    return send(res, 200, { ok: true });
  }

async function khoApiWeighLineRestockPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WEIGH_STATUS_LABEL, audit, dbConfigured, dbEnsureWeighSchema, dbQuery, isAdmin, needAct, readBody, send, weighAlertInvalidate, weighEvent, weighNotify, weighRequestedText } = deps;

    /* v2.201226.3: Kho báo đã có hàng lại: out -> waiting, loa lại. */
    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'kho' && !isAdmin(user)) return send(res, 403, { error: 'Chỉ Kho mới báo đã có hàng.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.sale_name, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (Number(l.deleted_ms) || Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa/hủy.' });
    if (l.status !== 'out' && l.status !== 'backordered') return send(res, 400, { error: `Dòng này đang ở trạng thái ${WEIGH_STATUS_LABEL[l.status] || l.status} — chỉ báo có hàng được dòng Hết hàng/Đã đặt hàng.` });
    const upd = await dbQuery("UPDATE weigh_lines SET status='waiting', weighed_by='', weighed_by_id='', weighed_at_text='', weighed_ms=0 WHERE id=$1 AND status IN ('out','backordered') RETURNING id", [l.id]);
    if (!upd.rows.length) return send(res, 409, { error: 'Dòng cân vừa đổi trạng thái — tải lại danh sách rồi thử lại.' });
    await dbQuery("UPDATE weigh_requests SET ack_by='', ack_by_id='', ack_at_text='', ack_ms=0 WHERE id=$1", [l.request_id]);
    weighAlertInvalidate();
    await weighEvent(l.req_code, l.id, 'Kho báo đã có hàng', user, `${l.product_name} · ${weighRequestedText(l)}`);
    audit(req, user, 'Cân hàng — đã có hàng lại', `${l.req_code} · ${l.product_name}`);
    await weighNotify([l.sale_name], `Cân hàng: ${l.product_name} ĐÃ CÓ HÀNG lại (phiếu ${l.req_code}) — Kho sẽ cân ngay.`);
    return send(res, 200, { ok: true });
  }

async function khoApiWeighPosPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbConfigured, dbEnsureWeighSchema, dbQuery, needAct, readBody, send, weighEvent } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'sale') return send(res, 403, { error: 'Chỉ Sale mới gắn mã đơn POS vào phiếu cân.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    await dbEnsureWeighSchema();
    const r = (await dbQuery('SELECT * FROM weigh_requests WHERE id=$1', [Number(b.requestId) || 0])).rows[0];
    if (!r) return send(res, 404, { error: 'Không tìm thấy phiếu cân.' });
    if (Number(r.deleted_ms) && p !== '/api/weigh/delete') return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
    if (Number(r.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy.' });
    if (String(r.sale_id) !== String(user.id)) return send(res, 403, { error: 'Chỉ Sale tạo phiếu mới thao tác được trên phiếu của mình.' });
    const posId = String(b.posOrderId || '').trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9._-]{3,31}$/.test(posId)) return send(res, 400, { error: 'Nhập mã đơn POS hợp lệ (4–32 ký tự chữ/số) rồi mới xuất kho.' });
    const dupPos = (await dbQuery(`SELECT r.code FROM weigh_requests r JOIN weigh_lines l ON l.request_id=r.id
      WHERE r.pos_order_id=$1 AND r.id<>$2 AND l.status='ordered' AND r.deleted_ms=0 AND r.cancelled_ms=0 LIMIT 1`, [posId, r.id])).rows[0];
    if (dupPos) return send(res, 409, { error: `Mã đơn POS ${posId} đã xuất kho ở phiếu cân ${dupPos.code} — kiểm tra lại, không xuất trùng.` });
    const ordered = (await dbQuery("SELECT id FROM weigh_lines WHERE request_id=$1 AND status='ordered' LIMIT 1", [r.id])).rows[0];
    if (ordered && String(r.pos_order_id) && String(r.pos_order_id) !== posId) {
      return send(res, 400, { error: 'Phiếu đã có dòng trừ kho theo mã POS cũ — không đổi mã được nữa, báo Kho/Admin nếu nhầm.' });
    }
    await dbQuery('UPDATE weigh_requests SET pos_order_id=$2 WHERE id=$1', [r.id, posId]);
    await weighEvent(r.code, 0, 'Sale gắn mã POS', user, `Đơn POS ${posId}`);
    return send(res, 200, { ok: true, posOrderId: posId });
  }

async function khoApiWeighLineConfirmPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_TABS, WEIGH_STATUS_LABEL, appendKhoRows, audit, dbConfigured, dbEnsureWeighSchema, dbQuery, https, khoWriteGuardError, loadKho, needAct, nowFull, nowText, readBody, send, slipCode, slipCodeNextFree, slipCodeTaken, weighActualDiffText, weighEvent, weighLoadDeductedMirror, weighNotify, weighStaffNames, weighSweep } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'sale') return send(res, 403, { error: 'Chỉ Sale chủ phiếu mới bấm Mua hàng được. Kho không bấm thay Sale.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    await weighSweep();
    const b = await readBody(req);
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.sale_id, r.sale_name, r.pos_order_id, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (Number(l.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
    if (Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy.' });
    if (String(l.sale_id) !== String(user.id)) return send(res, 403, { error: 'Chỉ Sale chủ phiếu mới bấm Mua hàng được trên phiếu của mình. Kho không bấm thay Sale.' });
    /* June chốt 28/12/2026: Sale xác nhận mua phải ghi mã đơn POS
       mới cho xuất/trừ kho. Đã đặt hàng (backordered) chưa mua thật
       nên không qua đường này. */
    const posOrderId = String(b.posOrderId || l.pos_order_id || '').trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9._-]{3,31}$/.test(posOrderId)) {
      return send(res, 400, { error: 'Nhập mã đơn POS hợp lệ (4–32 ký tự chữ/số) rồi mới xuất kho.' });
    }
    /* Chống trùng: đã Mua rồi thì trả lại phiếu xuất cũ, không trừ lần hai;
       gửi mã khác mã đã xuất thì chặn rõ. */
    if (l.status === 'ordered' && l.deduct_slip_code) {
      if (String(l.pos_order_id || '').trim().toUpperCase() !== posOrderId) {
        return send(res, 409, { error: `Dòng này đã xuất kho theo mã đơn POS ${l.pos_order_id || '—'} (phiếu ${l.deduct_slip_code}) — không đổi mã/xuất trùng.` });
      }
      return send(res, 200, { ok: true, duplicate: true, deductSlipCode: String(l.deduct_slip_code), status: 'ordered', weighCode: l.req_code, posOrderId });
    }
    const backupKg = Number((String(l.backup_photo_code || '').match(/\d+(?:[.,]\d+)?/) || ['0'])[0].replace(',', '.')) || 0;
    const backupReady = l.status === 'waiting' && backupKg > 0 && (l.backup_photo_file_id || l.backup_photo_url);
    if (backupReady && !(Number(l.qty) > 0)) l.qty = backupKg;
    if (l.status !== 'weighed' && !backupReady) return send(res, 400, { error: `Dòng này đang ở trạng thái ${WEIGH_STATUS_LABEL[l.status] || l.status} — chỉ xác nhận được dòng Chờ xác nhận.` });
    /* Mã đơn đã dùng xuất ở phiếu cân khác: chặn xuất trùng.
       Nhiều dòng cùng một phiếu cân dùng chung một mã đơn được. */
    const dupPos = (await dbQuery(`SELECT r.code FROM weigh_requests r JOIN weigh_lines wl ON wl.request_id=r.id
      WHERE r.pos_order_id=$1 AND r.id<>$2 AND wl.status='ordered'
        AND r.deleted_ms=0 AND r.cancelled_ms=0 LIMIT 1`, [posOrderId, l.request_id])).rows[0];
    if (dupPos) return send(res, 409, { error: `Mã đơn POS ${posOrderId} đã xuất kho ở phiếu cân ${dupPos.code} — kiểm tra lại, không xuất trùng.` });
    const orderedSameReq = (await dbQuery("SELECT id FROM weigh_lines WHERE request_id=$1 AND status='ordered' LIMIT 1", [l.request_id])).rows[0];
    if (orderedSameReq && String(l.pos_order_id || '').trim().toUpperCase() !== posOrderId) {
      return send(res, 409, { error: `Phiếu cân ${l.req_code} đã xuất kho theo mã đơn POS ${l.pos_order_id || '—'} — không đổi mã giữa chừng.` });
    }
    const previousPosOrderId = String(l.pos_order_id || '');
    if (posOrderId !== previousPosOrderId.trim().toUpperCase()) {
      await dbQuery('UPDATE weigh_requests SET pos_order_id = $2 WHERE id = $1', [l.request_id, posOrderId]);
      l.pos_order_id = posOrderId;
    }
    const guard = await khoWriteGuardError();
    if (guard) return send(res, 400, { error: guard });
    let slip = slipCode('XH');
    if (slipCodeTaken(slip)) slip = slipCodeNextFree(slip);
    const note = `Phiếu cân ${l.req_code} · Dòng ${l.id} · Mã đơn POS ${posOrderId} · ${weighActualDiffText(l)}`;
    const photoCell = l.photo_file_id && /^https:\/\/(drive|docs)\.google\.com\//.test(String(l.photo_url || ''))
      ? `${l.photo_file_id}|${l.photo_url}` : '';
    /* Chốt dòng TRƯỚC khi tạo phiếu xuất: hai lượt bấm cùng lúc chỉ
       một lượt qua được, không trừ kho hai lần; tạo phiếu lỗi thì
       trả dòng về Đã cân. */
    const upd = await dbQuery(
      `UPDATE weigh_lines SET status='ordered', qty=$5, confirmed_by=$2, confirmed_at_text=$3, deduct_slip_code=$4
        WHERE id=$1 AND status IN ('weighed','waiting') RETURNING id`,
      [l.id, user.name, nowText(), slip, Number(l.qty) || 0]);
    if (!upd.rows.length) return send(res, 409, { error: 'Dòng cân vừa đổi trạng thái — tải lại danh sách rồi thử lại.' });
    try {
      await appendKhoRows(KHO_TABS.out, [[
        slip, l.warehouse || '', 'Bán hàng (yêu cầu cân)', '', nowFull(),
        l.product_name, l.product_code || '', Number(l.qty) || 0, 'Kg',
        note, user.name, '', '', '', photoCell
      ]]);
    } catch (e) {
      await dbQuery("UPDATE weigh_lines SET status='weighed', confirmed_by='', confirmed_at_text='', deduct_slip_code='' WHERE id=$1", [l.id]);
      if (!orderedSameReq && posOrderId !== previousPosOrderId.trim().toUpperCase()) {
        await dbQuery('UPDATE weigh_requests SET pos_order_id=$2 WHERE id=$1', [l.request_id, previousPosOrderId]);
      }
      return send(res, 400, { error: 'Tạo phiếu xuất trừ kho thất bại: ' + e.message });
    }
    await weighEvent(l.req_code, l.id, 'Sale xác nhận lấy — trừ kho', user, `${note} · phiếu xuất ${slip} · trừ kho theo cân thực tế ${Number(l.qty) || 0} Kg`);
    audit(req, user, 'Cân hàng — xác nhận lấy, trừ kho', `${l.req_code} · ${note} · phiếu xuất ${slip}`);
    await loadKho();
    await weighLoadDeductedMirror();
    await weighNotify(weighStaffNames('kho'), `Cân hàng: ${user.name} đã bấm Mua hàng ${l.product_name} — ${weighActualDiffText(l)} (phiếu ${l.req_code}, mã đơn POS ${posOrderId}, phiếu xuất ${slip}) — lấy đúng túi đã cân khi đóng gói nhé.`);
    return send(res, 200, { ok: true, deductSlipCode: slip, status: 'ordered', weighCode: l.req_code, posOrderId });
  }

async function khoApiWeighLineCancelPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WEIGH_OPEN, WEIGH_STATUS_LABEL, audit, dbConfigured, dbEnsureWeighSchema, dbQuery, khoWriteGuardError, needAct, nowText, readBody, send, weighActualDiffText, weighAlertInvalidate, weighEvent, weighNotify, weighReturnLine, weighSaleCancelLocks, weighStaffNames } = deps;

    /* v122: Sale chủ phiếu hủy dòng cân khi khách không lấy — chờ cân,
       đã cân (giải phóng giỏ) hoặc đã xác nhận lấy/đã trừ kho (hoàn kho
       đúng một lần qua weighReturnLine). Hủy mềm giữ vết, báo Kho,
       audit; bấm lại dòng đã hủy trả ok không hoàn/báo trùng. */
    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'sale') return send(res, 403, { error: 'Chỉ Sale chủ phiếu mới bấm Hủy mua được. Kho không bấm thay Sale.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    const reason = String(b.reason || '').trim() || 'Khách không lấy';
    await dbEnsureWeighSchema();
    const lineId = Number(b.lineId) || 0;
    if (weighSaleCancelLocks.has(lineId)) return send(res, 409, { error: 'Dòng cân đang được hủy — chờ lượt này xong rồi tải lại.' });
    weighSaleCancelLocks.add(lineId);
    try {
      const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.sale_id, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [lineId])).rows[0];
      if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
      if (Number(l.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
      if (Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy.' });
      if (String(l.sale_id) !== String(user.id)) return send(res, 403, { error: 'Chỉ Sale tạo phiếu mới hủy được phiếu của mình.' });
      if (l.status === 'cancelled') return send(res, 200, { ok: true, alreadyCancelled: true, returnSlipCode: String(l.return_slip_code || '') });
      if (!WEIGH_OPEN.includes(l.status) && l.status !== 'ordered' && l.status !== 'out' && l.status !== 'backordered') {
        return send(res, 400, { error: `Dòng này đã kết thúc (${WEIGH_STATUS_LABEL[l.status] || l.status}) — không hủy được nữa.` });
      }
      let returnSlipCode = '';
      if (l.status === 'ordered') {
        const guard = await khoWriteGuardError();
        if (guard) return send(res, 400, { error: guard });
        returnSlipCode = await weighReturnLine(l, user, `Sale hủy dòng — ${reason}`, {
          notifySale: false, eventAction: 'Sale hủy dòng — hoàn kho'
        });
      } else {
        const upd = await dbQuery(
          `UPDATE weigh_lines SET status='cancelled', cancel_reason=$2, cancelled_by=$3,
             cancelled_at_text=$4, hold_until_ms=0, remind_sent=false
            WHERE id=$1 AND status IN ('waiting','weighed','out','backordered') RETURNING id`,
          [l.id, reason, user.name, nowText()]);
        if (!upd.rows.length) return send(res, 409, { error: 'Dòng cân vừa đổi trạng thái — tải lại danh sách rồi thử lại.' });
        weighAlertInvalidate(); /* dừng loa chờ cân ngay nếu hủy dòng đang chờ */
        await weighEvent(l.req_code, l.id, 'Sale hủy dòng', user, `${l.product_name} · ${weighActualDiffText(l)} · ${reason}`);
      }
      audit(req, user, 'Cân hàng — Sale hủy dòng', `${l.req_code} · ${l.product_name} · ${weighActualDiffText(l)} · ${reason}${returnSlipCode ? ' · phiếu hoàn ' + returnSlipCode : ''}`);
      await weighNotify(weighStaffNames('kho'),
        `Cân hàng: ${user.name} đã hủy dòng ${l.product_name} (${weighActualDiffText(l)}) của phiếu ${l.req_code}. Lý do: ${reason}.`
        + (returnSlipCode ? ` Đã hoàn kho bằng phiếu ${returnSlipCode}, Kho trả hàng về tủ giúp nhé.`
          : l.status === 'weighed' ? ' Kho trả hàng từ giỏ riêng về tủ giúp nhé.' : ''));
      return send(res, 200, { ok: true, returnSlipCode, status: 'cancelled', heldReleased: l.status === 'weighed' ? (Number(l.qty) || 0) : 0 });
    } catch (e) {
      return send(res, 400, { error: 'Chưa hủy được dòng cân: ' + e.message });
    } finally {
      weighSaleCancelLocks.delete(lineId);
    }
  }

async function khoApiWeighLineReweighPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WEIGH_NOTE_MAX, dbConfigured, dbEnsureWeighSchema, dbQuery, needAct, nowText, readBody, round3, send, weighActualDiffText, weighCleanNote, weighEvent, weighNoteOf, weighNotify, weighRequestedText, weighStaffNames, weighSweep } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'sale') return send(res, 403, { error: 'Chỉ Sale mới yêu cầu cân lại.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    await weighSweep();
    const b = await readBody(req);
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.sale_id, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (Number(l.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
    if (Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy.' });
    if (String(l.sale_id) !== String(user.id)) return send(res, 403, { error: 'Chỉ Sale tạo phiếu mới yêu cầu cân lại trên phiếu của mình.' });
    if (l.status === 'ordered') return send(res, 400, { error: 'Dòng đã xác nhận lấy và trừ kho — chưa gọi lại cân được. Báo Kho/Admin gỡ/hoàn kho trước nhé.' });
    if (l.status !== 'weighed' && l.status !== 'out') return send(res, 400, { error: 'Chỉ gọi lại cân được dòng Đã cân/Hết hàng chưa xác nhận lấy.' });
    if ((Number(l.reweigh_count) || 0) >= 2) return send(res, 400, { error: 'Dòng này đã gọi lại cân đủ 2 lần — không gọi lại thêm được, tạo phiếu mới nếu vẫn cần cân.' });
    const hasNoteEdit = Object.prototype.hasOwnProperty.call(b, 'saleNote') || Object.prototype.hasOwnProperty.call(b, 'note');
    const nextSaleNote = hasNoteEdit ? weighCleanNote(b.saleNote != null ? b.saleNote : b.note) : weighNoteOf(l);
    if (nextSaleNote.length > WEIGH_NOTE_MAX) {
      return send(res, 400, { error: `Note cho Kho tối đa ${WEIGH_NOTE_MAX} ký tự nhé.` });
    }
    const hist = Array.isArray(l.history) ? l.history : [];
    hist.push({
      saleNote: weighNoteOf(l),
      nextSaleNote,
      requestedQty: l.requested_qty == null ? null : Number(l.requested_qty),
      diffQty: l.requested_qty == null || l.qty == null ? null : round3(Number(l.qty) - Number(l.requested_qty)),
      qty: l.qty == null ? null : Number(l.qty), machineQty: l.machine_qty == null ? null : Number(l.machine_qty),
      photoFileId: String(l.photo_file_id || ''), photoUrl: String(l.photo_url || ''),
      weighedBy: String(l.weighed_by || ''), weighedAt: String(l.weighed_at_text || ''),
      reweighBy: user.name, reweighAt: nowText(), reason: String(b.reason || 'Ảnh mờ/không rõ số cân').trim()
    });
    const reweighUpd = await dbQuery(
      `UPDATE weigh_lines SET status='waiting', sale_note=$3, qty=NULL, machine_qty=NULL, machine_conf=NULL, machine_source='',
         photo_file_id='', photo_url='', hold_until_ms=0, remind_sent=false, reweigh_count=reweigh_count+1, history=$2::jsonb
       WHERE id=$1 AND status IN ('weighed','out') RETURNING id`, [l.id, JSON.stringify(hist), nextSaleNote]);
    if (!reweighUpd.rows.length) return send(res, 409, { error: 'Dòng cân vừa đổi trạng thái — tải lại danh sách rồi thử lại.' });
    await dbQuery("UPDATE weigh_requests SET ack_by='', ack_by_id='', ack_at_text='', ack_ms=0 WHERE id=$1", [l.request_id]);
    const nextLine = { ...l, sale_note: nextSaleNote };
    await weighEvent(l.req_code, l.id, 'Sale yêu cầu cân lại', user,
      `${l.product_name} · bản cũ ${weighActualDiffText(l)} giữ vết trong nhật ký · ${weighRequestedText(nextLine)}`);
    await weighNotify(weighStaffNames('kho'), `Cân hàng: ${user.name} yêu cầu cân lại ${l.product_name} của phiếu ${l.req_code} — ${weighRequestedText(nextLine)} (ảnh/số chưa rõ). Kho cân lại và chụp rõ màn hình cân giúp nhé.`);
    return send(res, 200, { ok: true });
  }

async function khoApiWeighLineOrderedPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WEIGH_STATUS_LABEL, audit, dbConfigured, dbEnsureWeighSchema, dbQuery, needAct, readBody, send, weighEvent, weighNotify, weighRequestedText, weighStaffNames } = deps;

    /* Sale chu phieu ghi Da dat hang khi Kho bao het: luu ben Neon
       status backordered (tab Da dat hang, khong nut thao tac),
       khac ordered = da xac nhan lay + tru kho. Truoc day nut nay
       chi doi state/snapshot nen poll Neon ghi de ve Het hang. */
    if (!needAct(req, res, 'weigh')) return;
    if (user.dept !== 'sale') return send(res, 403, { error: 'Chỉ Sale mới ghi đã đặt hàng.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.sale_id, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (Number(l.deleted_ms) || Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa/hủy.' });
    if (String(l.sale_id) !== String(user.id)) return send(res, 403, { error: 'Chỉ Sale tạo phiếu mới ghi đã đặt hàng trên phiếu của mình.' });
    if (l.status === 'backordered') return send(res, 200, { ok: true, alreadyOrdered: true });
    if (l.status !== 'out') return send(res, 400, { error: `Dòng này đang ở trạng thái ${WEIGH_STATUS_LABEL[l.status] || l.status} — chỉ ghi đã đặt hàng được dòng Hết hàng.` });
    const ordUpd = await dbQuery("UPDATE weigh_lines SET status='backordered' WHERE id=$1 AND status='out' RETURNING id", [l.id]);
    if (!ordUpd.rows.length) return send(res, 409, { error: 'Dòng cân vừa đổi trạng thái — tải lại danh sách rồi thử lại.' });
    await weighEvent(l.req_code, l.id, 'Sale đã đặt hàng', user, `${l.product_name} · ${weighRequestedText(l)}`);
    audit(req, user, 'Cân hàng — Sale đã đặt hàng', `${l.req_code} · ${l.product_name}`);
    await weighNotify(weighStaffNames('kho'), `Cân hàng: ${user.name} đã đặt hàng ${l.product_name} của phiếu ${l.req_code} — hàng về Kho báo lại giúp nhé.`);
    return send(res, 200, { ok: true });
  }

async function khoApiWeighLineReturnPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, dbEnsureWeighSchema, dbQuery, isAdmin, khoWriteGuardError, needAct, readBody, send, weighReturnLine } = deps;

    if (!needAct(req, res, 'weigh')) return;
    if (!(user.dept === 'kho' || isAdmin(user))) return send(res, 403, { error: 'Chỉ Kho/Admin mới gỡ/hoàn kho dòng cân đã trừ.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    const reason = String(b.reason || '').trim();
    if (!reason) return send(res, 400, { error: 'Nhập lý do gỡ/hoàn kho.' });
    await dbEnsureWeighSchema();
    const l = (await dbQuery('SELECT l.*, r.code AS req_code, r.deleted_ms, r.cancelled_ms FROM weigh_lines l JOIN weigh_requests r ON r.id=l.request_id WHERE l.id=$1', [Number(b.lineId) || 0])).rows[0];
    if (!l) return send(res, 404, { error: 'Không tìm thấy dòng cân.' });
    if (Number(l.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
    if (Number(l.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy.' });
    if (l.status !== 'ordered') return send(res, 400, { error: 'Chỉ gỡ/hoàn được dòng đã xác nhận lấy và đã trừ kho.' });
    const guard = await khoWriteGuardError();
    if (guard) return send(res, 400, { error: guard });
    const code = await weighReturnLine(l, user, `Gỡ/hoàn kho: ${reason}`);
    audit(req, user, 'Cân hàng — gỡ/hoàn kho', `${l.req_code} · ${l.product_name} · ${reason} · phiếu hoàn ${code}`);
    return send(res, 200, { ok: true, returnSlipCode: code });
  }

async function khoApiWeighCancelPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WEIGH_OPEN, audit, dbConfigured, dbEnsureWeighSchema, dbQuery, isAdmin, khoWriteGuardError, nowText, readBody, send, weighActualDiffText, weighAdminCancelLocks, weighAlertInvalidate, weighEvent, weighNotify, weighReturnLine, weighStaffNames } = deps;

    /* v3.63: Admin tự hủy toàn phiếu cân đang hoạt động. Khác Xóa
       phiếu (ẩn phiếu): hủy giữ phiếu trong danh sách ở trạng thái
       Hủy, dừng loa, giải phóng giỏ, hoàn kho dòng đã trừ đúng một
       lần và báo Sale chủ phiếu + Kho. */
    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới hủy được phiếu cân.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    const reason = String(b.reason || '').trim();
    if (!reason) return send(res, 400, { error: 'Nhập lý do hủy phiếu cân.' });
    await dbEnsureWeighSchema();
    const requestId = Number(b.requestId) || 0;
    if (weighAdminCancelLocks.has(requestId)) return send(res, 409, { error: 'Phiếu cân đang được hủy — chờ lượt này xong rồi tải lại.' });
    weighAdminCancelLocks.add(requestId);
    try {
      const r = (await dbQuery('SELECT * FROM weigh_requests WHERE id=$1', [requestId])).rows[0];
      if (!r) return send(res, 404, { error: 'Không tìm thấy phiếu cân.' });
      if (Number(r.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
      if (Number(r.cancelled_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị Admin hủy trước đó.' });
      const lines = (await dbQuery('SELECT * FROM weigh_lines WHERE request_id=$1 ORDER BY line_no, id', [r.id])).rows;
      const openLines = lines.filter(l => WEIGH_OPEN.includes(l.status));
      if (!openLines.length) return send(res, 400, { error: 'Phiếu cân đã đóng hoặc đã hủy — không hủy lại được.' });
      const orderedLines = lines.filter(l => l.status === 'ordered');
      if (orderedLines.length) {
        const guard = await khoWriteGuardError();
        if (guard) return send(res, 400, { error: guard });
      }
      const returnedSlips = [];
      for (const l of orderedLines) {
        const code = await weighReturnLine(l, user, `Admin hủy phiếu cân: ${reason}`, {
          notifySale: false, eventAction: 'Admin hủy phiếu — hoàn kho'
        });
        if (code && !returnedSlips.includes(code)) returnedSlips.push(code);
      }
      const cancelReason = `Admin hủy phiếu: ${reason}`;
      const cancelled = await dbQuery(
        `UPDATE weigh_lines SET status='cancelled', cancel_reason=$2, cancelled_by=$3,
           cancelled_at_text=$4, hold_until_ms=0, remind_sent=false
          WHERE request_id=$1 AND status IN ('waiting','weighed') RETURNING id`,
        [r.id, cancelReason, user.name, nowText()]);
      const marked = await dbQuery(
        `UPDATE weigh_requests SET cancelled_by=$2, cancelled_by_id=$3, cancelled_at_text=$4,
           cancelled_ms=$5, cancel_reason=$6
          WHERE id=$1 AND cancelled_ms=0 AND deleted_ms=0 RETURNING id`,
        [r.id, user.name, user.id, nowText(), Date.now(), reason]);
      if (!marked.rows.length) return send(res, 409, { error: 'Phiếu cân vừa đổi trạng thái — tải lại danh sách rồi thử lại.' });
      weighAlertInvalidate(); /* dừng loa chờ cân ngay, không chờ poll kế tiếp */
      const summary = lines.map(x => `${x.product_name} (${weighActualDiffText(x)})`).join(', ');
      const returnText = returnedSlips.length ? ` Đã hoàn kho bằng phiếu ${returnedSlips.join(', ')}.` : '';
      await weighEvent(r.code, 0, 'Admin hủy phiếu cân', user,
        `${reason} · hủy ${cancelled.rows.length} dòng đang hoạt động · ${summary}${returnText}`);
      audit(req, user, 'Cân hàng — Admin hủy phiếu', `${r.code} · ${reason} · ${summary}${returnText}`);
      await weighNotify([r.sale_name, ...weighStaffNames('kho')],
        `Cân hàng: phiếu ${r.code} đã bị Admin (${user.name}) hủy — ${summary}. Lý do: ${reason}.${returnText} Kho trả hàng trong giỏ riêng về tủ giúp nhé.`);
      return send(res, 200, { ok: true, cancelledLines: cancelled.rows.length, returnedSlips });
    } catch (e) {
      return send(res, 400, { error: 'Chưa hủy được phiếu cân: ' + e.message });
    } finally {
      weighAdminCancelLocks.delete(requestId);
    }
  }

async function khoApiWeighDeletePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, dbEnsureWeighSchema, dbQuery, isAdmin, nowText, readBody, send, weighActualDiffText, weighEvent, weighNotify, weighStaffNames } = deps;

    /* v3.15: chỉ Admin xóa phiếu cân, xóa mềm giữ vết. */
    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xóa được phiếu cân.' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình cơ sở dữ liệu — báo Admin.' });
    const b = await readBody(req);
    const reason = String(b.reason || '').trim();
    if (!reason) return send(res, 400, { error: 'Nhập lý do xóa phiếu cân.' });
    await dbEnsureWeighSchema();
    const r = (await dbQuery('SELECT * FROM weigh_requests WHERE id=$1', [Number(b.requestId) || 0])).rows[0];
    if (!r) return send(res, 404, { error: 'Không tìm thấy phiếu cân.' });
    if (Number(r.deleted_ms) && p !== '/api/weigh/delete') return send(res, 400, { error: 'Phiếu cân này đã bị Admin xóa.' });
    if (Number(r.deleted_ms)) return send(res, 400, { error: 'Phiếu cân này đã bị xóa trước đó.' });
    const ordered = (await dbQuery("SELECT id FROM weigh_lines WHERE request_id=$1 AND status='ordered' LIMIT 1", [r.id])).rows[0];
    if (ordered) return send(res, 400, { error: 'Phiếu đã có dòng xác nhận lấy và trừ kho — gỡ/hoàn kho trước rồi mới xóa được.' });
    await dbQuery('UPDATE weigh_requests SET deleted_by=$2, deleted_by_id=$3, deleted_at_text=$4, deleted_ms=$5, delete_reason=$6 WHERE id=$1 AND deleted_ms=0',
      [r.id, user.name, user.id, nowText(), Date.now(), reason]);
    const delLines = (await dbQuery('SELECT product_name, requested_qty, sale_note, qty FROM weigh_lines WHERE request_id=$1 ORDER BY line_no, id', [r.id])).rows;
    const delSummary = delLines.map(x => `${x.product_name} (${weighActualDiffText(x)})`).join(', ');
    await weighEvent(r.code, 0, 'Admin xóa phiếu cân', user, `${reason} · ${delSummary}`);
    audit(req, user, 'Cân hàng — Admin xóa phiếu', `${r.code} · ${reason} · ${delSummary}`);
    await weighNotify([r.sale_name, ...weighStaffNames('kho')], `Cân hàng: phiếu ${r.code} đã bị Admin (${user.name}) xóa — ${delSummary}. Lý do: ${reason}.`);
    return send(res, 200, { ok: true });
  }

async function khoApiWeighConfigPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, dbEnsureWeighSchema, dbQuery, needAdmin, readBody, send, setSettingJson, weighCfg, weighHoldText, weighTouch } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const cur = weighCfg();
    const pick = (v, d, lo, hi, label) => {
      if (v == null || v === '') return d;
      const n = Number(String(v).replace(',', '.'));
      if (!Number.isFinite(n) || n < lo || n > hi) throw new Error(`${label} phải từ ${lo} đến ${hi}.`);
      return n;
    };
    try {
      const cfg = {
        holdMinutes: 0, /* 22/12: không giữ tạm tự nhả */
        remindSec: pick(b.remindSec, cur.remindSec, 3, 600, 'Nhịp nhắc loa (giây)'),
        speakerAlertMin: pick(b.speakerAlertMin, cur.speakerAlertMin, 0.01, 240, 'Ngưỡng cảnh báo loa mất kết nối (phút)')
      };
      await setSettingJson('weigh_cfg', cfg); weighTouch();
      /* v3.57: đổi cài đặt không hủy oan hàng đang giữ. Sang 0 thì
         quét hết hạn tự bỏ qua; sang số dương thì dòng đang giữ
         được ít nhất một cửa sổ mới tính từ lúc đổi (dòng cân lúc
         không giới hạn có hold_until=0 cũng vậy), hạn xa hơn giữ nguyên. */
      if (dbConfigured() && cfg.holdMinutes > 0) {
        await dbEnsureWeighSchema();
        const freshUntil = Date.now() + cfg.holdMinutes * 60000;
        await dbQuery(
          `UPDATE weigh_lines SET hold_until_ms = GREATEST(hold_until_ms, $1), remind_sent = false
            WHERE status = 'weighed' AND hold_until_ms < $1`, [freshUntil]);
      }
      audit(req, user, 'Cân hàng — cài đặt', `Giữ giỏ ${weighHoldText(cfg)} · nhắc loa ${cfg.remindSec} giây · cảnh báo loa ${cfg.speakerAlertMin} phút`);
      return send(res, 200, { ok: true, cfg });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }

async function khoApiWeighStatsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbConfigured, needAdmin, send, weighCfg, weighStats, weighSweep } = deps;

    if (!needAdmin(req, res)) return;
    if (!dbConfigured()) return send(res, 200, { ok: true, dbReady: false });
    await weighSweep();
    return send(res, 200, { ok: true, dbReady: true, cfg: weighCfg(), ...(await weighStats()) });
  }

async function khoApiKhoProposalsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canKhoApproveU, dbConfigured, dbEnsureKhoProposalsSchema, dbQuery, khoProposalPub, needFeature, send } = deps;

    if (!canKhoApproveU(user) && !needFeature(req, res, 'kho-proposals')) return;
    if (!dbConfigured()) return send(res, 200, { ok: true, dbReady: false, proposals: [], pending: 0 });
    await dbEnsureKhoProposalsSchema();
    const limit=Math.min(100,Math.max(1,Number(url.searchParams.get('limit'))||100));
    const month=/^\d{4}-\d{2}$/.test(url.searchParams.get('month')||'')?url.searchParams.get('month'):'';
    const status=['pending','approved','rejected'].includes(url.searchParams.get('status'))?url.searchParams.get('status'):'';
    const cacheKey=limit+'|'+month+'|'+status, hit=khoProposalsCache.get(cacheKey);
    if(hit&&Date.now()-hit.at<60000)return send(res,200,hit.body,{etag:true});
    const where=[],args=[];
    if(month){args.push(month+'-%');where.push('expected_date LIKE $'+args.length);}
    if(status){args.push(status);where.push('status=$'+args.length);}
    args.push(limit);
    const rows=(await dbQuery('SELECT id,product_code,sample_code,product_name,sku,qty,unit,expected_date,supplier,note,status,created_by,created_by_id,created_at_text,decided_by,decided_at_text,decision_note FROM kho_proposals'+(where.length?' WHERE '+where.join(' AND '):'')+' ORDER BY id DESC LIMIT $'+args.length,args)).rows;
    const pending=Number(((await dbQuery("SELECT COUNT(*) AS c FROM kho_proposals WHERE status='pending'")).rows[0]||{}).c||0);
    const body={ok:true,dbReady:true,proposals:rows.map(khoProposalPub),pending,limit,month:month||null};
    khoProposalsCache.set(cacheKey,{at:Date.now(),body});
    return send(res,200,body,{etag:true});
  }

async function khoApiKhoProposalsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, dbEnsureKhoProposalsSchema, dbQuery, isAdmin, khoProposalPub, khoSummaryCacheClear, needAct, nowText, readBody, send } = deps;

    if (!needAct(req, res, 'kho-proposals')) return;
    /* Đặc tả Mục 8: đề xuất do nhân viên Kho tạo — Admin chỉ XEM +
       DUYỆT (đúng luật nhất quán: Admin không tạo phiếu Kho, monitor-only
       với báo cáo/lịch Sale). */
    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin chỉ duyệt đề xuất, không tạo đề xuất.' });
    if (!dbConfigured()) return send(res, 503, { error: 'Chưa cấu hình PostgreSQL — chưa lưu được đề xuất nhập hàng.' });
    const b = await readBody(req);
    const productName = String(b.productName || '').trim();
    const qty = Number(b.qty);
    const expectedDate = String(b.expectedDate || '').trim();
    if (!productName) return send(res, 400, { error: 'Chưa chọn sản phẩm cho đề xuất.' });
    if (!(qty > 0)) return send(res, 400, { error: 'Số lượng đề xuất phải lớn hơn 0.' });
    const dm = expectedDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const dObj = dm ? new Date(Date.UTC(+dm[1], +dm[2] - 1, +dm[3])) : null;
    if (!dObj || dObj.getUTCFullYear() !== +dm[1] || dObj.getUTCMonth() !== +dm[2] - 1 || dObj.getUTCDate() !== +dm[3])
      return send(res, 400, { error: 'Ngày về dự kiến không hợp lệ.' });
    await dbEnsureKhoProposalsSchema();
    const ins = await dbQuery(`INSERT INTO kho_proposals (product_code, sample_code, product_name, sku, qty, unit, expected_date, supplier, note, status, created_by, created_by_id, created_at_text)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', $10, $11, $12) RETURNING *`,
      [String(b.productCode || ''), String(b.sampleCode || ''), productName, String(b.sku || ''), qty,
       String(b.unit || '').trim(), expectedDate, String(b.supplier || '').trim(), String(b.note || '').trim(),
       user.name, user.id, nowText()]);
    khoSummaryCacheClear(); khoProposalsCache.clear();
    const prop = khoProposalPub(ins.rows[0]);
    audit(req, user, 'Đề xuất nhập hàng — tạo mới', `${prop.productName} · SL ${prop.qty} ${prop.unit} · về dự kiến ${prop.expectedDate.split('-').reverse().join('/')}`);
    return send(res, 200, { ok: true, proposal: prop });
  }

async function khoApiKhoProposalsDecidePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, canKhoApproveU, dbConfigured, dbEnsureKhoProposalsSchema, dbQuery, insertNotifications, khoProposalPub, khoSummaryCacheClear, loadMessages, needUser, nowText, nowVi, readBody, send } = deps;

    /* 22/12: duyệt đề xuất nhập chỉ Giám đốc/Kế toán/Admin; duyệt
       KHÔNG sinh phiếu nhập, chỉ lưu trữ trạng thái + người duyệt.
       Từ chối bắt buộc lý do. */
    if (!needUser(req, res)) return;
    if (!canKhoApproveU(user)) return send(res, 403, { error: 'Chỉ Giám đốc/Kế toán/Admin mới duyệt đề xuất nhập được.' });
    if (!dbConfigured()) return send(res, 503, { error: 'Chưa cấu hình PostgreSQL — chưa xử lý được đề xuất nhập hàng.' });
    const b = await readBody(req);
    const id = Number(b.id);
    const decision = String(b.decision || (b.approve === true ? 'approved' : b.approve === false ? 'rejected' : ''));
    const note = String(b.note || b.reason || '').trim();
    if (!id) return send(res, 400, { error: 'Thiếu mã đề xuất.' });
    if (decision !== 'approved' && decision !== 'rejected') return send(res, 400, { error: 'Quyết định không hợp lệ (chỉ duyệt hoặc từ chối).' });
    if (decision === 'rejected' && !note) return send(res, 400, { error: 'Từ chối đề xuất bắt buộc nhập lý do.' });
    await dbEnsureKhoProposalsSchema();
    const cur = (await dbQuery('SELECT * FROM kho_proposals WHERE id = $1', [id])).rows[0];
    if (!cur) return send(res, 404, { error: 'Không tìm thấy đề xuất này.' });
    if (String(cur.status) !== 'pending') return send(res, 409, { error: 'Đề xuất này đã được xử lý rồi.' });
    const upd = await dbQuery("UPDATE kho_proposals SET status = $1, decided_by = $2, decided_at_text = $3, decision_note = $4 WHERE id = $5 AND status = 'pending' RETURNING *",
      [decision, user.name, nowText(), note, id]);
    if (!upd.rows.length) return send(res, 409, { error: 'Đề xuất này đã được xử lý rồi.' });
    khoSummaryCacheClear(); khoProposalsCache.clear(); khoProposalsCache.clear();
    const prop = khoProposalPub(upd.rows[0]);
    audit(req, user, decision === 'approved' ? 'Đề xuất nhập hàng — DUYỆT' : 'Đề xuất nhập hàng — TỪ CHỐI',
      `${prop.productName} · SL ${prop.qty} ${prop.unit} · về dự kiến ${prop.expectedDate.split('-').reverse().join('/')} · người đề xuất ${prop.createdBy}${decision === 'rejected' ? ' · lý do: ' + note : ''}`);
    /* Thông báo trong app cho người đề xuất qua cơ chế THONG_BAO /
       bảng notifications hiện có (insertNotifications là điểm rẽ
       nguồn duy nhất); gửi lỗi KHÔNG lật ngược quyết định đã ghi. */
    try {
      const content = decision === 'approved'
        ? `Đề xuất nhập hàng của bạn đã được DUYỆT: ${prop.productName} · SL ${prop.qty} ${prop.unit} · về dự kiến ${prop.expectedDate.split('-').reverse().join('/')}. Người duyệt: ${user.name}.`
        : `Đề xuất nhập hàng của bạn bị TỪ CHỐI: ${prop.productName} · SL ${prop.qty} ${prop.unit} · về dự kiến ${prop.expectedDate.split('-').reverse().join('/')}. Lý do: ${note}. Người xử lý: ${user.name}.`;
      await insertNotifications([[nowVi(), user.name, prop.createdBy, content, '']]);
      await loadMessages();
    } catch (e) { console.error('Gửi thông báo duyệt/từ chối đề xuất không thành:', e.message); }
    return send(res, 200, { ok: true, proposal: prop, archived: true, slipCreated: false });
  }

function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => khoSummaryHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => khoEmergencyApiWeighGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[2], handle: ctx => khoEmergencyApiWeighPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[3], handle: ctx => khoApiKhoProcControlGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[4], handle: ctx => khoApiKhoProcControlConfigPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[5], handle: ctx => khoApiKhoProcControlApproveFlagPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[6], handle: ctx => khoApiKhoProcReturnPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[7], handle: ctx => khoApiKhoProcAdjustPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[8], handle: ctx => khoApiKhoCatalogGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[9], handle: ctx => khoApiKhoCatalogPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[10], handle: ctx => khoApiKhoUnitsConfigGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[11], handle: ctx => khoApiKhoUnitsConfigPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[12], handle: ctx => khoApiKhoUnitsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[13], handle: ctx => khoApiDriveStatusGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[14], handle: ctx => khoApiDriveTestPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[15], handle: ctx => khoApiDrivePhotoPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[16], handle: ctx => khoApiPhotoFileGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[17], handle: ctx => khoApiKhoPhotoPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[18], handle: ctx => khoApiKhoSlipPhotoPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[19], handle: ctx => khoApiKhoWarehousesGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[20], handle: ctx => khoApiKhoWarehousesPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[21], handle: ctx => khoApiKhoUnitThresholdsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[22], handle: ctx => khoApiKhoUnitThresholdsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[23], handle: ctx => khoApiKhoInventoryGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[24], handle: ctx => khoApiKhoPosCompareGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[25], handle: ctx => khoApiKhoPosCatalogGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[26], handle: ctx => khoApiKhoProductsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[27], handle: ctx => khoApiKhoStockCardGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[28], handle: ctx => khoApiKhoReconGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[29], handle: ctx => khoApiKhoDeductReviewDismissPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[30], handle: ctx => khoApiKhoUndeductedGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[31], handle: ctx => khoApiKhoDiscardMonthGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[32], handle: ctx => khoApiKhoDashboardGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[33], handle: ctx => khoApiKhoSlipsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[34], handle: ctx => khoApiKhoSlipsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[35], handle: ctx => khoApiKhoSlipsKiemApprovePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[36], handle: ctx => khoApiKhoSlipsVoidPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[37], handle: ctx => khoApiKhoSlipsPosConfirmPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[38], handle: ctx => khoApiPosSyncStatusGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[39], handle: ctx => khoApiPosSyncRunPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[40], handle: ctx => khoApiPosSyncConfigPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[41], handle: ctx => khoApiKhoPosSyncGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[42], handle: ctx => khoApiKhoPosSyncKeyPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[43], handle: ctx => khoApiKhoEventPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[44], handle: ctx => khoApiKhoArrivalsConfirmPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[45], handle: ctx => khoApiWeighGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[46], handle: ctx => khoApiWeighPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[47], handle: ctx => khoApiWeighHeartbeatPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[48], handle: ctx => khoApiWeighAckPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[49], handle: ctx => khoApiWeighPhotoPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[50], handle: ctx => khoApiWeighPhotoFileGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[51], handle: ctx => khoApiWeighReadScaleTestPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[52], handle: ctx => khoApiWeighReadScalePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[53], handle: ctx => khoApiWeighScanCountGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[54], handle: ctx => khoApiWeighScanLogGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[55], handle: ctx => khoApiWeighLineWeighPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[56], handle: ctx => khoApiWeighLinePhotoPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[57], handle: ctx => khoApiWeighLineBackupPhotoPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[58], handle: ctx => khoApiWeighLineBackupCodeDeletePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[59], handle: ctx => khoApiWeighLineOutPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[60], handle: ctx => khoApiWeighLineRestockPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[61], handle: ctx => khoApiWeighPosPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[62], handle: ctx => khoApiWeighLineConfirmPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[63], handle: ctx => khoApiWeighLineCancelPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[64], handle: ctx => khoApiWeighLineReweighPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[65], handle: ctx => khoApiWeighLineOrderedPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[66], handle: ctx => khoApiWeighLineReturnPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[67], handle: ctx => khoApiWeighCancelPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[68], handle: ctx => khoApiWeighDeletePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[69], handle: ctx => khoApiWeighConfigPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[70], handle: ctx => khoApiWeighStatsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[71], handle: ctx => khoApiKhoProposalsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[72], handle: ctx => khoApiKhoProposalsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[73], handle: ctx => khoApiKhoProposalsDecidePostHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, khoSummaryHandler, khoEmergencyApiWeighGetHandler, khoEmergencyApiWeighPostHandler, khoApiKhoProcControlGetHandler, khoApiKhoProcControlConfigPostHandler, khoApiKhoProcControlApproveFlagPostHandler, khoApiKhoProcReturnPostHandler, khoApiKhoProcAdjustPostHandler, khoApiKhoCatalogGetHandler, khoApiKhoCatalogPostHandler, khoApiKhoUnitsConfigGetHandler, khoApiKhoUnitsConfigPostHandler, khoApiKhoUnitsPostHandler, khoApiDriveStatusGetHandler, khoApiDriveTestPostHandler, khoApiDrivePhotoPostHandler, khoApiPhotoFileGetHandler, khoApiKhoPhotoPostHandler, khoApiKhoSlipPhotoPostHandler, khoApiKhoWarehousesGetHandler, khoApiKhoWarehousesPostHandler, khoApiKhoUnitThresholdsGetHandler, khoApiKhoUnitThresholdsPostHandler, khoApiKhoInventoryGetHandler, khoApiKhoPosCompareGetHandler, khoApiKhoPosCatalogGetHandler, khoApiKhoProductsGetHandler, khoApiKhoStockCardGetHandler, khoApiKhoReconGetHandler, khoApiKhoDeductReviewDismissPostHandler, khoApiKhoUndeductedGetHandler, khoApiKhoDiscardMonthGetHandler, khoApiKhoDashboardGetHandler, khoApiKhoSlipsGetHandler, khoApiKhoSlipsPostHandler, khoApiKhoSlipsKiemApprovePostHandler, khoApiKhoSlipsVoidPostHandler, khoApiKhoSlipsPosConfirmPostHandler, khoApiPosSyncStatusGetHandler, khoApiPosSyncRunPostHandler, khoApiPosSyncConfigPostHandler, khoApiKhoPosSyncGetHandler, khoApiKhoPosSyncKeyPostHandler, khoApiKhoEventPostHandler, khoApiKhoArrivalsConfirmPostHandler, khoApiWeighGetHandler, khoApiWeighPostHandler, khoApiWeighHeartbeatPostHandler, khoApiWeighAckPostHandler, khoApiWeighPhotoPostHandler, khoApiWeighPhotoFileGetHandler, khoApiWeighReadScaleTestPostHandler, khoApiWeighReadScalePostHandler, khoApiWeighScanCountGetHandler, khoApiWeighScanLogGetHandler, khoApiWeighLineWeighPostHandler, khoApiWeighLinePhotoPostHandler, khoApiWeighLineBackupPhotoPostHandler, khoApiWeighLineBackupCodeDeletePostHandler, khoApiWeighLineOutPostHandler, khoApiWeighLineRestockPostHandler, khoApiWeighPosPostHandler, khoApiWeighLineConfirmPostHandler, khoApiWeighLineCancelPostHandler, khoApiWeighLineReweighPostHandler, khoApiWeighLineOrderedPostHandler, khoApiWeighLineReturnPostHandler, khoApiWeighCancelPostHandler, khoApiWeighDeletePostHandler, khoApiWeighConfigPostHandler, khoApiWeighStatsGetHandler, khoApiKhoProposalsGetHandler, khoApiKhoProposalsPostHandler, khoApiKhoProposalsDecidePostHandler };

'use strict';
/* Handler Sale trích từ legacy api() phase post-auth: chữ ký phiên bản +
   payload Sale. Handler ghi/Neon Sale còn legacy; Sale không kết nối POS. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/sale/overview', '/api/sale/schedule', '/api/att/mine']);
const ROUTES = Object.freeze([
Object.freeze({ id: 'sale.version', method: 'GET', path: '/api/sale/version', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.payload', method: 'GET', path: '/api/sale', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleScheduleCleanupGetHandler', method: 'GET', path: '/api/sale/schedule-cleanup', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleScheduleCleanupDeletePostHandler', method: 'POST', path: '/api/sale/schedule-cleanup/delete', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleKpiPlanGetHandler', method: 'GET', path: '/api/sale/kpi-plan', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleKpiPlanPostHandler', method: 'POST', path: '/api/sale/kpi-plan', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleScoresGetHandler', method: 'GET', path: '/api/sale/scores', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleOverviewGetHandler', method: 'GET', path: '/api/sale/overview', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleWorkhoursGetHandler', method: 'GET', path: '/api/sale/workhours', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleOldcustGetHandler', method: 'GET', path: '/api/sale/oldcust', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleOldcustPostHandler', method: 'POST', path: '/api/sale/oldcust', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleCapabilityGetHandler', method: 'GET', path: '/api/sale/capability', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleCapabilityReviewPostHandler', method: 'POST', path: '/api/sale/capability/review', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleScheduleLockPostHandler', method: 'POST', path: '/api/sale/schedule-lock', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleScheduleWindowPostHandler', method: 'POST', path: '/api/sale/schedule-window', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleReportPostHandler', method: 'POST', path: '/api/sale/report', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleReportEditPostHandler', method: 'POST', path: '/api/sale/report-edit', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleReportDeletePostHandler', method: 'POST', path: '/api/sale/report-delete', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleErrorPostHandler', method: 'POST', path: '/api/sale/error', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleErrorEditPostHandler', method: 'POST', path: '/api/sale/error-edit', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleSchedulePostHandler', method: 'POST', path: '/api/sale/schedule', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleOtPostHandler', method: 'POST', path: '/api/sale/ot', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleOtApprovePostHandler', method: 'POST', path: '/api/sale/ot/approve', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleProgramPostHandler', method: 'POST', path: '/api/sale/program', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleAttitudePostHandler', method: 'POST', path: '/api/sale/attitude', phase: 'post-auth' }),
  Object.freeze({ id: 'sale.saleApiSaleCatalogPostHandler', method: 'POST', path: '/api/sale/catalog', phase: 'post-auth' })
]);
function saleGate(deps, ctx) {
  const u=ctx.user;
  if(u&&((deps.isAdmin&&deps.isAdmin(u))||(deps.isDirector&&deps.isDirector(u))||u.dept==='hcns'))return true;
  return deps.FEATURES.some(f => f.key.startsWith('sale-') && deps.canDo(ctx.user, f.key));
}
function penaltyManager(deps,u){
  return !!(u&&((deps.isAdmin&&deps.isAdmin(u))||(deps.isDirector&&deps.isDirector(u))||u.dept==='hcns'||(deps.isSaleSupervisorU&&deps.isSaleSupervisorU(u))));
}
async function saleVersionHandler(deps, ctx) {
  if (!saleGate(deps, ctx)) return deps.send(ctx.res, 403, { error: 'Chưa được cấp quyền Sale.' });
  await deps.saleReadPrep();
  const data = deps.buildSalePayload();
  return deps.send(ctx.res, 200, { sig: data.sig });
}
async function salePayloadHandler(deps, ctx) {
  if (!saleGate(deps, ctx)) return deps.send(ctx.res, 403, { error: 'Chưa được cấp quyền Sale.' });
  await deps.saleReadPrep();
  return deps.send(ctx.res, 200, deps.buildSalePayload(String(ctx.url.searchParams.get('part') || ''),String(ctx.url.searchParams.get('month') || '')));
}
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function saleApiSaleScheduleCleanupGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attIsManager, attModeActive, attModes, attScheduleMaxDate, saleScheduleList, send, todayKey } = deps;

    if (!attIsManager(user)) return send(res, 403, { error: 'Chỉ Giám sát / Admin mới dùng công cụ dọn dữ liệu lịch được.' });
    const qName = String(url.searchParams.get('name') || '').trim();
    const qFrom = String(url.searchParams.get('from') || '');
    const qTo = String(url.searchParams.get('to') || '');
    const qBy = String(url.searchParams.get('by') || '').trim().toLowerCase();
    const inRange = d => (!qFrom || d >= qFrom) && (!qTo || d <= qTo);
    const shifts = [];
    for (const row of saleScheduleList()) {
      if (row.deletedAt) continue;
      const m = String(row.shift || '').trim().match(/^(\d{4}-\d{2}-\d{2}):\s*(.+)$/);
      const date = m ? m[1] : '';
      if (qName && row.name !== qName) continue;
      if (date && !inRange(date)) continue;
      if (qBy && !String(row.by || '').toLowerCase().includes(qBy)) continue;
      shifts.push({ id: String(row.id || ''), name: row.name || '', date, code: m ? m[2] : String(row.shift || ''), note: row.note || '', by: row.by || '', at: row.at || '' });
    }
    const modes = attModes()
      .filter(r => attModeActive(r) || r.status === 'pending')
      .filter(r => (!qName || r.name === qName) && inRange(String(r.date)) && (!qBy || String(r.by || '').toLowerCase().includes(qBy)))
      .map(r => ({ id: r.id, name: r.name, date: r.date, mode: r.mode, status: r.status, source: r.source || '', by: r.by || '', at: r.at || '', requiresAdmin: !!r.requiresAdmin }));
    shifts.sort((a, b) => (a.date + a.name).localeCompare(b.date + b.name));
    modes.sort((a, b) => (a.date + a.name).localeCompare(b.date + b.name));
    return send(res, 200, { shifts, modes, maxDate: attScheduleMaxDate(), today: todayKey() });
  }

async function saleApiSaleScheduleCleanupDeletePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attIsManager, attModes, attSaveList, audit, nowFull, readBody, saleScheduleList, saveSaleScheduleList, send } = deps;

    if (!attIsManager(user)) return send(res, 403, { error: 'Chỉ Giám sát / Admin mới xóa dữ liệu lịch được.' });
    const b = await readBody(req);
    const shiftIds = new Set((Array.isArray(b.shiftIds) ? b.shiftIds : []).map(String));
    const modeIds = new Set((Array.isArray(b.modeIds) ? b.modeIds : []).map(String));
    if (!shiftIds.size && !modeIds.size) return send(res, 400, { error: 'Chưa chọn dòng nào để xóa.' });
    let delShifts = 0, delModes = 0;
    if (shiftIds.size) {
      const list = saleScheduleList();
      for (const row of list) if (shiftIds.has(String(row.id || '')) && !row.deletedAt) { row.deletedAt = nowFull(); row.deletedBy = user.name; delShifts++; }
      if (delShifts) await saveSaleScheduleList(list);
    }
    if (modeIds.size) {
      const list = attModes();
      for (const r of list) if (modeIds.has(String(r.id)) && r.status !== 'deleted') { r.status = 'deleted'; r.deletedAt = nowFull(); r.deletedBy = user.name; delModes++; }
      if (delModes) await attSaveList('att_modes', list);
    }
    audit(req, user, 'Sale — Dọn dữ liệu lịch (xóa mềm)', `Xóa ${delShifts} đăng ký ca + ${delModes} đăng ký hình thức${b.reason ? ' · lí do: ' + String(b.reason).slice(0, 200) : ''}`);
    return send(res, 200, { ok: true, delShifts, delModes });
  }

async function saleApiSaleKpiPlanGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attIsManager, buildPlanRows, defaultKpiParams, ensureSaleStore, kpiParamsFor, maybeRefreshSaleStore, needFeature, saleFileUrl, salePlansAll, saleScores, saleStorageError, saleStore, send, todayKey } = deps;

    if (!needFeature(req, res, 'sale-kpi')) return;
    await ensureSaleStore();
    await maybeRefreshSaleStore(); // .42: như GET /api/sale
    const mk = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : todayKey().slice(0, 7);
    const plans = salePlansAll();
    const plan = plans[mk] || null;
    const params = plan ? kpiParamsFor(plan, mk) : defaultKpiParams(mk);
    if (plan) plan.params = params;
    /* .58: tháng CHƯA lập kế hoạch → Mốc chuẩn KH cũ điền sẵn = mốc của
       THÁNG TRƯỚC (nếu tháng trước đã nhập); không có thì để trống (null)
       chờ June tự nhập — app không tự đặt số thay June (chốt 02/12). */
    if (!plan && params.oldCloseStd == null) {
      const [py, pm] = mk.split('-').map(Number);
      const prevMk = pm === 1 ? `${py - 1}-12` : `${py}-${String(pm - 1).padStart(2, '0')}`;
      const prev = plans[prevMk];
      if (prev && prev.params && Number(prev.params.oldCloseStd) > 0) params.oldCloseStd = Number(prev.params.oldCloseStd);
    }
    return send(res, 200, {
      month: mk, plan, storage: saleStore.mode || 'cai', saleFileUrl: saleFileUrl(), saleStorageError: attIsManager(user) ? saleStorageError() : null,
      suggested: { params, rows: buildPlanRows(mk, params) },
      scores: saleScores(mk)
    });
  }

async function saleApiSaleKpiPlanPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, buildPlanRows, defaultKpiParams, effectiveOldShareStd, ensureSaleStore, isAdmin, isSaleSupervisorU, kpiParamsFor, normalizeKpiParams, nowText, readBody, salePlansAll, saveSalePlansAll, send, tierPctFor } = deps;

    if (!isAdmin(user) && !isSaleSupervisorU(user)) return send(res, 403, { error: 'Chỉ Admin / Giám sát mới lập và chốt kế hoạch KPI được.' });
    await ensureSaleStore();
    const b = await readBody(req);
    const mk = String(b.month || '');
    if (!/^\d{4}-\d{2}$/.test(mk)) return send(res, 400, { error: 'Tháng không hợp lệ (cần dạng YYYY-MM).' });
    const plans = salePlansAll();
    const cur = plans[mk] || null;
    const action = String(b.action || 'save');
    if (action === 'unlock') {
      if (!cur || !cur.locked) return send(res, 400, { error: 'Kế hoạch tháng này chưa chốt — không cần mở khoá.' });
      cur.locked = false; cur.lockedBy = ''; cur.lockedAt = '';
      plans[mk] = cur;
      await saveSalePlansAll(plans);
      audit(req, user, 'Sale — Mở khoá kế hoạch KPI', `Tháng ${mk.slice(5)}/${mk.slice(0, 4)}`);
      return send(res, 200, { ok: true, plan: cur });
    }
    if (cur && cur.locked) return send(res, 400, { error: `Kế hoạch KPI tháng ${mk.slice(5)}/${mk.slice(0, 4)} đã chốt — mở khoá trước khi sửa.` });
    const params = normalizeKpiParams((b.params && typeof b.params === 'object') ? b.params : (cur ? kpiParamsFor(cur, mk) : defaultKpiParams(mk)), mk);
    /* .58: chuẩn hoá Mốc chuẩn KH cũ — chỉ nhận số % hợp lệ (0 < x ≤ 100);
       trống / 0 / không hợp lệ → null (chưa nhập), điểm chốt KH cũ ở Tổng
       quan Sale sẽ hiện "—" thay vì tính theo mốc bịa. */
    { const oc = Number(params.oldCloseStd); params.oldCloseStd = (oc > 0 && oc <= 100) ? oc : null; params.oldShareStd = effectiveOldShareStd(params); }
    const wsum = ['dt', 'ln', 'close', 'gttb', 'old', 'attitude'].reduce((a, k) => a + (Number(params.weights && params.weights[k]) || 0), 0);
    if (wsum !== 100) return send(res, 400, { error: `Tổng tỷ trọng điểm đang là ${wsum} — phải đúng 100 mới lưu / chốt được.` });
    if (!(params.capPct > 0 && params.capPct <= 1000)) return send(res, 400, { error: 'Trần đạt mỗi chỉ tiêu phải lớn hơn 0%.' });
    if (!(params.workingDays > 0 && params.workingDays <= 366)) return send(res, 400, { error: 'Số ngày làm việc trong tháng không hợp lệ.' });
    if (params.fromDate > params.toDate) return send(res, 400, { error: 'Ngày bắt đầu kỳ KPI phải trước hoặc bằng ngày kết thúc.' });
    if (params.revenueTiers.some((t, i, a) => !(t.milestone > 0) || (i && t.milestone <= a[i - 1].milestone))) return send(res, 400, { error: 'Ba mốc doanh thu KPI phải tăng dần và lớn hơn 0.' });
    if (params.grades.some((g, i, a) => i && g.min < a[i - 1].min)) return send(res, 400, { error: 'Ngưỡng xếp loại KPI phải tăng dần.' });
    let rows = Array.isArray(b.rows) ? b.rows : null;
    if (!rows) rows = buildPlanRows(mk, params);
    rows = rows.filter(r => r && r.name).map(r => {
      const baseRev = Number(r.baseRev) || 0;
      const row = {
        name: String(r.name), baseRev,
        kpiDT: Number(r.kpiDT) || 0, kpiLN: Number(r.kpiLN) || 0, kpiOrders: Number(r.kpiOrders) || 0, manual: !!r.manual
      };
      /* .34: 'manual' = Admin đã SỬA TAY DT THÁNG TRƯỚC bằng icon bút ở cột
         DT tháng trước (KPI DT không còn sửa tay trực tiếp như .33). Với
         dòng sửa tay, server TỰ TÍNH LẠI KPI DT / LN / đơn từ baseRev +
         thông số ngay tại đây — bảo đảm bộ số đã tính lại được dùng cho
         Lưu/Chốt kể cả khi client gửi kèm KPI cũ. baseRev = 0 → coi là
         người mới: KPI DT = cơ số người mới. Dòng không sửa tay giữ
         nguyên bộ số client gửi (vốn do buildPlanRows dựng). */
      if (row.manual || (b.params && typeof b.params === 'object')) {
        row.kpiDT = !(baseRev > 0) ? (Number(params.newBase) || 0) : Math.round(baseRev * (1 + tierPctFor(baseRev, params.tiers) / 100));
        row.kpiLN = Math.round(row.kpiDT * (Number(params.lnPct) || 0) / 100);
        row.kpiOrders = Number(params.gttbStd) > 0 ? Math.round(row.kpiDT / Number(params.gttbStd)) : 0;
      }
      return row;
    });
    const plan = { month: mk, params, rows, locked: action === 'lock', lockedBy: action === 'lock' ? user.name : '', lockedAt: action === 'lock' ? nowText() : '' };
    plans[mk] = plan;
    await saveSalePlansAll(plans);
    audit(req, user, action === 'lock' ? 'Sale — Chốt kế hoạch KPI' : 'Sale — Lưu kế hoạch KPI', `Tháng ${mk.slice(5)}/${mk.slice(0, 4)} · ${rows.length} người · Tổng KPI ${rows.reduce((a, r) => a + r.kpiDT, 0).toLocaleString('vi-VN')}đ`);
    return send(res, 200, { ok: true, plan });
  }

async function saleApiSaleScoresGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { ensureSaleStore, maybeRefreshSaleStore, needFeature, saleScores, send, todayKey } = deps;

    if (!needFeature(req, res, 'sale-kpi')) return;
    await ensureSaleStore();
    await maybeRefreshSaleStore(); // .42: như GET /api/sale
    const mk = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : todayKey().slice(0, 7);
    return send(res, 200, saleScores(mk));
  }

async function saleApiSaleOverviewGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, ensureSaleStore, isAdmin, isSaleSupervisorU, maybeRefreshSaleStore, needFeature, oldCustMonthTotals, saleOverview, send, todayKey } = deps;

    if (!needFeature(req, res, 'sale-overview')) return;
    await ensureSaleStore();
    await maybeRefreshSaleStore();
    const mk = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : todayKey().slice(0, 7);
    const out = saleOverview(mk);
    /* .60: khối chỉ số KH cũ cấp team (Admin nhập) CHỈ đính vào payload
       khi tài khoản có quyền 'sale-oldcust' (mặc định Admin; Giám sát khi
       được cấp) — tài khoản không có quyền không nhận được bất kỳ số nào
       của khối này. Tỉ lệ tính từ TỔNG tử/mẫu của tháng. */
    { const tot = oldCustMonthTotals(mk);
      out.oldCustAdmin = { ...tot, canAct: isAdmin(user) || isSaleSupervisorU(user) || canAct(user, 'sale-oldcust') }; }
    return send(res, 200, out);
  }

async function saleApiSaleWorkhoursGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { isAdmin, isSaleSupervisorU, needFeature, r1, saleAttendanceStaffList, saleDeptStaffList, saleWorkTotals, send, todayKey } = deps;

    if (!needFeature(req, res, 'sale-schedule')) return;
    const mk = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : todayKey().slice(0, 7);
    const totals = saleWorkTotals(mk);
    const mgr = isAdmin(user) || isSaleSupervisorU(user);
    /* .97: bảng Tổng giờ làm phía quản lí chỉ bộ phận Sale; nhân viên
       thường vẫn nhận dòng của chính mình kể cả khi được cấp quyền
       lịch ngoài bộ phận Sale. */
    let rows = (mgr ? saleDeptStaffList() : saleAttendanceStaffList()).map(s => ({ name: s.name, hours: r1(((totals.get(s.name) || {}).actualMin || 0) / 60) }));
    if (!mgr) rows = rows.filter(r => r.name === user.name);
    /* Giám sát ngoài bộ phận Sale xem bảng đội Sale vẫn cần dòng của
       chính mình cho thẻ Tổng giờ cá nhân — chỉ thêm ở lượt xem của
       chính cô ấy, phía Admin bảng vẫn thuần bộ phận Sale. */
    else if (!isAdmin(user) && !rows.some(r => r.name === user.name)) rows.push({ name: user.name, hours: r1(((totals.get(user.name) || {}).actualMin || 0) / 60), self: true });
    const total = r1(rows.reduce((a, r) => a + (Number(r.hours) || 0), 0));
    return send(res, 200, { month: mk, rows, total });
  }

async function saleApiSaleOldcustGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, canDo, ensureSaleStore, isAdmin, isSaleSupervisorU, maybeRefreshSaleStore, oldCustMonthTotals, saleOldCustAll, saleStore, send, todayKey } = deps;

    if (!isAdmin(user) && !isSaleSupervisorU(user) && !canDo(user, 'sale-oldcust')) return send(res, 403, { error: 'Chỉ Admin / Giám sát mới xem và điền chỉ số KH cũ cấp team.' });
    await ensureSaleStore();
    await maybeRefreshSaleStore();
    const mk = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : todayKey().slice(0, 7);
    const entries = saleOldCustAll().filter(x => String(x.date || '').startsWith(mk)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return send(res, 200, { month: mk, entries, totals: oldCustMonthTotals(mk), canAct: isAdmin(user) || isSaleSupervisorU(user) || canAct(user, 'sale-oldcust'), storage: saleStore.mode || 'cai' });
  }

async function saleApiSaleOldcustPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, canAct, ensureSaleStore, isAdmin, isSaleSupervisorU, nowText, oldCustMonthTotals, readBody, saleOldCustAll, saveSaleOldCustAll, send } = deps;

    if (!isAdmin(user) && !isSaleSupervisorU(user) && !canAct(user, 'sale-oldcust')) return send(res, 403, { error: 'Chỉ Admin / Giám sát mới điền chỉ số KH cũ cấp team.' });
    await ensureSaleStore();
    const b = await readBody(req);
    const date = String(b.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { error: 'Ngày chưa đúng định dạng (YYYY-MM-DD).' });
    const numIn = v => { const n = Number(v); return Number.isFinite(n) ? Math.round(n) : NaN; };
    const returned = numIn(b.returned), closed = numIn(b.closed);
    if (!(returned >= 0) || !(closed >= 0)) return send(res, 400, { error: 'Hai chỉ số phải là số nguyên từ 0 trở lên.' });
    if (closed > returned) return send(res, 400, { error: 'KH cũ chốt đơn không thể lớn hơn KH cũ quay lại (chốt đơn là một phần trong số quay lại).' });
    const rec = { date, returned, closed, by: user.name, at: nowText() };
    const out = saleOldCustAll().filter(x => x.date !== date);
    out.push(rec);
    try { await saveSaleOldCustAll(out); }
    catch (e) { return send(res, 500, { error: 'Lưu chỉ số KH cũ thất bại: ' + e.message }); }
    audit(req, user, 'Sale — Chỉ số KH cũ cấp team', `Ngày ${date}: quay lại ${returned} · chốt đơn ${closed}`);
    return send(res, 200, { ok: true, entry: rec, totals: oldCustMonthTotals(date.slice(0, 7)) });
  }

async function saleApiSaleCapabilityGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { ensureSaleStore, maybeRefreshSaleStore, needFeature, r1, saleCapabilityReviews, saleOldCustAll, saleReportAgg, saleScores, saleStaffList, send, todayKey } = deps;

    if (!needFeature(req, res, 'sale-capability')) return;
    await ensureSaleStore();
    await maybeRefreshSaleStore(); // .42: như GET /api/sale
    const mode = url.searchParams.get('mode') === 'week' ? 'week' : 'month';
    const tk = todayKey();
    let rows, rangeLabel, source;
    if (mode === 'week') {
      const [y, m, d] = tk.split('-').map(Number);
      const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
      const mon = new Date(Date.UTC(y, m - 1, d - dow)), sun = new Date(Date.UTC(y, m - 1, d - dow + 6));
      const iso = dt => dt.toISOString().slice(0, 10);
      const agg = saleReportAgg(null, iso(mon), iso(sun));
      const weekReturned = saleOldCustAll().filter(x => { const d = String(x.date || ''); return d >= iso(mon) && d <= iso(sun); }).reduce((a, x) => a + (Number(x.returned) || 0), 0);
      rangeLabel = `Tuần ${iso(mon).slice(8)}/${iso(mon).slice(5, 7)} – ${iso(sun).slice(8)}/${iso(sun).slice(5, 7)}`;
      source = 'reports';
      rows = saleStaffList().map(s => {
        const a = agg[s.name] || { orders: 0, leads: 0, newOrders: 0, revenue: 0, hasNew: false };
        const oldOrders = a.hasNew ? Math.max(0, a.orders - a.newOrders) : null;
        return {
          name: s.name, revenue: a.revenue, orders: a.orders,
          gttb: a.orders > 0 ? Math.round(a.revenue / a.orders) : null,
          closeNew: a.hasNew && a.leads > 0 ? r1(a.newOrders / a.leads * 100) : null,
          closeOld: oldOrders != null && weekReturned > 0 ? r1(oldOrders / weekReturned * 100) : null,
          responseMinutes: null
        };
      });
    } else {
      const mk = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : tk.slice(0, 7);
      const sc = saleScores(mk);
      rangeLabel = `Tháng ${mk.slice(5)}/${mk.slice(0, 4)}`;
      source = 'reports'; // .43: saleScores tính từ báo cáo ngày (file KPI ngoài đã gỡ)
      rows = sc.rows.map(r => ({ name: r.name, revenue: r.actRev, orders: r.actOrders, gttb: r.actOrders > 0 ? r.gttb : null, closeNew: r.closeNew, closeOld: r.closeOld, responseMinutes: null }));
    }
    const reviews = await saleCapabilityReviews(tk.slice(0, 7)).catch(() => []);
    return send(res, 200, { mode, rangeLabel, source, responseStdMinutes: 2, rows, reviews });
  }

async function saleApiSaleCapabilityReviewPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, ensureSaleStore, insertNotifications, isAdmin, isSaleSupervisorU, loadMessages, nowText, nowVi, readBody, requireWritable, saleCapabilityReviews, saveSaleCapabilityReview, send, state, todayKey } = deps;

    if (!isAdmin(user) && !isSaleSupervisorU(user)) return send(res, 403, { error: 'Chỉ Admin / Giám sát mới đánh giá năng lực Sale được.' });
    await ensureSaleStore();
    const b = await readBody(req);
    const target = state.staff.find(x => x.active && x.name === String(b.name || '').trim());
    if (!target) return send(res, 400, { error: 'Chưa chọn Sale hợp lệ để đánh giá.' });
    const score = Number(b.score);
    if (!Number.isFinite(score) || score < 0 || score > 10) return send(res, 400, { error: 'Điểm đánh giá phải từ 0 đến 10.' });
    const month = /^\d{4}-\d{2}$/.test(String(b.month || '')) ? String(b.month) : todayKey().slice(0, 7);
    const rec = { name: target.name, month, score, note: String(b.note || '').trim().slice(0, 1000), by: user.name, at: nowText() };
    await saveSaleCapabilityReview(rec);
    audit(req, user, 'Sale — Đánh giá năng lực', `${target.name} · Tháng ${month.slice(5)}/${month.slice(0, 4)} · ${score}/10${rec.note ? ' · ' + rec.note : ''}`);
    try { requireWritable(); await insertNotifications([[nowVi(), user.name, target.name, `Bạn được đánh giá năng lực tháng ${month.slice(5)}/${month.slice(0, 4)}: ${score}/10${rec.note ? ' — ' + rec.note : ''}. Người đánh giá: ${user.name}.`, '']]); await loadMessages(); } catch (e) { console.error('Thông báo đánh giá năng lực lỗi:', e.message); }
    return send(res, 200, { ok: true, review: rec, reviews: await saleCapabilityReviews(month) });
  }

async function saleApiSaleScheduleLockPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { addDaysKey, attCfg, attSaveCfg, audit, isAdmin, readBody, scheduleWindowState, send } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới mở/khóa lịch thủ công được.' });
    const b = await readBody(req);
    const from = String(b.from || b.date || ''), to = String(b.to || b.date || from), state = String(b.state || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to || !['open','locked'].includes(state)) return send(res, 400, { error: 'Khoảng ngày/trạng thái khóa lịch không hợp lệ.' });
    const cfg = attCfg();
    /* v3.40: Admin mở/khóa thủ công ghi đè được cả chế độ tự động thứ 7. */
    let count = 0;
    for (let d = from; d <= to; d = addDaysKey(d, 1)) { cfg.scheduleManualDays[d] = state; count++; if (count > 366) return send(res, 400, { error: 'Chỉ mở/khóa tối đa 366 ngày một lần.' }); }
    await attSaveCfg(cfg);
    audit(req, user, state === 'open' ? 'Sale — Mở lịch thủ công' : 'Sale — Khóa lịch thủ công', `${from} → ${to} (${count} ngày)`);
    return send(res, 200, { ok: true, scheduleWindow: scheduleWindowState() });
  }

async function saleApiSaleScheduleWindowPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, isAdmin, isSaleSupervisorU, nowText, readBody, scheduleWindowState, send, setSettingJson, todayKey } = deps;

    if (!isAdmin(user) && !isSaleSupervisorU(user)) return send(res, 403, { error: 'Chỉ Giám sát / Admin mới mở / đóng cửa đăng ký lịch được.' });
    const b = await readBody(req);
    const mode = String(b.mode || '');
    if (mode === 'auto') {
      return send(res, 400, { error: 'Đã bỏ tự động mở thứ 7. Admin bật/tắt đăng kí lịch trực tiếp.' });
    } else if (mode === 'manual' || mode === 'open' || mode === 'closed') {
      const open = true; /* v2.221226.10: bỏ công tắc, luôn mở */
      await setSettingJson('schedule_window', { mode: 'manual', open, by: user.name, at: nowText() });
      audit(req, user, open ? 'Sale — Mở cửa đăng ký lịch (gạt tay)' : 'Sale — Khoá cửa đăng ký lịch (gạt tay)', `Ngày ${todayKey()}`);
    } else return send(res, 400, { error: 'Chế độ không hợp lệ (manual).' });
    return send(res, 200, { ok: true, scheduleWindow: scheduleWindowState() });
  }

async function saleApiSaleReportPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attReconcileDeductions, audit, ensureSaleStore, isAdmin, isSaleSupervisorU, needAct, nowText, readBody, saleReportsAll, saveSaleFileError, saveSaleReportsAll, send, todayKey } = deps;

    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin chỉ kiểm soát số liệu, không điền báo cáo.' });
    /* Form báo cáo .32 (June chốt): ĐÚNG 5 số nhân viên điền — Tổng đơn đã
       chốt (orders) · Lead thực nhận (leads) · Đơn đã chốt lead mới
       (newOrders) · Tin nhắn KH cũ (oldMsgs) · Doanh thu bán hàng (revenue).
       Đơn KH cũ / tỷ lệ chốt / % KH cũ / GTTB do app TỰ TÍNH ở phía hiển thị
       + bộ máy điểm, không lưu thêm. KHÔNG có trường Lợi nhuận (Sale không
       nắm giá vốn — cột này bỏ hẳn cả phía server từ .32). */
    /* .38: báo cáo ngày KHÔNG còn lưu qua salePost vào CAI_DAT JSON (đó là
       lý do báo cáo Kim gửi trên live không vào Google Sheet nào — vi phạm
       quy tắc June chốt "dữ liệu app nhập nằm ở TAB, mỗi bộ phận 1 file").
       Nay lưu qua saleReportsAll/saveSaleReportsAll vào tab BAO_CAO_NGAY
       của Sheet DATA SALE VITOT (fallback CAI_DAT khi Sheet chưa dùng
       được). Ghi Sheet THẤT BẠI → trả 500 rõ ràng + ghi saleStorageError
       để badge ở màn Báo cáo ngày hiện lỗi — không im lặng báo thành công.
       Giữ nguyên: cổng quyền needAct('sale-reports'), khoá ngày hôm nay
       cho Sale thường, hình dạng đáp { ok, sale_reports } như salePost. */
    if (!needAct(req, res, 'sale-reports')) return;
    await ensureSaleStore();
    const b = await readBody(req);
    /* KHOÁ NGÀY BÁO CÁO (June chốt v1.291126.29): nhân viên Sale thường
       (không phải Admin, không phải Giám sát) CHỈ gửi được báo cáo cho
       ngày HÔM NAY — khớp ô ngày bị khoá trên giao diện; gửi ngày khác →
       400. Giám sát (role chứa "Giám sát") và bộ phận khác giữ nguyên. */
    /* v3.21 (June 13/12/2026): Sale chọn ngày báo cáo bất kỳ, nộp/sửa
       báo cáo của mình không giới hạn hôm nay/hôm qua. */
    const repDate = String(b.date || todayKey());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(repDate) || isNaN(Date.parse(repDate))) return send(res, 400, { error: 'Ngày báo cáo không hợp lệ.' });
    const _num = v => { const n = Number(v); return Number.isFinite(n) ? n : NaN; };
    const _orders = _num(b.orders), _leads = _num(b.leads), _new = _num(b.newOrders), _rev = _num(b.revenue);
    if ([_orders,_leads,_new,_rev].some(n => isNaN(n) || n < 0)) return send(res, 400, { error: 'Số liệu phải là số không âm.' });
    if (!Number.isInteger(_orders) || !Number.isInteger(_leads) || !Number.isInteger(_new)) return send(res, 400, { error: 'Tổng đơn, lead và đơn lead mới phải là số nguyên.' });
    if (_new > _orders) return send(res, 400, { error: 'Đơn lead mới không được vượt tổng đơn.' });
    if (_new > _leads) return send(res, 400, { error: 'Đơn lead mới không được vượt số lead.' });
    const repName = isSaleSupervisorU(user) ? (String(b.name || '').trim() || user.name) : user.name; /* .93: không quản lí thì chỉ báo cáo cho chính mình, bất kể bộ phận */
    /* .91: nộp lại cùng người + cùng ngày là SỬA bản cũ (không cộng
       dồn hai bản), giữ giờ nộp đầu tiên để tính đúng hạn thái độ. */
    const curReports = saleReportsAll();
    const existIdx = curReports.findIndex(r => r.name === repName && r.date === repDate);
    const rec = { id: existIdx >= 0 ? curReports[existIdx].id : 'r' + Date.now(), date: repDate, name: repName, orders: _orders, leads: _leads, newOrders: _new, oldMsgs: null, revenue: _rev, note: existIdx >= 0 ? [curReports[existIdx].note || '', `[${user.name} sửa ${nowText()}: tổng ${Number(curReports[existIdx].orders)||0}→${_orders} · lead ${Number(curReports[existIdx].leads)||0}→${_leads} · mới ${Number(curReports[existIdx].newOrders)||0}→${_new} · DT ${(Number(curReports[existIdx].revenue)||0).toLocaleString('vi-VN')}đ→${_rev.toLocaleString('vi-VN')}đ]`].filter(Boolean).join(' ') : (b.note || ''), at: existIdx >= 0 ? (curReports[existIdx].at || '') : nowText(), updatedAt: existIdx >= 0 ? nowText() : '', updatedBy: existIdx >= 0 ? user.name : '' };
    const out = existIdx >= 0 ? curReports.map((r, i) => i === existIdx ? rec : r) : [...curReports, rec];
    try { await saveSaleReportsAll(out); }
    catch (e) {
      try { await saveSaleFileError(e.message, 'Ghi tab'); } catch { /* ghi lỗi phụ không chặn đáp lỗi chính */ }
      return send(res, 500, { error: 'Đã nhận báo cáo nhưng KHÔNG lưu được vào Sheet dữ liệu Sale (tab BAO_CAO_NGAY): ' + e.message });
    }
    audit(req, user, existIdx >= 0 ? 'Sale — Sửa báo cáo ngày' : 'Sale — Báo cáo ngày', `${repName} · ngày ${repDate}`);
    try { await attReconcileDeductions(rec.name, String(rec.date).slice(0, 7)); } catch (e) { console.error('Đối chiếu trừ điểm báo cáo lỗi:', e.message); }
    return send(res, 200, { ok: true, sale_reports: out, report: rec });
  }

async function saleApiSaleReportEditPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attReconcileDeductions, audit, ensureSaleStore, insertNotifications, isAdmin, loadMessages, nowText, nowVi, readBody, requireWritable, saleReportsAll, saveSaleReportsAll, send } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới sửa báo cáo của Sale được.' });
    await ensureSaleStore();
    const b = await readBody(req);
    const cur = saleReportsAll();
    /* v2.201226.32: client Admin đọc db.sale nên reportId là id số
       Neon, còn saleStore dùng id băm date|name|at|orders|revenue.
       Khớp id trước; lệch id thì khớp đúng tên + ngày báo cáo cũ
       (client gửi name/oldDate) thay vì 404 oan. */
    let idx = cur.findIndex(r => String(r.id) === String(b.id || ''));
    if (idx < 0 && b.name && b.oldDate) {
      for (let i = cur.length - 1; i >= 0; i--) {
        if (cur[i].name === String(b.name).trim() && cur[i].date === String(b.oldDate)) { idx = i; break; }
      }
    }
    if (idx < 0) return send(res, 404, { error: 'Không tìm thấy báo cáo này — Admin chỉ sửa báo cáo Sale đã nộp, không tạo thay.' });
    const old = cur[idx];
    const date = String(b.date || old.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date))) return send(res, 400, { error: 'Ngày báo cáo không hợp lệ.' });
    const num = v => { const n = Number(v); return Number.isFinite(n) ? n : NaN; };
    const orders = num(b.orders), leads = num(b.leads), newOrders = num(b.newOrders), revenue = num(b.revenue);
    if ([orders, leads, newOrders, revenue].some(n => isNaN(n) || n < 0)) return send(res, 400, { error: 'Số liệu phải là số không âm.' });
    if (!Number.isInteger(orders) || !Number.isInteger(leads) || !Number.isInteger(newOrders) || !Number.isInteger(revenue)) return send(res, 400, { error: 'Tổng đơn, lead, đơn lead mới và doanh thu phải là số nguyên.' });
    if (newOrders > orders) return send(res, 400, { error: 'Đơn lead mới không được vượt tổng đơn.' });
    if (newOrders > leads) return send(res, 400, { error: 'Đơn lead mới không được vượt số lead.' });
    if (cur.some((r, i) => i !== idx && r.name === old.name && r.date === date)) return send(res, 400, { error: `${old.name} đã có báo cáo ngày ${date.split('-').reverse().join('/')} — không đổi trùng ngày được.` });
    const fmt = r => `${r.date} · tổng ${Number(r.orders)||0} · lead ${Number(r.leads)||0} · mới ${Number(r.newOrders)||0} · KH cũ ${Math.max(0,(Number(r.orders)||0)-(Number(r.newOrders)||0))} · DT ${(Number(r.revenue)||0).toLocaleString('vi-VN')}đ`;
    const rec = { ...old, date, orders, leads, newOrders, revenue, updatedAt: nowText(), updatedBy: user.name,
      note: [old.note || '', `[Admin ${user.name} sửa ${nowText()}: ${fmt(old)} → ${fmt({date,orders,leads,newOrders,revenue})}]`].filter(Boolean).join(' ') };
    const out = cur.map((r, i) => i === idx ? rec : r);
    try { await saveSaleReportsAll(out); } catch (e) { return send(res, 500, { error: 'Không lưu được báo cáo đã sửa: ' + e.message }); }
    audit(req, user, 'Sale — Admin sửa báo cáo ngày', `${old.name}: ${fmt(old)} → ${fmt(rec)}`);
    let notified = false;
    try { requireWritable(); await insertNotifications([[nowVi(), user.name, old.name, `Admin đã sửa báo cáo ngày ${date.split('-').reverse().join('/')} của bạn: ${fmt(rec)}. Số cũ: ${fmt(old)}.`, '']]); await loadMessages(); notified = true; }
    catch (e) { console.error('Thông báo sửa báo cáo lỗi:', e.message); }
    try { await attReconcileDeductions(old.name, String(date).slice(0, 7)); } catch (e) { console.error('Đối chiếu trừ điểm sửa báo cáo lỗi:', e.message); }
    return send(res, 200, { ok: true, sale_reports: out, report: rec, notified });
  }

async function saleApiSaleReportDeletePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attReconcileDeductions, audit, ensureSaleStore, getSettingJson, insertNotifications, isAdmin, loadMessages, nowText, nowVi, readBody, requireWritable, saleReportsAll, saveSaleReportsAll, send, setSettingJson } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xóa báo cáo của Sale được.' });
    await ensureSaleStore();
    const b = await readBody(req);
    const reason = String(b.reason || '').trim().slice(0, 500);
    if (b.confirm !== true) return send(res, 400, { error: 'Chưa xác nhận xóa báo cáo.' });
    if (reason.length < 3) return send(res, 400, { error: 'Chưa nhập lý do xóa báo cáo.' });
    const cur = saleReportsAll();
    let idx = cur.findIndex(r => String(r.id) === String(b.id || ''));
    if (idx < 0 && b.name && b.oldDate) {
      for (let i = cur.length - 1; i >= 0; i--) {
        if (cur[i].name === String(b.name).trim() && cur[i].date === String(b.oldDate)) { idx = i; break; }
      }
    }
    if (idx < 0) return send(res, 404, { error: 'Không tìm thấy báo cáo này (có thể đã bị xóa).' });
    const old = cur[idx];
    const fmt = r => `${r.date} · tổng ${Number(r.orders)||0} · lead ${Number(r.leads)||0} · mới ${Number(r.newOrders)||0} · DT ${(Number(r.revenue)||0).toLocaleString('vi-VN')}đ`;
    /* Ghi vết TRƯỚC khi xóa: vết lỗi thì không xóa, không mất dấu. */
    try {
      const tomb = getSettingJson('sale_reports_deleted', []);
      const list = Array.isArray(tomb) ? tomb : [];
      list.push({ ...old, deletedAt: nowText(), deletedBy: user.name, deleteReason: reason });
      await setSettingJson('sale_reports_deleted', list.slice(-500));
    } catch (e) { return send(res, 500, { error: 'Chưa ghi được vết xóa nên chưa xóa báo cáo: ' + e.message }); }
    const out = cur.filter((r, i) => i !== idx);
    try { await saveSaleReportsAll(out, { allowShrink: 1, allowEmpty: out.length === 0, allowDropKeys: [`${old.date || ''}|${old.name || ''}|${old.at || ''}`] }); }
    catch (e) { return send(res, 500, { error: 'Không xóa được báo cáo: ' + e.message }); }
    audit(req, user, 'Sale — Admin xóa báo cáo ngày', `${old.name}: ${fmt(old)} · nộp lúc ${old.at || '—'}${old.note ? ' · vết cũ: ' + old.note : ''} · Lý do: ${reason}`);
    let notified = false;
    try { requireWritable(); await insertNotifications([[nowVi(), user.name, old.name, `Admin đã xóa báo cáo ngày ${String(old.date).split('-').reverse().join('/')} của bạn (${fmt(old)}). Lý do: ${reason}.`, '']]); await loadMessages(); notified = true; }
    catch (e) { console.error('Thông báo xóa báo cáo lỗi:', e.message); }
    try { await attReconcileDeductions(old.name, String(old.date).slice(0, 7)); } catch (e) { console.error('Đối chiếu trừ điểm xóa báo cáo lỗi:', e.message); }
    return send(res, 200, { ok: true, sale_reports: out, deleted: old, notified });
  }

async function saleApiSaleErrorPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attReconcileDeductions, audit, ensureErrorCatalogDeptFix, ensureErrorCatalogSeed, ensureSaleStore, errorCatalog, insertNotifications, isAdmin, isDirector, isSaleSupervisorU, loadMessages, needUser, nowText, nowVi, readBody, refreshSaleErrors, requireWritable, saleErrorsAll, saveSaleErrorsAll, send, state, todayKey } = deps;

    const u0=needUser(req,res); if(!u0)return;
    if(!penaltyManager(deps,u0))return send(res,403,{error:'Chỉ Admin / HCNS / Giám đốc / Giám sát mới ghi lỗi được.'});
    await ensureSaleStore();
    await ensureErrorCatalogSeed();
    await ensureErrorCatalogDeptFix();
    const b = await readBody(req);
    const target = state.staff.find(x => x.active && x.name === String(b.name || '').trim());
    if (!target) return send(res, 400, { error: 'Chưa chọn nhân viên hợp lệ để ghi lỗi.' });
    const cat = errorCatalog().find(c => c.code === String(b.code || ''));
    if(!cat)return send(res,400,{error:'Mã lỗi không có trong danh mục.'});
    if(b.date&&!/^\d{4}-\d{2}-\d{2}$/.test(String(b.date)))return send(res,400,{error:'Ngày không hợp lệ.'});
    /* Mức xử lý (.33): mã "Nhắc nhở" → phạt 0 (chỉ nhắc, vẫn thông báo);
       mã "Phạt tiền" → phạt theo Tiền phạt của mã (hoặc số Admin nhập đè). */
    const isReminder = !!cat && cat.level === 'Nhắc nhở';
    const rec = {
      id: 'e' + Date.now(), date: b.date || todayKey(), name: target.name, dept: target.boPhan,
      code: String(b.code || ''), reason: String(b.reason || ''), checker: user.name,
      fine: isReminder ? 0 : (b.fine != null && b.fine !== '' ? (Number(b.fine) || 0) : (cat ? (Number(cat.fine) || 0) : 30000)),
      at: nowText(), paid: false
    };
    /* .38: nối vào danh sách TƯƠI vừa đọc lại từ tab (không nối vào ảnh
       chụp lúc khởi tạo) để không ghi đè mất bản ghi do tiến trình khác
       vừa thêm; đọc tươi lỗi thì dùng danh sách hiện có. */
    let curErrs;
    try { curErrs = await refreshSaleErrors(); } catch (e) { console.error('Đọc tươi tab LOI_PHAT trước khi ghi lỗi lỗi — dùng danh sách hiện có:', e.message); curErrs = saleErrorsAll(); }
    const out = [...curErrs, rec];
    await saveSaleErrorsAll(out);
    audit(req, user, 'Sale — Ghi lỗi', `${rec.name} · ${rec.code} · ${isReminder ? 'Nhắc nhở (0đ)' : rec.fine.toLocaleString('vi-VN') + 'đ'}`);
    let notified = false;
    try {
      requireWritable();
      const content = `Bạn bị ghi lỗi ${rec.code}${cat ? ` (${cat.name})` : ''} ngày ${rec.date.split('-').reverse().join('/')}${rec.reason ? ` — ${rec.reason}` : ''}. ${isReminder ? 'Mức xử lý: Nhắc nhở (không phạt tiền)' : `Tiền phạt: ${rec.fine.toLocaleString('vi-VN')}đ`}. Người kiểm: ${user.name}.`;
      await insertNotifications([[nowVi(), user.name, rec.name, content, '']]); /* .92: rẽ nguồn Hệ thống (pg → bảng notifications; sheet → chèn-đầu tab THONG_BAO như .64) */
      await loadMessages();
      notified = true;
    } catch (e) { console.error('Gửi thông báo ghi lỗi không thành:', e.message); }
    try { await attReconcileDeductions(rec.name, String(rec.date).slice(0, 7)); } catch (e) { console.error('Đối chiếu trừ điểm lỗi:', e.message); }
    return send(res, 200, { ok: true, record: rec, notified });
  }

async function saleApiSaleErrorEditPostHandler(deps, ctx) {
  const { req, res, url, method, path: p } = ctx;
  const { attReconcileDeductions, audit, ensureErrorCatalogDeptFix, ensureErrorCatalogSeed, ensureSaleStore, errorCatalog, isAdmin, isDirector, isSaleSupervisorU, needUser, readBody, refreshSaleErrors, saleErrorsAll, saveSaleErrorsAll, send, state } = deps;

    const u0 = needUser(req, res); if (!u0) return;
    if (!penaltyManager(deps,u0)) return send(res, 403, { error: 'Chỉ Admin / HCNS / Giám đốc / Giám sát mới sửa, xoá hoặc xác nhận nộp phạt được.' });
    const user = u0;
    await ensureSaleStore();
    await ensureErrorCatalogSeed();
    await ensureErrorCatalogDeptFix();
    const b = await readBody(req);
    /* .38: tìm trên danh sách TƯƠI đọc lại từ tab LOI_PHAT, so sánh ID ép
       chuỗi CẢ HAI phía; chưa thấy thì khởi tạo lại kho + đọc lại 1 lần
       nữa rồi mới kết luận 404 — bản ≤ .37 tìm trên ảnh chụp lúc khởi tạo
       (hoặc bản sao CAI_DAT khi kho Sheet kẹt ở lần boot fail) nên báo
       "không tìm thấy" oan cho bản ghi vẫn nằm trong Sheet. */
    let all;
    try { all = await refreshSaleErrors(); } catch (e) { console.error('Đọc tươi tab LOI_PHAT trước error-edit lỗi — dùng danh sách hiện có:', e.message); all = saleErrorsAll(); }
    let rec = all.find(e => String(e.id) === String(b.id || ''));
    if (!rec) {
      await ensureSaleStore();
      try { all = await refreshSaleErrors(); } catch { all = saleErrorsAll(); }
      rec = all.find(e => String(e.id) === String(b.id || ''));
    }
    if (!rec) return send(res, 404, { error: 'Không tìm thấy bản ghi lỗi này (có thể đã bị xoá).' });
    const action = String(b.action || '');
    if (action === 'delete') {
      const out = all.filter(e => String(e.id) !== String(rec.id));
      /* .44: thao tác xoá là đường DUY NHẤT được phép làm tab LOI_PHAT
         nghèo đi — đúng 1 bản ghi (allowShrink 1 + allowDropKeys chứa
         đúng ID vừa xoá), và được ghi rỗng khi đó là bản ghi cuối cùng. */
      await saveSaleErrorsAll(out, { allowShrink: 1, allowEmpty: out.length === 0, allowDropKeys: [String(rec.id)] });
      audit(req, user, 'Sale — Xoá ghi lỗi', `${rec.name} · ${rec.code} · ngày ${rec.date} · ${(Number(rec.fine) || 0).toLocaleString('vi-VN')}đ`);
      try { await attReconcileDeductions(rec.name, String(rec.date).slice(0, 7)); } catch (e) { console.error('Hoàn điểm xoá lỗi:', e.message); }
      return send(res, 200, { ok: true, deletedId: String(rec.id) });
    }
    if (action === 'paid') {
      rec.paid = !!b.paid;
      await saveSaleErrorsAll(all);
      audit(req, user, 'Sale — Trạng thái nộp phạt', `${rec.name} · ${rec.code} · ngày ${rec.date} → ${rec.paid ? 'Đã nộp' : 'Chưa nộp'}`);
      return send(res, 200, { ok: true, record: rec });
    }
    if (action === 'update') {
      const date = String(b.date || rec.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { error: 'Ngày không hợp lệ.' });
      const code = String(b.code || rec.code || '').trim();
      const cat = errorCatalog().find(c => c.code === code);
      if (!cat) return send(res, 400, { error: `Mã lỗi "${code}" không có trong danh mục.` });
      const oldTxt = `${rec.code} · ${(Number(rec.fine) || 0).toLocaleString('vi-VN')}đ · ngày ${rec.date}`;
      if(b.name!=null&&String(b.name).trim()&&String(b.name).trim()!==rec.name){
        const target=(state&&state.staff||[]).find(x=>x.active&&x.name===String(b.name).trim());
        if(!target)return send(res,400,{error:'Chưa chọn nhân viên hợp lệ.'});
        rec.name=target.name; rec.dept=target.boPhan;
      }
      rec.date = date;
      rec.code = code;
      rec.reason = String(b.reason != null ? b.reason : (rec.reason || ''));
      rec.fine = cat.level === 'Nhắc nhở'&&b.fine==null ? 0 : Math.max(0, Number(b.fine != null ? b.fine : rec.fine) || 0);
      if(b.paid!=null)rec.paid=!!b.paid;
      await saveSaleErrorsAll(all);
      audit(req, user, 'Sale — Sửa ghi lỗi', `${rec.name}: ${oldTxt} → ${rec.code} · ${rec.fine.toLocaleString('vi-VN')}đ · ngày ${rec.date}`);
      return send(res, 200, { ok: true, record: rec });
    }
    return send(res, 400, { error: 'Thao tác không hợp lệ (action phải là update / delete / paid).' });
  }

async function saleApiSaleSchedulePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attAutoRecordRestModes, attDayLocked, attFmtD, attModes, attNotifyGroupedSchedule, attOnlineOverLimit, attParseMode, attSaveList, attScheduleMaxDate, attUid, attUpsertMode, isAdmin, isSaleSupervisorU, isSaleWorkerU, nowFull, nowText, readBody, restSecondDayInWeek, salePost, scheduleDayLocked, scheduleLockError, send, state } = deps;

    const b0 = await readBody(req);
    /* .89 (June chốt 12/12/2026): đăng ký lịch MỞ tự do tới hết
       tháng sau, hiệu lực ngay, không chờ cửa thứ 7, không chờ
       duyệt từng ngày (chỉ Online vượt ngưỡng tháng chờ Admin).
       Ngày đã qua khóa hẳn phía server; ngày quá xa không nhận.
       Đăng ký lại cùng ngày sửa bản cũ, không tạo dòng trùng.
       Đăng ký hộ: quản lý (Admin/Giám sát) đăng ký THAY cho Sale
       khác qua forName; Sale thường gửi forName → 403. */
    const md = String(b0.shift || '').match(/^(\d{4}-\d{2}-\d{2}):/);
    const regDate = md ? md[1] : '';
    if (regDate && scheduleDayLocked(regDate) && !(isAdmin(user) && String(b0.forName || '').trim())) return send(res, 403, { error: scheduleLockError(regDate) });
    if (regDate && regDate > attScheduleMaxDate()) return send(res, 403, { error: 'Chỉ đăng ký được tới hết tháng sau (' + attFmtD(attScheduleMaxDate()) + ').' });
    const forName = String(b0.forName || '').trim();
    /* Ghi ca theo khóa (người, ngày): bỏ dòng cũ cùng ngày rồi ghi
       dòng mới — một ngày một đăng ký, kèm người tạo để dọn test. */
    const upsertShift = (name) => (cur, b) => {
      const kept = (cur || []).filter(row => {
        if (row.deletedAt || row.name !== name || !regDate) return true;
        const m = String(row.shift || '').trim().match(/^(\d{4}-\d{2}-\d{2}):/);
        return !(m && m[1] === regDate);
      });
      return [...kept, { id: 's' + Date.now() + Math.random().toString(36).slice(2, 6), name, week: b.week || '', shift: b.shift || '', note: b.note || '', at: nowText(), by: user.name }];
    };
    if (forName) {
      if (!isAdmin(user) && !isSaleSupervisorU(user)) return send(res, 403, { error: 'Chỉ Giám sát / Admin mới đăng ký hộ cho Sale khác được.' });
      const target = state.staff.find(x => x.active && isSaleWorkerU(x) && x.name === forName);
      if (!target) return send(res, 400, { error: `Không tìm thấy nhân viên Sale "${forName}" đang làm việc.` });
      b0.name = forName;
      let modeReg = null;
      if (b0.mode && regDate) {
        const ml = attModes();
        modeReg = attUpsertMode(ml, { id: attUid('m'), name: forName, date: regDate, mode: attParseMode(b0.mode), status: 'approved', source: 'manager', reason: '', by: user.name, at: nowFull(), decidedBy: user.name, decidedAt: nowFull(), requiresAdmin: false });
        await attSaveList('att_modes', ml);
      }
      return salePost('sale-schedule', 'sale_schedule', upsertShift(forName), null, { body: b0, auditAction: 'Sale — Đăng ký hộ', extra: { modeReg } });
    }
    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin chỉ kiểm soát số liệu, không điền báo cáo.' });
    let modeReg = null;
    if (b0.mode && regDate) { /* .93: quyền Thao tác Lịch Sale đã cấp là đăng ký được cho chính mình, bất kể bộ phận (salePost chốt needAct) */
      const lockErr = attDayLocked(user.name, regDate);
      if (lockErr) return send(res, 403, { error: lockErr });
      const mode = attParseMode(b0.mode);
      const ml = attModes();
      if (attAutoRecordRestModes(ml)) await attSaveList('att_modes', ml);
      const over = attOnlineOverLimit(user.name, regDate, mode, ml);
      const restNeedsLeave = mode === 'off' && restSecondDayInWeek(user.name, regDate);
      if (restNeedsLeave && !String(b0.reason || '').trim()) return send(res, 400, { error: 'Nghỉ ngày thứ 2 trong tuần cần viết đơn xin phép kèm lý do. Nghỉ 1 ngày/tuần tự ghi nhận, không cần duyệt.' });
      modeReg = attUpsertMode(ml, { id: attUid('m'), name: user.name, date: regDate, mode, status: (over || restNeedsLeave) && !isSaleSupervisorU(user) ? 'pending' : 'approved', source: 'weekly', reason: String(b0.reason || ''), by: user.name, at: nowFull(), decidedBy: '', decidedAt: '', requiresAdmin: over && !isSaleSupervisorU(user) });
      await attSaveList('att_modes', ml);
      /* MỘT thông báo gộp của tháng cho quản lí, không từng ngày. */
      await attNotifyGroupedSchedule(user.name, regDate.slice(0, 7));
    }
    const selfName = user.name; /* .93: đăng ký tự thân luôn ghi tên chính mình, không ghi hộ qua trường name */
    return salePost('sale-schedule', 'sale_schedule', upsertShift(selfName), null, { body: b0, extra: { modeReg } });
  }

async function saleApiSaleOtPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attModeOf, audit, isAdmin, isSaleSupervisorU, needAct, nowText, readBody, saleOtList, saveSaleOtList, scheduleDayLocked, scheduleLockError, send } = deps;

    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin chỉ kiểm soát số liệu, không tự đăng ký OT.' });
    if (!needAct(req, res, 'sale-schedule')) return;
    const b = await readBody(req);
    const cur = saleOtList();
    if (b.cancel) {
      const t = cur.find(x => x.id === b.id);
      if (!t) return send(res, 404, { error: 'Không tìm thấy đăng ký OT này.' });
      if (!isSaleSupervisorU(user) && t.name !== user.name) return send(res, 403, { error: 'Chỉ huỷ được đăng ký OT của chính mình.' });
      if (t.status !== 'pending') return send(res, 400, { error: 'OT đã được xử lý (duyệt / từ chối) — không huỷ được nữa.' });
      const out = cur.filter(x => x.id !== b.id);
      await saveSaleOtList(out);
      audit(req, user, 'Sale — Huỷ đăng ký OT', `${t.name} · ${t.date} · ${t.hours} giờ`);
      return send(res, 200, { ok: true, sale_ot: out });
    }
    const date = String(b.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { error: 'Ngày OT không hợp lệ.' });
    if (scheduleDayLocked(date)) return send(res, 403, { error: scheduleLockError(date) });
    const hours = Number(b.hours) || 0;
    if (!(hours > 0) || hours > 24) return send(res, 400, { error: 'Số giờ OT phải lớn hơn 0 và tối đa 24 giờ.' });
    const rec = {
      id: 'ot' + Date.now(),
      name: isSaleSupervisorU(user) ? (String(b.name || '').trim() || user.name) : user.name,
      date, hours, reason: String(b.reason || '').trim(), status: 'pending',
      by: user.name, at: nowText(), decidedBy: '', decidedAt: '', mode: b.mode === 'online' ? 'online' : (b.mode === 'office' ? 'office' : attModeOf(isSaleSupervisorU(user) ? (String(b.name || '').trim() || user.name) : user.name, date).mode)
    };
    const out = [...cur, rec];
    await saveSaleOtList(out);
    audit(req, user, 'Sale — Đăng ký OT', `${rec.name} · ${rec.date} · ${rec.hours} giờ`);
    return send(res, 200, { ok: true, sale_ot: out });
  }

async function saleApiSaleOtApprovePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attCfg, attFmtD, attModeLabel, attNotify, audit, isAdmin, isDirector, isSaleSupervisorU, nowText, readBody, saleOtList, saveSaleOtList, send } = deps;

    if (!isAdmin(user) && !isSaleSupervisorU(user) && !isDirector(user)) return send(res, 403, { error: 'Chỉ Giám sát / Admin mới duyệt OT được.' });
    const b = await readBody(req);
    const decision = String(b.decision || '');
    if (decision !== 'approved' && decision !== 'rejected') return send(res, 400, { error: 'Quyết định không hợp lệ (approved / rejected).' });
    const cur = saleOtList();
    const t = cur.find(x => x.id === b.id);
    if (!t) return send(res, 404, { error: 'Không tìm thấy đăng ký OT này.' });
    if (t.status !== 'pending') return send(res, 400, { error: 'OT này đã được xử lý trước đó.' });
    const otMonth = String(t.date || '').slice(0, 7);
    const otApprovedHours = cur
      .filter(x => x.name === t.name && x.status === 'approved' && String(x.date || '').startsWith(otMonth))
      .reduce((a, x) => a + (Number(x.hours) || 0), 0);
    const otTotalAfter = otApprovedHours + (Number(t.hours) || 0);
    const otCapMonthHours = Number(attCfg().otCapMonthHours) || 0;
    const otOverCap = otCapMonthHours > 0 && otTotalAfter > otCapMonthHours + 1e-9;
    if (otOverCap && decision === 'approved' && !isAdmin(user) && !isDirector(user))
      return send(res, 403, { error: `OT tháng ${otMonth} của ${t.name} sẽ là ${otTotalAfter} giờ, vượt trần ${otCapMonthHours} giờ/tháng — chỉ Giám đốc / Admin duyệt được.`, otApprovedHours, otTotalAfter, otCapMonthHours, overCap: true });
    if (!otOverCap && !isAdmin(user) && !isSaleSupervisorU(user))
      return send(res, 403, { error: 'Chỉ Giám sát / Admin mới duyệt OT được.' });
    const out = cur.map(x => x.id === b.id ? { ...x, status: decision, decidedBy: user.name, decidedAt: nowText() } : x);
    await saveSaleOtList(out);
    audit(req, user, decision === 'approved' ? 'Sale — Duyệt OT' : 'Sale — Từ chối OT', `${t.name} · ${t.date} · ${t.hours} giờ${otOverCap ? ` · vượt trần ${otCapMonthHours} giờ/tháng (tổng ${otTotalAfter} giờ)` : ''}`);
    await attNotify([t.name], user.name, `Đăng ký OT ${t.hours} giờ ngày ${attFmtD(t.date)} (${attModeLabel(t.mode)}) của bạn đã được ${decision === 'approved' ? 'DUYỆT' : 'TỪ CHỐI'} bởi ${user.name}.`);
    return send(res, 200, { ok: true, sale_ot: out, otApprovedHours, otTotalAfter, otCapMonthHours, overCap: otOverCap });
  }

async function saleApiSaleProgramPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, needAdmin, readBody, saleProgramsList, saveSaleProgramsList, send } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const cur = saleProgramsList();
    let out;
    if (b.del) out = cur.filter(x => x.id !== b.id);
    else if (b.id) out = cur.map(x => x.id === b.id ? { ...x, ...b } : x);
    else out = [...cur, { id: 'p' + Date.now(), name: b.name || '', condition: b.condition || '', from: b.from || '', to: b.to || '', off: false }];
    await saveSaleProgramsList(out);
    audit(req, user, 'Sale — Chương trình', b.del ? `Xoá chương trình ${b.id}` : (b.name || `Cập nhật ${b.id || ''}`));
    return send(res, 200, { ok: true, sale_programs: out });
  }

async function saleApiSaleAttitudePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, ensureSaleStore, isAdmin, isSaleSupervisorU, nowText, readBody, saleAttitudeList, saveSaleAttitudeList, send, state, todayKey } = deps;

    if (!isAdmin(user) && !isSaleSupervisorU(user)) return send(res, 403, { error: 'Chỉ Admin / Giám sát mới chấm điểm thái độ được.' });
    await ensureSaleStore();
    const b = await readBody(req);
    const target = state.staff.find(x => x.active && x.name === String(b.name || '').trim());
    if (!target) return send(res, 400, { error: 'Chưa chọn nhân viên hợp lệ để chấm thái độ.' });
    const month = /^\d{4}-\d{2}$/.test(String(b.month || '')) ? String(b.month) : todayKey().slice(0, 7);
    const score = Math.max(0, Math.min(20, Number(b.score) || 0));
    const list = saleAttitudeList().filter(a => !(a.name === target.name && a.month === month));
    list.push({ name: target.name, month, score, note: String(b.note || ''), by: user.name, at: nowText() });
    await saveSaleAttitudeList(list);
    audit(req, user, 'Sale — Chấm thái độ', `${target.name} · Tháng ${month.slice(5)}/${month.slice(0, 4)} · ${score} điểm`);
    return send(res, 200, { ok: true, sale_attitude: list });
  }

async function saleApiSaleCatalogPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { ERROR_CATALOG, audit, needAdmin, normalizeCatalogEntry, readBody, saveErrorCatalog, send, setSettingJson } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    /* .33: chuẩn hoá đủ trường (Tên · Nhóm · Note · Tiền phạt · Mức xử lý);
       .37 thêm Bộ phận áp dụng (dept) qua normalizeCatalogEntry. */
    const catalog = (Array.isArray(b.catalog) ? b.catalog : ERROR_CATALOG).map(normalizeCatalogEntry).filter(c => c.code);
    await saveErrorCatalog(catalog);
    await setSettingJson('error_catalog_seeded_v33', true);
    audit(req, user, 'Sale — Danh mục lỗi', `${catalog.length} mã lỗi`);
    return send(res, 200, { ok: true });
  }

function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => saleVersionHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => salePayloadHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[2], handle: ctx => saleApiSaleScheduleCleanupGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[3], handle: ctx => saleApiSaleScheduleCleanupDeletePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[4], handle: ctx => saleApiSaleKpiPlanGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[5], handle: ctx => saleApiSaleKpiPlanPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[6], handle: ctx => saleApiSaleScoresGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[7], handle: ctx => saleApiSaleOverviewGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[8], handle: ctx => saleApiSaleWorkhoursGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[9], handle: ctx => saleApiSaleOldcustGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[10], handle: ctx => saleApiSaleOldcustPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[11], handle: ctx => saleApiSaleCapabilityGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[12], handle: ctx => saleApiSaleCapabilityReviewPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[13], handle: ctx => saleApiSaleScheduleLockPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[14], handle: ctx => saleApiSaleScheduleWindowPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[15], handle: ctx => saleApiSaleReportPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[16], handle: ctx => saleApiSaleReportEditPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[17], handle: ctx => saleApiSaleReportDeletePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[18], handle: ctx => saleApiSaleErrorPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[19], handle: ctx => saleApiSaleErrorEditPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[20], handle: ctx => saleApiSaleSchedulePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[21], handle: ctx => saleApiSaleOtPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[22], handle: ctx => saleApiSaleOtApprovePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[23], handle: ctx => saleApiSaleProgramPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[24], handle: ctx => saleApiSaleAttitudePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[25], handle: ctx => saleApiSaleCatalogPostHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, saleVersionHandler, salePayloadHandler, saleApiSaleScheduleCleanupGetHandler, saleApiSaleScheduleCleanupDeletePostHandler, saleApiSaleKpiPlanGetHandler, saleApiSaleKpiPlanPostHandler, saleApiSaleScoresGetHandler, saleApiSaleOverviewGetHandler, saleApiSaleWorkhoursGetHandler, saleApiSaleOldcustGetHandler, saleApiSaleOldcustPostHandler, saleApiSaleCapabilityGetHandler, saleApiSaleCapabilityReviewPostHandler, saleApiSaleScheduleLockPostHandler, saleApiSaleScheduleWindowPostHandler, saleApiSaleReportPostHandler, saleApiSaleReportEditPostHandler, saleApiSaleReportDeletePostHandler, saleApiSaleErrorPostHandler, saleApiSaleErrorEditPostHandler, saleApiSaleSchedulePostHandler, saleApiSaleOtPostHandler, saleApiSaleOtApprovePostHandler, saleApiSaleProgramPostHandler, saleApiSaleAttitudePostHandler, saleApiSaleCatalogPostHandler };

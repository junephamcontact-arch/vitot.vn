'use strict';
/* Kế toán nội bộ: handler đối soát/COD còn legacy dùng chung Ship/Thu ngân;
   quyền khóa shared ở domain.js. Đối soát chỉ đọc, không tự sửa cho khớp. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/emergency/cod', '/api/ship-pos/cod-recon']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'ketoan.ketoanApiShipStatsGetHandler', method: 'GET', path: '/api/ship-stats', phase: 'post-auth' }),
  Object.freeze({ id: 'ketoan.ketoanApiShipStatsOrdersGetHandler', method: 'GET', path: '/api/ship-stats/orders', phase: 'post-auth' }),
  Object.freeze({ id: 'ketoan.ketoanApiShipHistoryGetHandler', method: 'GET', path: '/api/ship-history', phase: 'post-auth' }),
  Object.freeze({ id: 'ketoan.ketoanApiShipHistoryStatsGetHandler', method: 'GET', path: '/api/ship-history/stats', phase: 'post-auth' })
]);
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function ketoanApiShipStatsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { needFeature, posSyncCfg, posSyncPublicStatus, send, shipStatsClassified, shipStatsRange, shipStatsSummarize, shipPosPartnersDirect, shipPosStatsDirect, shipAdminUnifiedStats } = deps;

    if (!needFeature(req, res, 'ship-stats')) return;
    const range = shipStatsRange(url, { maxDays: 31 });
    if (!range) return send(res, 400, { error: 'Khoảng ngày không hợp lệ (từ ngày ≤ đến ngày ≤ hôm nay, tối đa 31 ngày).' });
    const cfg = posSyncCfg();
    const sync = { hasKey: !!cfg.apiKey, shopId: cfg.shopId, lastRun: cfg.orders.lastRun || cfg.shipstats.lastRun, autoEnabled: cfg.autoEnabled !== false, status: posSyncPublicStatus(cfg) };
    const zero = { success: 0, cancel: 0, ret: 0, partial: 0, failed: 0, total: 0, failRate: 0, cod: 0, prepaid: 0, shipFee: 0, partnerFee: 0, chenh: 0 };
    /* v80: nguồn chung chuẩn Admin/POS sinh hàng từng Ship + chi
       tiết cho Kế toán; classified/posPartners vẫn giữ nguyên cho
       5 ô + ĐVVC Admin. POS lỗi: kỳ trong RAM 2 ngày mới fallback;
       kỳ cũ hơn trả lỗi rõ, không hiện 0 giả. */
    let classified = null, source = 'admin-pos-unified', unified = null;
    if (typeof shipAdminUnifiedStats === 'function') {
      try { unified = await shipAdminUnifiedStats(range.from, range.to); classified = unified && unified.classified; }
      catch (e) { console.error('[ship-stats] nguồn chung Admin/POS lỗi:', e.message); }
    }
    if (!classified && typeof shipPosStatsDirect === 'function') {
      try { classified = await shipPosStatsDirect(range.from, range.to); source = 'pos-direct'; }
      catch (e) { console.error('[ship-stats] đọc thẳng POS lỗi:', e.message); }
    }
    if (!classified) {
      const winFrom = new Date(Date.now() + 7 * 3600000 - 86400000).toISOString().slice(0, 10);
      if (range.from < winFrom)
        return send(res, 502, { error: 'Chưa đọc được POS cho kỳ đã chọn, thử lại sau.', code: 'SHIP_STATS_POS_UNAVAILABLE' });
      classified = await shipStatsClassified(range.from, range.to);
      source = 'ram-2d';
    }
    const { buckets, partners } = classified;
    const posPartners = classified.posPartners;
    const pub = b => { const s = shipStatsSummarize(b); return { key: b.key, type: b.type, name: b.name, ...s }; };
    const pubRows = buckets.map(pub);
    const total = { ...zero };
    for (const r of pubRows) for (const k of ['success', 'cancel', 'ret', 'partial', 'failed', 'total', 'cod', 'prepaid', 'shipFee', 'partnerFee', 'chenh']) total[k] += r[k] || 0;
    total.failRate = total.total ? total.failed / total.total : 0;
    return send(res, 200, {
      ok: true, dbReady: true, from: range.from, to: range.to, days: range.days, source, dateBasis: unified ? 'admin-pos-note' : 'success-date', adminRows: unified ? unified.rows : null, adminOrdersByShip: unified ? unified.ordersByShip : null,
      cards: { success: total.success, failed: total.failed, cod: total.cod, prepaid: total.prepaid, partnerFee: total.partnerFee },
      rows: pubRows, total, partners: partners.map(pub), posPartners: (posPartners || []).map(b => ({ ...pub(b), partnerFee: shipStatsSummarize(b).partnerFee || 0 })), sync
    });
  }

async function ketoanApiShipStatsOrdersGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_STATUS_LABELS, needFeature, send, shipStatsClassified, shipStatsRange, shipPosStatsDirect, shipAdminUnifiedStats } = deps;

    if (!needFeature(req, res, 'ship-stats')) return;
    const range = shipStatsRange(url, { maxDays: 31 });
    if (!range) return send(res, 400, { error: 'Khoảng ngày không hợp lệ (từ ngày ≤ đến ngày ≤ hôm nay, tối đa 31 ngày).' });
    const bucketKey = String(url.searchParams.get('bucket') || '');
    const kindQ = String(url.searchParams.get('kind') || 'all');
    if (!['success', 'cancel', 'return', 'partial', 'failed', 'all'].includes(kindQ)) return send(res, 400, { error: 'Loại đơn không hợp lệ.' });
    let classified = null, unified = null;
    if (typeof shipAdminUnifiedStats === 'function') {
      try { unified = await shipAdminUnifiedStats(range.from, range.to); classified = unified && unified.classified; }
      catch (e) { console.error('[ship-stats/orders] nguồn chung Admin/POS lỗi:', e.message); }
    }
    if (!classified && typeof shipPosStatsDirect === 'function') {
      try { classified = await shipPosStatsDirect(range.from, range.to); } catch (e) { console.error('[ship-stats/orders] đọc thẳng POS lỗi:', e.message); }
    }
    if (!classified) {
      const winFrom = new Date(Date.now() + 7 * 3600000 - 86400000).toISOString().slice(0, 10);
      if (range.from < winFrom)
        return send(res, 502, { error: 'Chưa đọc được POS cho kỳ đã chọn, thử lại sau.', code: 'SHIP_STATS_POS_UNAVAILABLE' });
      classified = await shipStatsClassified(range.from, range.to);
    }
    const { buckets, partners } = classified;
    const bucket = [...buckets, ...partners].find(b => b.key === bucketKey);
    if (!bucket) return send(res, 404, { error: 'Không tìm thấy dòng số liệu này trong khoảng ngày đã chọn.' });
    if (unified && unified.ordersByShip && unified.ordersByShip[bucket.name]) {
      const wantAdmin = kindQ === 'return' ? 'ret' : kindQ;
      const all = unified.ordersByShip[bucket.name]
        .filter(o => wantAdmin === 'all' || (wantAdmin === 'failed' ? o.resultKey !== 'success' : o.resultKey === wantAdmin));
      const orders = all.slice(0, 1000).map(o => ({
        id: String(o.code), statusLabel: o.status || o.result || '', result: o.result || '',
        resultKey: o.resultKey || '', statusAt: o.at || '', statDate: o.date || '',
        customer: o.customer || '', phone: o.phone || '', address: o.address || '',
        items: o.items || [], cod: Number(o.cod) || 0, partnerFee: Number(o.fee) || 0,
        shipName: bucket.name, partnerName: o.partnerName || '', assignedBy: o.assignedBy || ''
      }));
      return send(res, 200, { ok: true, dbReady: true, bucket: { key: bucket.key, type: bucket.type, name: bucket.name }, kind: kindQ, orders, total: all.length, truncated: all.length > orders.length, source: 'admin-pos-unified' });
    }
    const want = kindQ === 'return' ? 'ret' : kindQ;
    const items = bucket.orders
      .filter(x => want === 'all' || (want === 'failed' ? x.kind !== 'success' : x.kind === want))
      .map(x => x.row)
      .sort((a, b) => String(b.status_at).localeCompare(String(a.status_at)) || String(b.pos_order_id).localeCompare(String(a.pos_order_id)));
    const total = items.length;
    const orders = items.slice(0, 1000).map(r => ({
      id: String(r.pos_order_id), shopId: Number(r.shop_id) || 0,
      status: Number(r.status), statusLabel: POS_STATUS_LABELS[Number(r.status)] || String(r.status),
      statusAt: String(r.status_at || ''), statDate: String(r.stat_date || ''), createdDate: String(r.created_date || ''), sourceName: String(r.source_name || ''),
      cod: Number(r.cod) || 0, prepaid: Number(r.prepaid) || 0,
      shipFee: Number(r.shipping_fee) || 0, partnerFee: Number(r.partner_fee) || 0,
      shipName: String(r.ship_name || '').trim() || String(r.claimed_ship_name || '').trim(),
      partnerName: String(r.partner_name || '')
    }));
    return send(res, 200, { ok: true, dbReady: true, bucket: { key: bucket.key, type: bucket.type, name: bucket.name }, kind: kindQ, orders, total, truncated: total > orders.length });
  }

async function ketoanApiShipHistoryGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canSeeShipGeo, dbConfigured, needFeature, send, shipHistPub, shipHistRange, shipHistRowsInRange, shipHistShipsList, stripAcc } = deps;

    if (!needFeature(req, res, 'ship-history')) return;
    const range = shipHistRange(url);
    if (!range) return send(res, 400, { error: 'Khoảng ngày không hợp lệ (cần từ ngày ≤ đến ngày, dạng YYYY-MM-DD).' });
    const statusQ = String(url.searchParams.get('status') || 'all');
    if (!['all', 'holding', 'pending-vandon', 'vandon-confirmed', 'unclaimed', 'ended', 'pos-received', 'pos-shipped'].includes(statusQ)) {
      return send(res, 400, { error: 'Trạng thái lọc không hợp lệ.' });
    }
    const shipQ = String(url.searchParams.get('ship') || '').trim();
    const q = stripAcc(url.searchParams.get('q') || '');
    const pageSizeRaw = Number(url.searchParams.get('pageSize'));
    const pageSize = Number.isInteger(pageSizeRaw) && pageSizeRaw > 0 ? Math.min(100, pageSizeRaw) : 50;
    const pageRaw = Number(url.searchParams.get('page'));
    let page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;
    if (!dbConfigured()) {
      return send(res, 200, { ok: true, dbReady: false, from: range.from, to: range.to, rows: [], total: 0, page: 1, pageSize, totalPages: 1, ships: await shipHistShipsList() });
    }
    let rows;
    try { rows = await shipHistRowsInRange(range.from, range.to); }
    catch (e) { console.error('[ship-history] đọc lịch sử lỗi:', e.message); return send(res, 500, { error: 'Không đọc được lịch sử giao hàng: ' + e.message }); }
    /* .26: vị trí thao tác ship CHỈ Admin/Giám đốc thấy — shipHistPub chỉ
       đính kèm *Geo khi canSeeShipGeo(user); Vận đơn (feature
       ship-history) nhận payload đã loại toàn bộ trường geo. */
    let pubs = rows.map(r => shipHistPub(r, canSeeShipGeo(user))); /* v153: chỉ Admin/Giám đốc nhận vị trí/khoảng cách */
    if (shipQ) pubs = pubs.filter(r => r.shipId === shipQ);
    if (statusQ !== 'all') pubs = pubs.filter(r => r.status === statusQ);
    if (q) {
      const qDigits = q.replace(/\D/g, '');
      pubs = pubs.filter(r => {
        const hay = stripAcc(`${r.orderId} ${r.shipName} ${r.shipId} ${r.customer} ${r.phone}`);
        return hay.includes(q) || (qDigits && String(r.phone || '').replace(/\D/g, '').includes(qDigits));
      });
    }
    const total = pubs.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (page > totalPages) page = totalPages;
    const pageRows = pubs.slice((page - 1) * pageSize, page * pageSize);
    /* v62: gỡ khối chết copy từ màn Ship đang giữ (date/today/
       histRows không tồn tại ở endpoint này) — trước đây mỗi lượt
       lịch sử ném ReferenceError, Giám sát gọi 2 API lịch sử đều
       hỏng và tốn đường truyền vô ích. */
    let ships = [];
    try { ships = await shipHistShipsList(); } catch (e) { console.error('[ship-history] đọc danh sách ship lỗi:', e.message); }
    return send(res, 200, { ok: true, dbReady: true, from: range.from, to: range.to, rows: pageRows, total, page, pageSize, totalPages, ships });
  }

async function ketoanApiShipHistoryStatsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { needFeature, send, shipHistEffectiveCod, shipHistEnsureReady, shipHistIsFailed, shipHistNum, shipLocal119, shipStatsRange } = deps;

    if (!needFeature(req, res, 'ship-stats')) return;
    const range = shipStatsRange(url);
    if (!range) return send(res, 400, { error: 'Khoảng ngày không hợp lệ (cần từ ngày ≤ đến ngày, dạng YYYY-MM-DD).' });
    const zero = () => ({ received: 0, success: 0, cod: 0, shippingFee: 0, partnerFee: 0, diff: 0, codMissing: 0, feeMissing: 0, pendingVandon: 0 });
    let rows;
    try {
      await shipHistEnsureReady();
      rows = shipLocal119.history.filter(r =>
        (r.claimed_date >= range.from && r.claimed_date <= range.to)
        || (r.ship_confirmed_date >= range.from && r.ship_confirmed_date <= range.to));
    } catch (e) { console.error('[ship-history] đọc số liệu app lỗi:', e.message); return send(res, 500, { error: 'Không đọc được số liệu từng ship từ app: ' + e.message }); }
    const byShip = new Map();
    const bucket = r => {
      const id = String(r.ship_id || '');
      if (!byShip.has(id)) byShip.set(id, { shipId: id, shipName: String(r.ship_name || id), ...zero() });
      const b = byShip.get(id);
      if (!b.shipName && r.ship_name) b.shipName = String(r.ship_name);
      return b;
    };
    for (const r of rows) {
      const b = bucket(r);
      const claimedIn = r.claimed_date && r.claimed_date >= range.from && r.claimed_date <= range.to;
      const confirmedIn = r.ship_confirmed_date && r.ship_confirmed_date >= range.from && r.ship_confirmed_date <= range.to;
      if ((claimedIn && !r.unclaimed_at) || (!r.claimed_date && confirmedIn)) b.received++;
      /* .19: đơn hiện tại thuộc nhóm THẤT BẠI (trạng thái POS 5/6/7/15
         hoặc đã kết thúc với trạng thái đó) thì KHÔNG cộng thành
         công/COD/phí — tránh một đơn vừa thành công vừa thất bại. */
      if (confirmedIn && !shipHistIsFailed(r)) {
        b.success++;
        const cod = shipHistEffectiveCod(r), sf = shipHistNum(r.shipping_fee), pf = shipHistNum(r.partner_fee);
        if (cod === null) b.codMissing++; else b.cod += cod;
        if (sf !== null) b.shippingFee += sf;
        if (pf !== null) b.partnerFee += pf;
        if (sf !== null && pf !== null) b.diff += sf - pf; else b.feeMissing++;
        if (!r.vandon_confirmed_at) b.pendingVandon++;
      }
    }
    const pubRows = [...byShip.values()]
      .filter(b => b.received > 0 || b.success > 0)
      .sort((a, b) => b.success - a.success || b.received - a.received || a.shipName.localeCompare(b.shipName, 'vi'));
    const total = zero();
    for (const b of pubRows) for (const k of Object.keys(total)) total[k] += b[k] || 0;
    return send(res, 200, { ok: true, dbReady: true, from: range.from, to: range.to, rows: pubRows, total });
  }

function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => ketoanApiShipStatsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => ketoanApiShipStatsOrdersGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[2], handle: ctx => ketoanApiShipHistoryGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[3], handle: ctx => ketoanApiShipHistoryStatsGetHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, ketoanApiShipStatsGetHandler, ketoanApiShipStatsOrdersGetHandler, ketoanApiShipHistoryGetHandler, ketoanApiShipHistoryStatsGetHandler };

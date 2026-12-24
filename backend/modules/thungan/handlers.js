'use strict';
/* Thu ngân: handler COD/phí còn legacy dùng chung Ship; quyền khóa tn* ở
   domain.js. COD nộp 100%, phí trả riêng, chỉ sửa partner_fee. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/emergency/cod', '/api/ship-pos/cod-recon']);
const ROUTES = Object.freeze([
  Object.freeze({ id: 'thungan.thunganEmergencyApiEmergencyCodGetHandler', method: 'GET', path: '/api/emergency/cod', phase: 'post-auth' }),
  Object.freeze({ id: 'thungan.thunganEmergencyApiEmergencyCodConfirmPostHandler', method: 'POST', path: '/api/emergency/cod-confirm', phase: 'post-auth' }),
  Object.freeze({ id: 'thungan.thunganApiShipHomeDvvcGetHandler', method: 'GET', path: '/api/ship-home/dvvc', phase: 'post-auth' }),
  Object.freeze({ id: 'thungan.thunganApiShipHomeDvvcOrdersGetHandler', method: 'GET', path: '/api/ship-home/dvvc/orders', phase: 'post-auth' })
]);
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function thunganEmergencyApiEmergencyCodGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, emergencyGenericRows, emergencyLedgerRows, isAdmin, send } = deps;

      if (!(isAdmin(user) || user.dept === 'thungan' || canAct(user, 'vandon')))
        return send(res, 403, { error: 'Chỉ Thu ngân, Vận đơn hoặc Admin mới xem đối soát COD.' });
      const [shipRows, gen] = await Promise.all([emergencyLedgerRows().catch(() => []), emergencyGenericRows().catch(() => [])]);
      const feeOf = {}, confirmed = {};
      for (const r of gen) {
        if (r.action === 'partner-fee') feeOf[r.objectId] = Number((r.payload || {}).partnerFee) || 0;
        if (r.action === 'cod-confirm') confirmed[r.objectId] = r.actor;
      }
      const rows = shipRows.filter(r => r.action === 'received').map(r => ({
        orderId: r.orderId, shopId: r.shopId, shipName: r.shipName, cod: r.cod || 0,
        partnerFee: feeOf[String(r.orderId)] || 0, confirmedBy: confirmed[String(r.orderId)] || '', at: r.at }));
      return send(res, 200, { ok: true, emergency: true, rows,
        totalCod: rows.reduce((a, r) => a + r.cod, 0),
        totalPartnerFee: rows.reduce((a, r) => a + r.partnerFee, 0),
        note: rows.length ? '' : 'Chưa có dữ liệu COD khẩn cấp.' });
    }

async function thunganEmergencyApiEmergencyCodConfirmPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { emergencyRecord, isAdmin, readBody, send } = deps;

      if (!(isAdmin(user) || user.dept === 'thungan'))
        return send(res, 403, { error: 'Chỉ Thu ngân hoặc Admin mới xác nhận thu tiền / sửa phí book.' });
      const b = await readBody(req);
      const orderId = Number(b.orderId) || 0;
      if (!orderId) return send(res, 400, { error: 'Thiếu mã đơn.' });
      const isFee = p.endsWith('partner-fee');
      const rec = await emergencyRecord({ dept: 'thungan', action: isFee ? 'partner-fee' : 'cod-confirm',
        user, objectId: orderId,
        payload: isFee ? { partnerFee: Math.max(0, Math.round(Number(b.partnerFee) || 0)), clientOpId: b.clientOpId || '' }
                       : { amount: Number(b.amount) || 0, clientOpId: b.clientOpId || '' } });
      return send(res, 200, { ok: true, emergency: true, kc: rec.id, orderId });
    }

async function thunganApiShipHomeDvvcGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { needFeature, posSyncKickOrdersBackground, send, shipHomeDvvcNorm, shipLocal119, shipStatsRange } = deps;

    if (!needFeature(req, res, 'ship-history')) return;
    const range = shipStatsRange(url, { defaultToday: true });
    if (!range) return send(res, 400, { error: 'Khoảng ngày không hợp lệ (cần từ ngày ≤ đến ngày, dạng YYYY-MM-DD).' });
    /* v163: số liệu cũ/trống created_date làm màn hiện 0 đơn sai —
       kỳ gồm hôm nay mà đồng bộ đơn quá 15 phút thì đồng bộ ngay
       (coalesce, tôn trọng backoff) rồi mới đọc Neon Ship. */
    const posSync184 = posSyncKickOrdersBackground(range.to, 15 * 60000); /* v184: trả Neon ngay, POS nền */
    let raw;
    try {
      const byPartner119 = new Map();
      for (const r of shipLocal119.stats.values()) {
        if (!(r.stat_date >= range.from && r.stat_date <= range.to) || r.is_marketplace
          || ![3,16,5,15,6].includes(Number(r.status))) continue;
        const k = String(r.partner_name || '');
        if (!byPartner119.has(k)) byPartner119.set(k, { partner_name: k, c: 0, success: 0, cod: 0, shipping_fee: 0, partner_fee: 0 });
        const g = byPartner119.get(k); g.c++;
        if ([3,16].includes(Number(r.status))) {
          g.success++; g.cod += Number(r.cod) || 0;
          g.shipping_fee += Number(r.shipping_fee) || 0; g.partner_fee += Number(r.partner_fee) || 0;
        }
      }
      raw = [...byPartner119.values()];
    } catch (e) { console.error('[ship-home/dvvc] đọc ship_stats_orders lỗi:', e.message); return send(res, 500, { error: 'Không đọc được số liệu đối soát theo ĐVVC: ' + e.message }); }
    const groups = new Map();
    let total = 0, unassigned = 0, successTotal = 0, codTotal = 0, feeTotal = 0, shipFeeTotal = 0;
    for (const r of raw) {
      const c = Number(r.c) || 0;
      total += c; successTotal += Number(r.success) || 0;
      codTotal += Number(r.cod) || 0; feeTotal += Number(r.partner_fee) || 0; shipFeeTotal += Number(r.shipping_fee) || 0;
      const disp = String(r.partner_name || '').trim().replace(/\s+/g, ' ');
      const norm = shipHomeDvvcNorm(r.partner_name);
      if (!norm) { unassigned += c; continue; }
      if (!groups.has(norm)) groups.set(norm, { count: 0, success: 0, cod: 0, shippingFee: 0, partnerFee: 0, variants: new Map() });
      const g = groups.get(norm);
      g.count += c; g.success += Number(r.success) || 0;
      g.cod += Number(r.cod) || 0; g.shippingFee += Number(r.shipping_fee) || 0; g.partnerFee += Number(r.partner_fee) || 0;
      g.variants.set(disp, (g.variants.get(disp) || 0) + c);
    }
    const pctOf = n => total > 0 ? Math.round(n * 1000 / total) / 10 : 0;
    const SELF_ORD = { 'ship vitot': 0, 'ship nội thành': 1 };
    const rows = [...groups.entries()].map(([norm, g]) => {
      let name;
      if (norm === 'ship vitot') name = 'SHIP VITOT';
      else if (norm === 'ship nội thành') name = 'SHIP NỘI THÀNH';
      else name = [...g.variants.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))[0][0];
      return { key: norm, name, count: g.count, success: g.success, cod: g.cod, shippingFee: g.shippingFee, partnerFee: g.partnerFee, diff: g.shippingFee - g.partnerFee, pct: pctOf(g.count), ord: (norm in SELF_ORD) ? SELF_ORD[norm] : 9 };
    }).sort((a, b) => a.ord - b.ord || b.count - a.count || a.name.localeCompare(b.name, 'vi'));
    for (const r of rows) delete r.ord;
    if (unassigned > 0) {
      const u = raw.filter(r => !shipHomeDvvcNorm(r.partner_name));
      rows.push({ key: '', name: 'Chưa gán ĐVVC', count: unassigned,
        success: u.reduce((a, r) => a + (Number(r.success) || 0), 0),
        cod: u.reduce((a, r) => a + (Number(r.cod) || 0), 0),
        shippingFee: u.reduce((a, r) => a + (Number(r.shipping_fee) || 0), 0),
        partnerFee: u.reduce((a, r) => a + (Number(r.partner_fee) || 0), 0),
        diff: u.reduce((a, r) => a + (Number(r.shipping_fee) || 0) - (Number(r.partner_fee) || 0), 0),
        pct: pctOf(unassigned), unassigned: true });
    }
    return send(res, 200, { ok: true, dbReady: true, from: range.from, to: range.to, basis: 'pos-created-date', total, success: successTotal, cod: codTotal, shippingFee: shipFeeTotal, partnerFee: feeTotal, diff: shipFeeTotal - feeTotal, withPartner: total - unassigned, unassigned, rows, posSync: posSync184 }, { etag: true });
  }

async function thunganApiShipHomeDvvcOrdersGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, POS_STATUS_LABELS, dbQuery, fetchShipPosOrderById, mergeShipCardInfo, needFeature, posSyncKickOrdersBackground, send, shipHistNum, shipHomeDvvcNorm, shipLocal119, shipPoolReaderKey, shipPosKeyOf, shipStatsRange, storedPhoneInfo } = deps;

    if (!needFeature(req, res, 'ship-history')) return;
    const range = shipStatsRange(url, { defaultToday: true });
    if (!range) return send(res, 400, { error: 'Khoảng ngày không hợp lệ (cần từ ngày ≤ đến ngày, dạng YYYY-MM-DD).' });
    const rawKey = url.searchParams.get('partner');
    if (rawKey === null) return send(res, 400, { error: 'Thiếu khoá nhóm ĐVVC (tham số partner).' });
    const want = rawKey === '__none' ? '' : shipHomeDvvcNorm(rawKey);
    /* v172: chi tiết có Ghi chú nội bộ POS — kỳ gồm hôm nay mà
       đồng bộ đơn chưa chạy sau khi máy chủ lên bản này (hoặc quá
       15 phút) thì đồng bộ ngay để internal_note có dữ liệu thật. */
    const posSync184 = posSyncKickOrdersBackground(range.to, 15 * 60000); /* v184: chi tiết trả ngay, POS nền */
    let all;
    try {
      all = [...shipLocal119.stats.values()].filter(r =>
        r.stat_date >= range.from && r.stat_date <= range.to && !r.is_marketplace
        && [3,16,5,15,6].includes(Number(r.status)));
    } catch (e) { console.error('[ship-home/dvvc/orders] đọc ship_stats_orders lỗi:', e.message); return send(res, 500, { error: 'Không đọc được chi tiết đơn theo ĐVVC: ' + e.message }); }
    const rows = all
      .filter(r => shipHomeDvvcNorm(r.partner_name) === want)
      .sort((a, b) => String(b.stat_date || '').localeCompare(String(a.stat_date || '')) || String(b.status_at || '').localeCompare(String(a.status_at || '')) || String(b.pos_order_id || '').localeCompare(String(a.pos_order_id || '')));
    /* Ghép khách: pos_received_orders trước, đơn nào chưa có thì
       tra tiếp ship_order_history (dòng mới nhất của đơn). Lỗi đọc
       bảng ghép → để trống, client hiện "—", không hỏng chi tiết. */
    const custById = new Map();
    const ids = [...new Set(rows.map(r => String(r.pos_order_id)))];
    if (ids.length) {
      try {
        for (let i = 0; i < ids.length; i += 400) {
          const part = ids.slice(i, i + 400);
          const ph = part.map((_, j) => '$' + (j + 1)).join(',');
          const rec = (await dbQuery(`SELECT pos_order_id, customer_name, customer_phone FROM pos_received_orders WHERE pos_order_id IN (${ph})`, part)).rows;
          for (const r of rec) {
            const k = String(r.pos_order_id);
            const info = storedPhoneInfo(r.customer_phone);
            const prev = custById.get(k);
            if (!prev) custById.set(k, { name: String(r.customer_name || ''), phone: info.phone, phoneStatus: info.phoneStatus });
            else { if (!prev.name && r.customer_name) prev.name = String(r.customer_name); if (!prev.phone && info.phone) { prev.phone = info.phone; prev.phoneStatus = 'full'; } else if (prev.phoneStatus !== 'full' && info.phoneStatus === 'masked') prev.phoneStatus = 'masked'; }
          }
        }
        const missingNums = ids.filter(id => !custById.has(id) || !custById.get(id).phone).map(id => Number(id)).filter(n => Number.isFinite(n));
        {
          const hist = shipLocal119.history.filter(r => missingNums.includes(Number(r.pos_order_id)))
            .sort((a,b)=>Number(b.id)-Number(a.id));
          for (const r of hist) {
            const k = String(r.pos_order_id);
            const info = storedPhoneInfo(r.customer_phone);
            const prev = custById.get(k);
            if (!prev) custById.set(k, { name: String(r.customer_name || ''), phone: info.phone, phoneStatus: info.phoneStatus });
            else { if (!prev.name && r.customer_name) prev.name = String(r.customer_name); if (!prev.phone && info.phone) { prev.phone = info.phone; prev.phoneStatus = 'full'; } else if (prev.phoneStatus !== 'full' && info.phoneStatus === 'masked') prev.phoneStatus = 'masked'; }
          }
        }
      } catch (e) { console.error('[ship-home/dvvc/orders] ghép thông tin khách lỗi:', e.message); }
    }
    /* v177: Đối soát thiếu SĐT hoặc SĐT đã lưu bị che sao thì đọc
       chi tiết POS bằng key đồng bộ + key ship của đơn, ưu tiên số
       đầy đủ; cả hai key đều bị POS che thì phoneStatus='masked'
       để giao diện báo rõ quyền cần cấp, không bịa số. Trần 30
       đơn/lượt, lô 5 song song như Vận đơn. */
    try {
      const needRows = rows.filter(r => { const c = custById.get(String(r.pos_order_id)); return !c || !c.phone; }).slice(0, 30);
      const syncKey177 = shipPoolReaderKey(); /* v56 chỉ đọc */
      /* v184: bù SĐT song song 10 đơn + ngân sách chờ 4 giây —
         POS chậm thì trả chi tiết ngay với số đã có, không treo màn. */
      const enrich184 = (async () => {
      for (let i = 0; i < needRows.length; i += 10) {
        await Promise.all(needRows.slice(i, i + 10).map(async r => {
          const shopId177 = Number(r.shop_id) || POS_SHOP_VITOT;
          const keys177 = [...new Set([syncKey177, r.claimed_ship_id ? shipPosKeyOf(r.claimed_ship_id) : ''].filter(Boolean))];
          let best177 = null;
          for (const k177 of keys177) {
            try { const card177 = await fetchShipPosOrderById(k177, shopId177, Number(r.pos_order_id)); if (card177) { if (!best177) best177 = card177; else mergeShipCardInfo(best177, card177); if (best177.phone) break; } } catch {}
          }
          if (!best177) return;
          const kk = String(r.pos_order_id);
          const prev177 = custById.get(kk) || { name: '', phone: '', phoneStatus: 'missing' };
          if (!prev177.name && best177.customer) prev177.name = best177.customer;
          if (best177.phone) { prev177.phone = best177.phone; prev177.phoneStatus = 'full'; }
          else if (best177.phoneStatus === 'masked') prev177.phoneStatus = 'masked';
          custById.set(kk, prev177);
        }));
      }
      })();
      await Promise.race([enrich184, new Promise(r => setTimeout(r, 4000))]);
    } catch (e) { console.error('[ship-home/dvvc/orders] bù SĐT POS lỗi:', e.message); }
    const RESULT_LABELS = { 3: 'Đã nhận', 16: 'Đã thu tiền', 5: 'Hoàn', 15: 'Hoàn 1 phần', 6: 'Hủy' };
    let totalCod = 0, totalShippingFee = 0, totalPartnerFee = 0;
    const pub = rows.map(r => {
      const cod = shipHistNum(r.cod), sf = shipHistNum(r.shipping_fee), pf = shipHistNum(r.partner_fee);
      if (Number(r.status) === 3 || Number(r.status) === 16) {
        if (cod !== null) totalCod += cod;
        if (sf !== null) totalShippingFee += sf;
        if (pf !== null) totalPartnerFee += pf;
      }
      const st = Number(r.status) || 0;
      const c = custById.get(String(r.pos_order_id));
      return {
        orderId: String(r.pos_order_id), status: st,
        statusLabel: RESULT_LABELS[st] || POS_STATUS_LABELS[st] || '',
        statDate: String(r.stat_date || ''),
        cod, shippingFee: sf, partnerFee: pf, diff: (sf !== null && pf !== null) ? sf - pf : null,
        customer: c ? c.name : '', phone: c ? c.phone : '', phoneStatus: c ? (c.phoneStatus || (c.phone ? 'full' : 'missing')) : 'missing', internalNote: String(r.internal_note || '')
      };
    });
    return send(res, 200, { ok: true, dbReady: true, from: range.from, to: range.to, partner: rawKey, rows: pub, total: pub.length, totalCod, totalShippingFee, totalPartnerFee, totalDiff: totalShippingFee - totalPartnerFee, posSync: posSync184 }, { etag: true });
  }

function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => thunganEmergencyApiEmergencyCodGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => thunganEmergencyApiEmergencyCodConfirmPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[2], handle: ctx => thunganApiShipHomeDvvcGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[3], handle: ctx => thunganApiShipHomeDvvcOrdersGetHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, thunganEmergencyApiEmergencyCodGetHandler, thunganEmergencyApiEmergencyCodConfirmPostHandler, thunganApiShipHomeDvvcGetHandler, thunganApiShipHomeDvvcOrdersGetHandler };

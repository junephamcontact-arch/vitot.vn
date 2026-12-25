'use strict';
const { numVN } = require('../../shared/number');
/* Sale domain thuần: chương trình khuyến mãi, trích nguyên văn v120. */
function promoStatusOf(r, today) {
  if (String(r.ended_at_text || '')) return 'ended';
  if (String(r.ends_on || '') && String(r.ends_on) < today) return 'ended';
  return 'active';
}
function promoPub(r, today) {
  const regular = Number(r.price_regular) || 0, promo = Number(r.price_promo) || 0;
  const status = promoStatusOf(r, today);
  return {
    id: Number(r.id), source: 'promo', legacyId: '',
    programName: String(r.program_name || ''), productName: String(r.product_name || ''),
    priceRegular: regular, pricePromo: promo,
    discountPct: regular > 0 && promo > 0 && promo < regular ? Math.round((1 - promo / regular) * 100) : 0,
    photoFileId: String(r.photo_file_id || ''), photoUrl: String(r.photo_url || ''),
    startsOn: String(r.starts_on || ''), endsOn: String(r.ends_on || ''),
    note: String(r.note || ''),
    status, statusLabel: status === 'active' ? 'Đang hoạt động' : 'Đã kết thúc',
    endedEarly: !!String(r.ended_at_text || ''), endedAt: String(r.ended_at_text || ''), endedBy: String(r.ended_by || ''),
    createdBy: String(r.created_by || ''), createdAt: String(r.created_at_text || ''),
    updatedBy: String(r.updated_by || ''), updatedAt: String(r.updated_at_text || '')
  };
}
/* Chương trình CŨ (tên/điều kiện/ngày, trước v3.66) hiện chung danh
   sách Chương trình Sale: tên → Tên sản phẩm, điều kiện → Ghi chú,
   chưa có giá/ảnh thì để trống (không bịa số), off/quá hạn → Đã kết
   thúc. Sửa + lưu một chương trình cũ sẽ chuyển nó sang bản ghi đầy
   đủ trường; kết thúc/xóa mềm ghi ngay trên bản ghi cũ, không mất. */
function legacyProgramPub(r, today) {
  const startsOn = String(r.from || ''), endsOn = String(r.to || '');
  const status = (r.off || (endsOn && endsOn < today)) ? 'ended' : 'active';
  return {
    id: 'legacy:' + String(r.id || ''), source: 'legacy', legacyId: String(r.id || ''),
    programName: String(r.name || ''), productName: '', priceRegular: 0, pricePromo: 0, discountPct: 0,
    photoFileId: String(r.photoFileId || ''), photoUrl: String(r.photoUrl || ''),
    startsOn, endsOn, note: String(r.condition || r.note || ''),
    status, statusLabel: status === 'active' ? 'Đang hoạt động' : 'Đã kết thúc',
    endedEarly: !!r.off, endedAt: String(r.endedAt || ''), endedBy: String(r.endedBy || ''),
    createdBy: String(r.by || ''), createdAt: String(r.at || ''),
    updatedBy: String(r.updatedBy || ''), updatedAt: String(r.updatedAt || '')
  };
}

/* Đợt 04 Sale: báo cáo/KPI/lịch thuần trích nguyên văn legacy. */
function saleReportDateNorm(v) {
  const s = String(v || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
  m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  return s;
}
function saleReportNorm(r) {
  const x = r || {};
  const num = v => { const n = typeof v === 'number' ? v : numVN(v); return Number.isFinite(n) ? n : 0; };
  return {
    date: saleReportDateNorm(x.date), name: String(x.name || '').trim(), dept: String(x.dept || '').trim(),
    orders: num(x.orders), leads: num(x.leads), newOrders: num(x.newOrders),
    oldMsgs: num(x.oldMsgs), oldOrders: num(x.oldOrders), revenue: num(x.revenue),
    at: String(x.at || '').trim(), updatedAt: String(x.updatedAt || '').trim(),
    updatedBy: String(x.updatedBy || '').trim(), note: String(x.note || '').trim()
  };
}
function saleReportComparable(r) { return saleReportNorm(r); }
function saleAggReports(list) {
  const months = {}; const total = { count: 0, revenue: 0, orders: 0, leads: 0 };
  for (const r of list || []) {
    const mk = String(r.date || '').slice(0, 7) || '(trống)';
    const m = months[mk] || (months[mk] = { count: 0, revenue: 0, orders: 0, leads: 0 });
    const rev = Number(r.revenue) || 0, ord = Number(r.orders) || 0, lead = Number(r.leads) || 0;
    m.count++; m.revenue += rev; m.orders += ord; m.leads += lead;
    total.count++; total.revenue += rev; total.orders += ord; total.leads += lead;
  }
  return { months, total };
}
function saleAggErrors(list) {
  const months = {}; const total = { count: 0, fine: 0, paid: 0, unpaid: 0 };
  for (const r of list || []) {
    const mk = String(r.date || '').slice(0, 7) || '(trống)';
    const m = months[mk] || (months[mk] = { count: 0, fine: 0, paid: 0, unpaid: 0 });
    const f = Number(r.fine) || 0;
    m.count++; m.fine += f; if (r.paid) m.paid++; else m.unpaid++;
    total.count++; total.fine += f; if (r.paid) total.paid++; else total.unpaid++;
  }
  return { months, total };
}
function saleAggAttitude(list) {
  const months = {}; const total = { count: 0 };
  for (const r of list || []) {
    const mk = String(r.month || '') || '(trống)';
    const m = months[mk] || (months[mk] = { count: 0 });
    m.count++; total.count++;
  }
  return { months, total };
}
function saleAggPlans(plans) {
  const months = {}; const total = { rows: 0, kpiDT: 0, lockedMonths: 0 };
  for (const mk of Object.keys(plans || {})) {
    const p = plans[mk] || {}; const rows = p.rows || [];
    const kpiDT = rows.reduce((a, r) => a + (Number(r.kpiDT) || 0), 0);
    months[mk] = { rows: rows.length, kpiDT, locked: p.locked ? 1 : 0, oldCloseStd: (p.params && p.params.oldCloseStd != null) ? Number(p.params.oldCloseStd) : null };
    total.rows += rows.length; total.kpiDT += kpiDT; total.lockedMonths += p.locked ? 1 : 0;
  }
  return { months, total };
}
function saleAggOldCust(list) {
  const months = {}; const total = { days: 0, returned: 0, closed: 0 };
  for (const r of list || []) {
    const mk = String(r.date || '').slice(0, 7) || '(trống)';
    const m = months[mk] || (months[mk] = { days: 0, returned: 0, closed: 0 });
    const ret = Number(r.returned) || 0, cl = Number(r.closed) || 0;
    m.days++; m.returned += ret; m.closed += cl;
    total.days++; total.returned += ret; total.closed += cl;
  }
  return { months, total };
}
function saleAggFor(key, data) {
  if (key === 'reports') return saleAggReports(data);
  if (key === 'errors') return saleAggErrors(data);
  if (key === 'attitude') return saleAggAttitude(data);
  if (key === 'kpiPlan') return saleAggPlans(data);
  return saleAggOldCust(data);
}
function saleCountFor(key, data) {
  if (key === 'kpiPlan') return Object.values(data || {}).reduce((a, p) => a + ((p.rows || []).length), 0);
  return (data || []).length;
}
function saleMirrorEmpty(key, data) {
  if (key === 'kpiPlan') return !data || !Object.values(data).some(p => (p.rows || []).length);
  return !Array.isArray(data) || !data.length;
}
function saleKpiSpotCheck(plans, reports) {
  const out = {};
  for (const mk of Object.keys(plans || {}).sort()) {
    const p = plans[mk] || {};
    out[mk] = (p.rows || []).map(row => {
      const rev = (reports || []).filter(r => r.name === row.name && String(r.date || '').slice(0, 7) === mk).reduce((a, r) => a + (Number(r.revenue) || 0), 0);
      return { name: row.name, baseRev: Number(row.baseRev) || 0, kpiDT: Number(row.kpiDT) || 0, revenue: rev, pctDT: row.kpiDT > 0 ? Math.round(rev / row.kpiDT * 1000) / 10 : 0 };
    });
  }
  return out;
}
function saleScheduleParts(rec) {
  const m = String((rec || {}).shift || '').trim().match(/^(\d{4}-\d{2}-\d{2}):\s*(P|Đ|S|C|Xoá|Xóa)$/);
  return m ? { date: m[1], code: m[2] } : { date: '', code: '' };
}
module.exports = { promoStatusOf, promoPub, legacyProgramPub , saleReportDateNorm, saleReportNorm, saleReportComparable, saleAggReports, saleAggErrors, saleAggAttitude, saleAggPlans, saleAggOldCust, saleAggFor, saleCountFor, saleMirrorEmpty, saleKpiSpotCheck, saleScheduleParts };

'use strict';
/* Kho domain thuần: định dạng kg phiếu cân, trích nguyên văn v120. */
const weighIsKgUnit = u => /^(kg|kilogram|kilograms)$/i.test(String(u||'').trim());
const WEIGH_NOTE_MAX = 240;
function weighCleanNote(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
const weighFmtKg = v => v == null || !Number.isFinite(Number(v)) ? '—'
  : Number(v).toLocaleString('vi-VN', { maximumFractionDigits: 3 });
const weighSignedKg = v => (Number(v) > 0 ? '+' : '') + weighFmtKg(v);

/* Đợt 07 Kho: domain thuần trích nguyên văn legacy. */
const round3 = n => Math.round(n * 1000) / 1000;
const normUnitKey = u => String(u || '').trim().replace(/\s+/g, ' ').toLowerCase();
function khoProposalPub(r) {
  return {
    id: Number(r.id),
    productCode: String(r.product_code || ''), sampleCode: String(r.sample_code || ''),
    productName: String(r.product_name || ''), sku: String(r.sku || ''),
    qty: r.qty == null ? null : Number(r.qty), unit: String(r.unit || ''),
    expectedDate: String(r.expected_date || ''), supplier: String(r.supplier || ''), note: String(r.note || ''),
    status: String(r.status || 'pending'),
    createdBy: String(r.created_by || ''), createdAt: String(r.created_at_text || ''),
    decidedBy: String(r.decided_by || ''), decidedAt: String(r.decided_at_text || ''), decisionNote: String(r.decision_note || '')
  };
}
function weighNoteOf(l) {
  return weighCleanNote(l && (l.sale_note != null ? l.sale_note : (l.saleNote != null ? l.saleNote : l.note)));
}
function weighRequestedText(l) {
  const req = l && l.requested_qty != null ? Number(l.requested_qty) : null;
  const note = weighNoteOf(l);
  const parts = [];
  if (note) parts.push(`Note: ${note}`);
  if (req != null) parts.push(`Cần cân: ${weighFmtKg(req)} Kg`);
  return parts.join(' · ') || 'cân theo Kg';
}
function weighActualDiffText(l, actualQty) {
  const req = l && l.requested_qty != null ? Number(l.requested_qty) : null;
  const actual = actualQty != null ? Number(actualQty) : (l && l.qty != null ? Number(l.qty) : null);
  if (actual == null || !Number.isFinite(actual)) return weighRequestedText(l);
  const note = weighNoteOf(l);
  const parts = [];
  if (note) parts.push(`Note: ${note}`);
  if (req != null) parts.push(`Cần cân ${weighFmtKg(req)} Kg`);
  parts.push(`Cân thực tế ${weighFmtKg(actual)} Kg`);
  if (req != null) parts.push(`Chênh lệch ${weighSignedKg(round3(actual - req))} Kg`);
  return parts.join(' · ');
}
function khoCatalogKeyOf(r) {
  const g = i => String(r && r[i] != null ? r[i] : '').trim();
  return [g(0), g(2), g(4), g(3), g(6)].join('|');
}
function khoCatalogHashOf(r) {
  /* v2.221226.5: loại synced_at_text (cột 10, mốc giờ đồng bộ đổi
     mỗi lượt) khỏi hash — trước đây mọi dòng đều 'đổi' mỗi lượt
     đồng bộ nên upsert lại toàn bộ danh mục. Chỉ đổi thật
     (tên/mã/giá tồn/trạng thái/ĐVT...) mới ghi. Lượt đồng bộ đầu
     sau bản này hash cũ không khớp nên ghi lại một lượt, từ lượt
     sau dòng không đổi được giữ nguyên. */
  const cells = (r || []).map(c => String(c == null ? '' : c));
  cells[10] = '';
  return require('crypto').createHash('sha256').update(JSON.stringify(cells)).digest('hex');
}
function khoThresholdOf(thMap, unit) {
  const k = normUnitKey(unit);
  if (thMap.has(k)) return thMap.get(k);
  if (k === 'kg' && thMap.has('khối lượng')) return thMap.get('khối lượng');
  if (k === 'khối lượng' && thMap.has('kg')) return thMap.get('kg');
  return null;
}
function khoInventoryCounts(rows) {
  return { all: rows.length,
    available: rows.filter(r => Number(r.posStock != null ? r.posStock : r.stock) > 0).length,
    out: rows.filter(r => r.outStock).length,
    low: rows.filter(r => r.lowStock).length,
    lowStock: rows.filter(r => r.lowStock).length,
    mismatch: rows.filter(r => r.mismatch).length,
    stockAlerts: rows.filter(r => r.stockAlert).length };
}
function khoSlipQty(s) { return (s.lines || []).reduce((a, l) => a + (l.voided ? 0 : (Number(l.qty) || 0)), 0); }
function khoGroupRows(slips, keyFn, qtyFn) {
  const m = new Map();
  for (const s of slips) {
    const k = keyFn(s) || '—';
    if (!m.has(k)) m.set(k, { key: k, slips: 0, qty: 0 });
    const g = m.get(k); g.slips++; g.qty += qtyFn(s);
  }
  return [...m.values()].sort((a, b) => b.qty - a.qty || String(a.key).localeCompare(String(b.key), 'vi'));
}
function khoSlipsSummary(type, slips) {
  if (type === 'check') {
    let totalLines = 0, diffLines = 0;
    const byProd = new Map();
    for (const s of slips) for (const l of s.lines || []) {
      totalLines++;
      const v = Number(l.variance) || 0;
      if (v !== 0) {
        diffLines++;
        const k = l.name || '—';
        if (!byProd.has(k)) byProd.set(k, { name: k, lines: 0, absVar: 0 });
        const g = byProd.get(k); g.lines++; g.absVar += Math.abs(v);
      }
    }
    const topDiff = [...byProd.values()].sort((a, b) => b.absVar - a.absVar)[0] || null;
    return { count: slips.length, totalLines, diffLines, topDiff };
  }
  if (type === 'process') {
    const agg = s => (s.lines || []).reduce((a, l) => {
      const inp = Number(l.inputQty) || 0, dis = Number(l.discard) || 0;
      const fin = l.v2 ? (Number(l.finishedQty) || 0) : (Number(l.usable) || 0);
      const left = Number(l.leftover) || 0;
      const loss = l.v2 ? (l.loss == null ? 0 : Number(l.loss) || 0) : (inp - (Number(l.usable) || 0) - dis);
      return { inp: a.inp + inp, use: a.use + fin, dis: a.dis + dis, left: a.left + left, loss: a.loss + loss };
    }, { inp: 0, use: 0, dis: 0, left: 0, loss: 0 });
    const per = slips.map(s => { const a = agg(s); return { s, ...a, lossPct: a.inp ? a.loss / a.inp * 100 : null }; });
    const totals = per.reduce((a, x) => ({ inp: a.inp + x.inp, use: a.use + x.use, dis: a.dis + x.dis, left: a.left + x.left, loss: a.loss + x.loss }), { inp: 0, use: 0, dis: 0, left: 0, loss: 0 });
    const withPct = per.filter(x => x.lossPct != null);
    const avgLossPct = withPct.length ? withPct.reduce((a, x) => a + x.lossPct, 0) / withPct.length : null;
    const warn = withPct.filter(x => avgLossPct != null && x.lossPct > avgLossPct)
      .map(x => ({ code: x.s.code, creatorName: x.s.creatorName, createdAt: x.s.createdAt, lossPct: x.lossPct }));
    const byStaffMap = new Map();
    for (const x of per) {
      const k = x.s.creatorName || '—';
      if (!byStaffMap.has(k)) byStaffMap.set(k, { key: k, batches: 0, inp: 0, use: 0, loss: 0 });
      const g = byStaffMap.get(k); g.batches++; g.inp += x.inp; g.use += x.use; g.loss += x.loss;
    }
    const byStaff = [...byStaffMap.values()].sort((a, b) => b.inp - a.inp);
    return { count: slips.length, totals, avgLossPct, warn, byStaff };
  }
  if (type === 'recon') return { count: slips.length, totalLines: slips.reduce((a, s) => a + (s.lines || []).length, 0) };
  const totalQty = slips.reduce((a, s) => a + khoSlipQty(s), 0);
  const byDay = khoGroupRows(slips, s => s.dateKey, khoSlipQty).sort((a, b) => String(b.key).localeCompare(String(a.key)));
  const byStaff = khoGroupRows(slips, s => s.creatorName, khoSlipQty);
  if (type === 'in') return { count: slips.length, totalQty, byDay, byStaff, bySupplier: khoGroupRows(slips, s => s.supplier, khoSlipQty) };
  if (type === 'out') return { count: slips.length, totalQty, byDay, byStaff, byCategory: khoGroupRows(slips, s => s.exportType, khoSlipQty) };
  return { count: slips.length, totalQty };
}
module.exports = { weighIsKgUnit, WEIGH_NOTE_MAX, weighCleanNote, weighFmtKg, weighSignedKg , normUnitKey, khoProposalPub, weighNoteOf, weighRequestedText, weighActualDiffText, khoCatalogKeyOf, khoCatalogHashOf, khoThresholdOf, khoInventoryCounts, khoSlipQty, khoGroupRows, khoSlipsSummary };

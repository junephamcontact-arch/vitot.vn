'use strict';
/* Module Admin — domain thuần đợt 01 (Backend Roadmap).
   Trích nguyên văn logic dashboard Admin từ legacy: không đổi API,
   database, giao diện, chức năng. Handler/settings/connections còn legacy. */
function adminTodayStatusRows(statsRows, tk, poolCount, labels) {
  const counts = new Map();
  for (const r of statsRows || [])
    if (r.stat_date === tk && [3,16,5,15,6].includes(Number(r.status)))
      counts.set(Number(r.status), (counts.get(Number(r.status)) || 0) + 1);
  const order = [9, 3, 16, 15, 5, 6];
  const out = [];
  for (const st of order) {
    if (st === 9) { if (poolCount === null || poolCount === undefined) continue; out.push({ status: 9, label: labels[9], count: poolCount }); continue; }
    out.push({ status: st, label: labels[st] || String(st), count: counts.get(st) || 0 });
  }
  return out;
}
function adminOnlineCountsFrom(staff, onlineIds) {
  const active = (staff || []).filter(s => s.active);
  return { online: active.filter(s => onlineIds.has(s.id)).length, total: active.length };
}
function adminAttentionItems(extras, pool, qStats) {
  const out = [];
  const sale = (extras && extras.sale) || {}, kho = (extras && extras.kho) || {};
  const poolCount = pool ? pool.count : null, poolOldestHours = pool ? pool.oldestHours : null;
  /* .64: MỌI text mô tả attention do server build phải format như
     client — tiền vi-VN (dấu chấm phân cách nghìn + đ), số giờ thập
     phân dùng dấu phẩy (4,5 giờ). Trước đây dòng COD tồn đọng in thô
     "tổng 136387306đ" và dòng đơn chờ in "4.5 giờ" (ảnh June 14:14
     09/12/2026). */
  const fmtAttnMoney = n => (Number(n) || 0).toLocaleString('vi-VN') + 'đ';
  const fmtAttnHours = n => String(n).replace('.', ',');
  /* (a) tồn âm sổ kho thật */
  if (kho.negStock > 0) out.push({ icon: 'box', tone: 'warn', title: `${kho.negStock} mặt hàng tồn âm`, desc: 'Sổ kho thật đang có mặt hàng âm — cần kiểm tra phiếu nhập/xuất.', actionLabel: 'Xem Kho', view: 'kho-home', kind: 'go', data: { count: kho.negStock } });
  /* (b) đơn chờ chuyển hàng lâu */
  if (poolCount > 0 && poolOldestHours !== null && poolOldestHours !== undefined && poolOldestHours >= 4) out.push({ icon: 'truck', tone: 'warn', title: 'Đơn chờ chuyển hàng đã lâu', desc: `Đơn cũ nhất đã chờ ${fmtAttnHours(poolOldestHours)} giờ · tổng ${poolCount} đơn trong hồ.`, actionLabel: 'Xem Đơn hàng', view: 'orders', kind: 'go', data: { poolCount, oldestHours: poolOldestHours } });
  /* (c) COD chưa thu tồn đọng */
  if (qStats && qStats.queueCod > 0) out.push({ icon: 'wallet', tone: 'warn', title: 'COD chưa thu tồn đọng', desc: `${qStats.queueCod} đơn đã giao chưa thu tiền · tổng ${fmtAttnMoney(qStats.queueCodSum)}.`, actionLabel: 'Xem Giao hàng', view: 'ship-home', kind: 'go', data: { count: qStats.queueCod, sum: qStats.queueCodSum } });
  /* (d) Sale chưa nộp báo cáo */
  const missingSale = (Number(sale.saleStaff) || 0) - (Number(sale.reportersToday) || 0);
  if (missingSale > 0) out.push({ icon: 'chart', tone: 'warn', title: `${missingSale} Sale chưa nộp báo cáo`, desc: `Đã nộp ${sale.reportersToday || 0}/${sale.saleStaff || 0} báo cáo hôm nay.`, actionLabel: 'Nhắc Sale', view: 'sale-home', kind: 'remind', data: { missing: missingSale, reportersToday: sale.reportersToday || 0, saleStaff: sale.saleStaff || 0 } });
  /* (f) .76: đơn ship chờ ghi POS quá ngưỡng cảnh báo (2 giờ) —
     sự cố cầu nối POS kéo dài không trôi qua lặng lẽ; số COD kèm
     theo là tạm tính từ sổ app. */
  const pq = (extras && extras.posQueue) || null;
  if (pq && pq.pending > 0 && pq.oldestAgeMin >= 120) out.push({ icon: 'truck', tone: 'warn', title: `${pq.pending} đơn chờ ghi POS quá lâu`, desc: `Đơn cũ nhất #${pq.oldestOrderId} đã chờ khoảng ${fmtAttnHours(Math.round(pq.oldestAgeMin / 60 * 10) / 10)} giờ · COD tạm tính ${fmtAttnMoney(pq.pendingCod)}. Vận đơn đối soát/bổ sung tay ở màn Vận đơn.`, actionLabel: 'Xem Vận đơn', view: 'vandon-overview', kind: 'go', data: { pending: pq.pending, oldestAgeMin: pq.oldestAgeMin, conflicts: pq.conflicts || 0 } });
  /* (e) lệch đối chiếu POS */
  if (kho.cmpMismatch > 0) out.push({ icon: 'scale', tone: 'warn', title: `${kho.cmpMismatch} mặt hàng lệch đối chiếu POS`, desc: `Lệch trên tổng ${kho.cmpTotal || 0} mặt hàng đối chiếu.`, actionLabel: 'Xem Kho', view: 'kho-home', kind: 'go', data: { mismatch: kho.cmpMismatch, total: kho.cmpTotal || 0 } });
  return out;
}
module.exports = { adminTodayStatusRows, adminOnlineCountsFrom, adminAttentionItems };

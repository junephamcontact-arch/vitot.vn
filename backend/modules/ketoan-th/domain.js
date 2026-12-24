'use strict';
/* Module Kế toán tổng hợp — domain thuần đợt 12 (Backend Roadmap).
   Read-model tổng hợp FOOD+STORE 1+Shopee, doanh thu trường revenue,
   tỉ trọng theo kỳ; không tạo nguồn số thứ hai, handler còn legacy. */
const { POS_ST_RECEIVED, POS_ST_PAID } = require('../../integrations/pos/contract');
const round3 = n => Math.round(n * 1000) / 1000;
function createKetoanthDomain({ warehouseEntries }) {
function warehouseSummary(entries) {
  const list = entries || warehouseEntries();
  let totalQty = 0, productCount = 0;
  for (const e of list) if (e.stock > 0) { totalQty += e.stock; productCount++; }
  return { totalQty: round3(totalQty), productCount };
}
  return { warehouseSummary };
}
function hrmPayrollTotals(lines) {
  const t = { people:lines.length, workDays:0, paidDays:0, gross:0, net:0,
    deductionTotal:0, bonus:0, attendanceBonus:0, overtimeAmount:0,
    allowanceTotal:0, employerCost:0, insuranceEmployee:0, insuranceEmployer:0 };
  for (const l of lines) {
    t.workDays += Number(l.workDays) || 0; t.paidDays += Number(l.paidDays) || 0;
    t.gross += Number(l.gross) || 0; t.net += Number(l.net) || 0;
    t.deductionTotal += Number(l.deductionTotal) || 0;
    t.bonus += Number(l.bonus) || 0;
    t.attendanceBonus += Number(l.attendanceBonus) || 0;
    t.overtimeAmount += Number(l.overtimeAmount) || 0;
    t.allowanceTotal += Number(l.allowanceTotal) || 0 + (Number(l.itemAllowance) || 0);
    t.employerCost += Number(l.employerCost) || 0;
    t.insuranceEmployee += Number(l.insuranceEmployee) || 0;
    t.insuranceEmployer += Number(l.insuranceEmployer) || 0;
  }
  for (const k of Object.keys(t)) if (k !== 'people') t[k] = Math.round(t[k] * 100) / 100;
  return t;
}
function hrmPayrollReconcile(lines, storedTotals) {
  const totals = hrmPayrollTotals(lines);
  const errors = [], warnings = [];
  if (!lines.length) errors.push('Chưa có dòng lương nào');
  const seen = new Set();
  for (const l of lines) {
    if (seen.has(String(l.staffId))) errors.push('Trùng dòng lương: ' + l.name);
    seen.add(String(l.staffId));
    if (!(Number(l.baseSalary) > 0)) warnings.push(l.name + ': chưa có lương cơ bản đã duyệt');
    if (Number(l.net) < 0) warnings.push(l.name + ': thực lĩnh âm ' + l.net);
    for (const w of (l.warnings || [])) warnings.push(l.name + ': ' + w);
  }
  if (storedTotals) {
    for (const k of ['gross','net','employerCost'])
      if (Math.abs((Number(storedTotals[k]) || 0) - totals[k]) > 1)
        errors.push('Tổng ' + k + ' lệch: lưu ' + storedTotals[k] + ', cộng dòng ' + totals[k]);
  }
  return { ok:!errors.length, errors, warnings:[...new Set(warnings)].slice(0,100), totals };
}
/* Chênh phí ship tháng: Σ(shipping_fee − partner_fee) đơn Đã nhận/Đã thu
   tiền mà cả hai phí đều có số; trích nguyên logic handler /api/admin/profit. */
function profitFeeDiff(rows, month) {
  const list = (rows || []).filter(r =>
    String(r.stat_date || '').startsWith(month)
    && [POS_ST_RECEIVED, POS_ST_PAID].includes(Number(r.status))
    && r.shipping_fee != null && r.partner_fee != null);
  if (!list.length) return null;
  let sum = 0;
  for (const r of list) sum += (Number(r.shipping_fee) || 0) - (Number(r.partner_fee) || 0);
  return { value: Math.round(sum), orders: list.length };
}
module.exports = { createKetoanthDomain, hrmPayrollTotals, hrmPayrollReconcile, profitFeeDiff };

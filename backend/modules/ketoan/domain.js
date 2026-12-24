'use strict';
/* Module Kế toán nội bộ — domain thuần đợt 11 (Backend Roadmap).
   Tính lương/BHXH từ cấu hình đã duyệt, thiếu cấu hình không tự điền số.
   Đối soát chỉ đọc, không tự sửa cho khớp; handler còn legacy. */
const { hrmClean, hrmNum, hrmInsuranceMoney } = require('../hcns/domain');
const HRM_PAYROLL_ITEM_KINDS = { bonus:'Thưởng', attendance_bonus:'Thưởng chuyên cần',
  allowance:'Phụ cấp kỳ', deduction:'Khấu trừ', advance:'Tạm ứng đã chi',
  penalty:'Phạt/trừ khác', other_income:'Thu nhập khác' };
const KETOAN_SHARED_KEY_WRITE = Object.freeze({
  ktDaily:['ketoan','ketoan-th'], ktShipPay:['ketoan','ketoan-th'],
  recon:['kho','thungan','ketoan','ketoan-th']
});
const KETOAN_SHARED_KEY_READ = Object.freeze({
  ktDaily:['ketoan','ketoan-th','thungan','admin','giamdoc','quantri'],
  ktShipPay:['ketoan','ketoan-th','admin','giamdoc','quantri'],
  recon:['kho','sale','thungan','ketoan','ketoan-th','admin','giamdoc','quantri']
});
function vhLocNormText(v) {
  return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}
function isAccountantU(u) {
  if (!u) return false;
  if (['ketoan', 'ketoanth', 'ketoannb'].includes(u.dept)) return true;
  return /ke toan/.test(vhLocNormText(String(u.role || '') + ' ' + String(u.boPhan || '')));
}
function hrmPayrollRound(v, step) {
  const n = Number(v) || 0, s = Number(step) || 1;
  return s > 1 ? Math.round(n / s) * s : Math.round(n);
}
function hrmPayrollCalcLine(input, cfg, insCfg) {
  const c = cfg || {}, warnings = [];
  const std = Number(c.standardWorkDays) || 0;
  const paidDays = (Number(input.workDays) || 0) + (Number(input.paidLeaveDays) || 0);
  const base = Number(input.baseSalary) || 0;
  if (!base) warnings.push('Chưa có lương cơ bản đã duyệt');
  if (!std) warnings.push('Chưa cấu hình ngày công chuẩn');
  const salaryAmount = std > 0 ? base * paidDays / std : 0;
  const allowances = (Array.isArray(input.allowances) ? input.allowances : [])
    .map(a => ({ name:hrmClean(a && a.name,80), amount:hrmNum(a && a.amount) }))
    .filter(a => a.name || a.amount);
  const allowanceTotal = allowances.reduce((s,a) => s + a.amount, 0);
  const items = Array.isArray(input.items) ? input.items : [];
  const sumKind = kinds => items.filter(x => kinds.includes(x.kind))
    .reduce((s,x) => s + (Number(x.amount) || 0), 0);
  let attendanceBonus = sumKind(['attendance_bonus']);
  const cfgBonus = c.attendanceBonusAmount == null ? null : Number(c.attendanceBonusAmount);
  const minDays = c.attendanceBonusMinDays == null ? null : Number(c.attendanceBonusMinDays);
  const maxLate = c.attendanceBonusMaxLate == null ? null : Number(c.attendanceBonusMaxLate);
  if (!attendanceBonus && cfgBonus != null && cfgBonus > 0
      && (minDays == null || paidDays >= minDays)
      && (maxLate == null || (Number(input.lateCount) || 0) <= maxLate)
      && !(Number(input.unpaidDays) > 0 && c.attendanceBonusRequireFull === true))
    attendanceBonus = cfgBonus;
  else if (!attendanceBonus && cfgBonus == null)
    warnings.push('Chưa cấu hình thưởng chuyên cần');
  const overtimeHours = Number(input.overtimeHours) || 0;
  const otRate = c.overtimeRate == null ? null : Number(c.overtimeRate);
  let overtimeAmount = 0;
  if (overtimeHours > 0) {
    if (otRate != null && std > 0 && base > 0)
      overtimeAmount = base / std / (Number(c.standardHoursPerDay) || 8) * otRate * overtimeHours;
    else warnings.push('Có tăng ca nhưng chưa cấu hình hệ số tăng ca/ngày công chuẩn');
  }
  const bonus = sumKind(['bonus','other_income']);
  const itemAllowance = sumKind(['allowance']);
  const deductions = items.filter(x => ['deduction','advance','penalty'].includes(x.kind))
    .map(x => ({ kind:x.kind, label:HRM_PAYROLL_ITEM_KINDS[x.kind] || x.kind,
      amount:Number(x.amount) || 0, reason:x.reason || '' }));
  const insBase = Number(input.insuranceBase) || 0;
  const ins = hrmInsuranceMoney(insBase, insCfg || {});
  if (insBase > 0 && ins.employeeAmount == null)
    warnings.push('Chưa cấu hình tỷ lệ BHXH nên chưa trừ BHXH');
  if (ins.employeeAmount) deductions.push({ kind:'insurance_employee',
    label:'BHXH người lao động', amount:ins.employeeAmount, reason:'' });
  const lateRate = c.lateDeductionPerMinute == null ? null : Number(c.lateDeductionPerMinute);
  const lateMinutes = Number(input.lateMinutes) || 0;
  if (lateMinutes > 0 && lateRate != null && lateRate > 0)
    deductions.push({ kind:'late', label:'Trừ đi muộn', amount:lateMinutes * lateRate, reason:'' });
  const deductionTotal = deductions.reduce((s,x) => s + x.amount, 0);
  const gross = salaryAmount + allowanceTotal + itemAllowance + bonus
    + attendanceBonus + overtimeAmount;
  const net = gross - deductionTotal;
  const employerInsurance = ins.employerAmount || 0;
  const step = Number(c.roundingStep) || 1;
  return { paidDays, salaryAmount:hrmPayrollRound(salaryAmount,step),
    allowances, allowanceTotal:hrmPayrollRound(allowanceTotal,step),
    itemAllowance:hrmPayrollRound(itemAllowance,step),
    bonus:hrmPayrollRound(bonus,step),
    attendanceBonus:hrmPayrollRound(attendanceBonus,step),
    overtimeHours, overtimeAmount:hrmPayrollRound(overtimeAmount,step),
    deductions:deductions.map(d => ({ ...d, amount:hrmPayrollRound(d.amount,step) })),
    deductionTotal:hrmPayrollRound(deductionTotal,step),
    insuranceEmployee:ins.employeeAmount, insuranceEmployer:ins.employerAmount,
    gross:hrmPayrollRound(gross,step), net:hrmPayrollRound(net,step),
    employerCost:hrmPayrollRound(gross + employerInsurance,step), warnings };
}
module.exports = { HRM_PAYROLL_ITEM_KINDS, KETOAN_SHARED_KEY_WRITE, KETOAN_SHARED_KEY_READ, isAccountantU, hrmPayrollRound, hrmPayrollCalcLine };

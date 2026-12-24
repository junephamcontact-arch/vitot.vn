'use strict';
/* Core scheduler — MỘT nhà Primary chạy lịch nền/ghi (v85, giữ nguyên).
   secondary ép tắt nền/ghi kể cả cờ cũ =1; primary bật; chưa đặt vai trò
   giữ hành vi cờ cũ để không khóa nhầm nhà chính trước khi đặt env. */
function resolveHomeRole(env) {
  const v = String((env || {}).VITOT_HOME_ROLE || '').trim().toLowerCase();
  return ['primary', 'secondary'].includes(v) ? v : 'unset';
}
function schedulerDecision(env) {
  const e = env || {};
  const role = resolveHomeRole(e);
  const isSecondary = role === 'secondary';
  const isPrimary = role === 'primary';
  const legacyBackground = isSecondary ? false : isPrimary ? true : e.VITOT_LEGACY_BACKGROUND === '1';
  return Object.freeze({
    role, isPrimary, isSecondary, legacyBackground,
    parentBackground: isSecondary ? false : isPrimary ? true : e.VITOT_BACKGROUND === '1' || legacyBackground,
    writesEnabled: isSecondary ? false : isPrimary ? true : e.VITOT_WRITES !== '0',
    activityEnabled: !isSecondary,
    metricsEnabled: !isSecondary,
    /* Lịch nền chỉ chạy ở đúng một nhà: primary, hoặc nhà chưa đặt vai
       trò nhưng bật cờ cũ tường minh (hành vi trước v85, giữ nguyên). */
    schedulerRunsHere: legacyBackground,
  });
}
module.exports = { resolveHomeRole, schedulerDecision };

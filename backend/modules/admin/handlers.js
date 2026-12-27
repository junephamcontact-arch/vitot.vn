'use strict';
const shopeeHandlers = require('../shopee/handlers'); /* Shopee schedule handler ở module Shopee */
/* Handler Admin trích từ legacy api() — giữ nguyên API/quyền/vị trí dispatch.
   Phase pre-auth: chặn endpoint migration một lần đã đóng (.75 B9).
   Phase post-auth: đo POS chỉ Admin. Handler settings/connections/db4/
   emergency còn legacy, trích đợt sau. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/dashboard', '/api/staff', '/api/settings/connections-status']);
const ROUTES = Object.freeze([
Object.freeze({ id: 'admin.db-migration-closed', method: null, path: /^\/api\/settings\/db-(import|source)(-|$)/, phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.pos-metrics', method: 'GET', path: '/api/pos/metrics', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiInternalDbHealthPostHandler', method: 'POST', path: '/api/internal/db-health', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiInternalNeonFlushPostHandler', method: 'POST', path: '/api/internal/neon-flush', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiInternalPresenceSessionsPostHandler', method: 'POST', path: '/api/internal/presence-sessions', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiInternalDevicePolicyPostHandler', method: 'POST', path: '/api/internal/device-policy', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiInternalSettingsPolicyPostHandler', method: 'POST', path: '/api/internal/settings-policy', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiInternalSchedulePolicyPostHandler', method: 'POST', path: '/api/internal/schedule-policy', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiInternalShipPosStatusSnapshotPostHandler', method: 'POST', path: '/api/internal/ship-pos/status-snapshot', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiLoginPostHandler', method: 'POST', path: '/api/login', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiGoogleConnectGetHandler', method: 'GET', path: '/api/google/connect', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiGoogleCallbackGetHandler', method: 'GET', path: '/api/google/callback', phase: 'pre-auth' }),
  Object.freeze({ id: 'admin.adminApiLocGateVerifyPostHandler', method: 'POST', path: '/api/loc-gate/verify', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiLogoutPostHandler', method: 'POST', path: '/api/logout', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSessionActivityPostHandler', method: 'POST', path: '/api/session/activity', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiMeHandler', method: null, path: '/api/me', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiAdminMigrateKhoPostHandler', method: 'POST', path: '/api/admin/migrate-kho', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiDb4StatusGetHandler', method: 'GET', path: '/api/db4/status', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiDb4MigratePostHandler', method: 'POST', path: '/api/db4/migrate', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiDb4RollbackPostHandler', method: 'POST', path: '/api/db4/rollback', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiEmergencyStatusGetHandler', method: 'GET', path: '/api/emergency/status', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiEmergencyMergePostHandler', method: 'POST', path: '/api/emergency/merge', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminEmergencyApiEmergencyAssignPostHandler', method: 'POST', path: '/api/emergency/assign', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminEmergencyApiVandonOverviewGetHandler', method: 'GET', path: '/api/vandon/overview', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiBootstrapHandler', method: null, path: '/api/bootstrap', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiBootstrapVersionGetHandler', method: 'GET', path: '/api/bootstrap/version', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiRealtimeGetHandler', method: 'GET', path: '/api/realtime', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiAdminOrdersGetHandler', method: 'GET', path: '/api/admin/orders', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiAdminOnlineGetHandler', method: 'GET', path: '/api/admin/online', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiAdminCustomersGetHandler', method: 'GET', path: '/api/admin/customers', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsGetHandler', method: 'GET', path: '/api/settings', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsSecurityPostHandler', method: 'POST', path: '/api/settings/security', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsCustomDomainPostHandler', method: 'POST', path: '/api/settings/custom-domain', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiGoogleDisconnectPostHandler', method: 'POST', path: '/api/google/disconnect', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPosKeyPostHandler', method: 'POST', path: '/api/staff/pos-key', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPosKeyCheckPostHandler', method: 'POST', path: '/api/staff/pos-key/check', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPosKeyCheckShipsPostHandler', method: 'POST', path: '/api/staff/pos-key/check-ships', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPosKeyRecoverPostHandler', method: 'POST', path: '/api/staff/pos-key/recover', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiShipPosMyKeyHandler', method: null, path: '/api/ship-pos/my-key', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsConnectionsStatusGetHandler', method: 'GET', path: '/api/settings/connections-status', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsConnectionsTestPostHandler', method: 'POST', path: '/api/settings/connections/test', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsConnectionsSavePostHandler', method: 'POST', path: '/api/settings/connections/save', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsConnectionsRollbackPostHandler', method: 'POST', path: '/api/settings/connections/rollback', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsConnectionsQuotaPostHandler', method: 'POST', path: '/api/settings/connections-quota', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsSaleSheetPostHandler', method: 'POST', path: '/api/settings/sale-sheet', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDomainCheckGetHandler', method: 'GET', path: '/api/settings/domain-check', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsIpPolicyPostHandler', method: 'POST', path: '/api/settings/ip-policy', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsNavLabelsPostHandler', method: 'POST', path: '/api/settings/nav-labels', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDriveFolderPostHandler', method: 'POST', path: '/api/settings/drive-folder', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsKhoDriveFolderPostHandler', method: 'POST', path: '/api/settings/kho-drive-folder', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDriveTestPostHandler', method: 'POST', path: '/api/settings/drive-test', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsPrefsPostHandler', method: 'POST', path: '/api/settings/prefs', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsPinPostHandler', method: 'POST', path: '/api/settings/pin', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsConnectionsPostHandler', method: 'POST', path: '/api/settings/connections', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbCheckPostHandler', method: 'POST', path: '/api/settings/db-check', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbImportKhoPostHandler', method: 'POST', path: '/api/settings/db-import-kho', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbSourcePostHandler', method: 'POST', path: '/api/settings/db-source', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbImportSettingsPostHandler', method: 'POST', path: '/api/settings/db-import-settings', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbSourceSettingsPostHandler', method: 'POST', path: '/api/settings/db-source-settings', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbWriteLockPostHandler', method: 'POST', path: '/api/settings/db-write-lock', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbVoidMirrorRetryPostHandler', method: 'POST', path: '/api/settings/db-void-mirror-retry', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbImportShipPostHandler', method: 'POST', path: '/api/settings/db-import-ship', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbSourceShipPostHandler', method: 'POST', path: '/api/settings/db-source-ship', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbWriteLockShipPostHandler', method: 'POST', path: '/api/settings/db-write-lock-ship', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbImportSalePostHandler', method: 'POST', path: '/api/settings/db-import-sale', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbSourceSalePostHandler', method: 'POST', path: '/api/settings/db-source-sale', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbWriteLockSalePostHandler', method: 'POST', path: '/api/settings/db-write-lock-sale', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsSaleMirrorCleanupPostHandler', method: 'POST', path: '/api/settings/sale-mirror-cleanup', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbImportSystemPostHandler', method: 'POST', path: '/api/settings/db-import-system', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbSourceSystemPostHandler', method: 'POST', path: '/api/settings/db-source-system', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsDbWriteLockSystemPostHandler', method: 'POST', path: '/api/settings/db-write-lock-system', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsExportSheetPostHandler', method: 'POST', path: '/api/settings/export-sheet', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsExportCsvPostHandler', method: 'POST', path: '/api/settings/export-csv', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsArchiveConfigPostHandler', method: 'POST', path: '/api/settings/archive-config', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiSettingsArchiveRunPostHandler', method: 'POST', path: '/api/settings/archive-run', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffProfileHandler', method: null, path: '/api/staff/profile', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffForceLogoutPostHandler', method: 'POST', path: '/api/staff/force-logout', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffGetHandler', method: 'GET', path: '/api/staff', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPostHandler', method: 'POST', path: '/api/staff', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffDeleteSoftPostHandler', method: 'POST', path: '/api/staff/delete-soft', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPinResetRequestsGetHandler', method: 'GET', path: '/api/staff/pin-reset-requests', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPinResetRequestsApprovePostHandler', method: 'POST', path: '/api/staff/pin-reset-requests/approve', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPinResetRequestsRejectPostHandler', method: 'POST', path: '/api/staff/pin-reset-requests/reject', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPinRevealPostHandler', method: 'POST', path: '/api/staff/pin/reveal', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffTempPinPostHandler', method: 'POST', path: '/api/staff/temp-pin', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffResetPinPostHandler', method: 'POST', path: '/api/staff/reset-pin', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPinBulkResetGetHandler', method: 'GET', path: '/api/staff/pin-bulk-reset', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiStaffPinBulkResetPostHandler', method: 'POST', path: '/api/staff/pin-bulk-reset', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiDepartmentsPostHandler', method: 'POST', path: '/api/departments', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiPermissionsGetHandler', method: 'GET', path: '/api/permissions', phase: 'post-auth' }),
  Object.freeze({ id: 'admin.adminApiPermissionsPostHandler', method: 'POST', path: '/api/permissions', phase: 'post-auth' })
]);
function dbMigrationClosedHandler(deps, ctx) {
  return deps.send(ctx.res, 410, { error: 'Chức năng chuyển đổi dữ liệu một lần đã đóng từ bản .75 — hệ thống đã chạy hoàn toàn trên PostgreSQL.' });
}
function posMetricsHandler(deps, ctx) {
  if (!deps.needAdmin(ctx.req, ctx.res)) return undefined;
  return deps.send(ctx.res, 200, { ok: true, at: deps.nowFull(), pos: deps.posMcpMetricsSnapshot() });
}
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function adminApiInternalDbHealthPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DB4_ORDER, db4Probe, deptDown, deptEnvConfigured, send } = deps;

    const secret = String(process.env.VITOT_INTERNAL_SYNC_SECRET || '');
    const given = String(req.headers['x-vitot-internal'] || '');
    const loop = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(String(req.socket.remoteAddress || ''));
    if (!secret || given !== secret || !loop) return send(res, 403, { error: 'Không có quyền đồng bộ nội bộ.' });
    const depts = {};
    let ok = true;
    for (const d of DB4_ORDER) {
      if (!deptEnvConfigured(d)) { depts[d] = { configured: false, ok: null, down: false }; continue; }
      const pr = await db4Probe(d, 1);
      const deptOk = !!pr.ok && !deptDown[d].active;
      depts[d] = { configured: true, ok: deptOk, down: !!deptDown[d].active, ms: pr.ms };
      if (!deptOk) ok = false;
    }
    return send(res, 200, { ok, depts, at: new Date().toISOString() });
  }

async function adminApiInternalNeonFlushPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { neonBuckets, neonFlushMetrics, send } = deps;

    const secret = String(process.env.VITOT_INTERNAL_SYNC_SECRET || '');
    const given = String(req.headers['x-vitot-internal'] || '');
    const loop = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(String(req.socket.remoteAddress || ''));
    if (!secret || given !== secret || !loop) return send(res, 403, { error: 'Không có quyền đồng bộ nội bộ.' });
    await neonFlushMetrics().catch(() => {});
    return send(res, 200, { ok:true, pending:neonBuckets.size });
  }

async function adminApiInternalPresenceSessionsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { accountDevices, publicUser, send, sessionIdleMs, sessionRec, sessions, state } = deps;

    const secret = String(process.env.VITOT_INTERNAL_SYNC_SECRET || '');
    const given = String(req.headers['x-vitot-internal'] || '');
    const loop = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(String(req.socket.remoteAddress || ''));
    if (!secret || given !== secret || !loop) return send(res, 403, { error: 'Không có quyền đồng bộ nội bộ.' });
    const now = Date.now();
    const deviceBook = typeof accountDevices === 'function' ? accountDevices() : {};
    const deviceOf = staffId => {
      const rec = deviceBook && deviceBook[staffId];
      if (!rec || typeof rec !== 'object') return '';
      let best = null;
      for (const kind of ['pc', 'mobile']) {
        const slot = rec[kind];
        if (!slot || !slot.deviceId) continue;
        const seen = String(slot.lastSeen || '');
        if (!best || seen > best.seen) best = { kind, slot, seen };
      }
      if (!best) return '';
      const ua = String(best.slot.ua || '');
      const os = /iPhone|iPad|iPod/i.test(ua) ? 'iPhone/iPad'
        : /Android/i.test(ua) ? 'Android'
        : /Windows/i.test(ua) ? 'Windows'
        : /Macintosh|Mac OS/i.test(ua) ? 'Mac'
        : /Linux/i.test(ua) ? 'Linux' : '';
      const browser = /Edg\//i.test(ua) ? 'Edge'
        : /OPR\/|Opera/i.test(ua) ? 'Opera'
        : /Firefox\//i.test(ua) ? 'Firefox'
        : /CriOS|Chrome\//i.test(ua) ? 'Chrome'
        : /Safari\//i.test(ua) ? 'Safari' : '';
      return [best.kind === 'mobile' ? 'Điện thoại' : 'PC', os, browser].filter(Boolean).join(' · ');
    };
    const windowMs = sessionIdleMs() || 30 * 60 * 1000;
    const byStaff = new Map();
    for (const v of sessions.values()) {
      const rec = sessionRec(v);
      if (!rec || rec.expiresAt <= now) continue;
      if (rec.lastActivityAt + windowMs <= now) continue;
      const staff = state.staff.find(s => s.id === rec.staffId && s.active);
      if (!staff) continue;
      const old = byStaff.get(staff.id);
      if (!old || rec.lastActivityAt > old.lastActivityAt) {
        byStaff.set(staff.id, {
          user: publicUser(staff),
          lastActivityAt: rec.lastActivityAt,
          firstSeenAt: old ? Math.min(old.firstSeenAt, rec.createdAt) : rec.createdAt,
          sessions: (old ? old.sessions : 0) + 1,
          device: deviceOf(staff.id)
        });
      } else {
        old.sessions += 1;
        old.firstSeenAt = Math.min(old.firstSeenAt, rec.createdAt);
      }
    }
    return send(res, 200, { ok: true, users: [...byStaff.values()], windowMs, serverTime: now });
  }

async function adminApiInternalDevicePolicyPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { readBody, securitySettings, send, setSettingJson } = deps;

    const secret = String(process.env.VITOT_INTERNAL_SYNC_SECRET || '');
    const given = String(req.headers['x-vitot-internal'] || '');
    const loop = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(String(req.socket.remoteAddress || ''));
    if (!secret || given !== secret || !loop) return send(res, 403, { error: 'Không có quyền đồng bộ nội bộ.' });
    const b = await readBody(req).catch(() => ({}));
    const cur = securitySettings();
    if ('deviceRegister' in b) cur.deviceRegister = !!b.deviceRegister;
    if ('shipDeviceExempt' in b) cur.shipDeviceExempt = !!b.shipDeviceExempt;
    /* v50: giá trị bộ nhớ áp ngay cho cổng đăng nhập; lỗi ghi bền
       (PG/Sheet) chỉ log + persisted:false, không trả 500 làm lớp
       ngoài tưởng đồng bộ thất bại rồi nhân viên vẫn bị chặn.
       Lớp ngoài đồng bộ lại trước mỗi đăng nhập nên restart vẫn
       tự chữa về đúng công tắc June đã chốt. */
    let persisted = true;
    try { await setSettingJson('security', cur); }
    catch (e) { persisted = false; console.error('[device-policy] Ghi bền security lỗi (giữ giá trị bộ nhớ):', e.message); }
    return send(res, 200, { ok:true, persisted, deviceRegister:cur.deviceRegister!==false, shipDeviceExempt:cur.shipDeviceExempt!==false });
  }

async function adminApiInternalSettingsPolicyPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEPTS, attCfg, attSaveCfg, autoLogoutEnabled, autoLogoutMins, blockForeignLoginEnabled, dbConfigured, dbEnsureWeighSchema, dbQuery, devicePolicyEnabled, getSettingJson, ipPolicy, isPrivateIp, isValidIpEntry, loginFails, pinFails, pinThrottleEnabled, readBody, securitySettings, send, sessionDaysCfg, setSettingJson, shipDeviceExemptEnabled, weighCfg, weighTouch } = deps;

    /* v2.201226.14: lớp ngoài đồng bộ Cài đặt (bảo mật + vận hành) qua
       secret nội bộ + loopback như device-policy — không mượn token
       Admin. Nhận { security, business } (chấp nhận cả dạng phẳng),
       chỉ áp trường CÓ MẶT, lưu bền theo đúng cơ chế settings hiện có
       ('security' / 'ip_policy' / 'weigh_cfg' / 'att_cfg' qua
       setSettingJson/attSaveCfg — PG hay Sheet theo nguồn nền) và thi
       hành ngay: blockForeignLogin/ip_policy ở đăng nhập,
       pinThrottle ở khóa PIN, autoLogout/autoLogoutMins ở idle-kick,
       sessionDays ở TTL phiên đăng nhập MỚI, weigh holdMinutes,
       locGate/company/locTrack/locCheck ở chấm công, otCapMonthHours
       ở duyệt OT. Giá trị bộ nhớ áp ngay (setSetting ghi state trước);
       lỗi ghi bền chỉ log + persisted:false từng khoá như device-policy.
       Trường sai định dạng bị bỏ qua và nêu tên trong rejected. */
    const secret = String(process.env.VITOT_INTERNAL_SYNC_SECRET || '');
    const given = String(req.headers['x-vitot-internal'] || '');
    const loop = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(String(req.socket.remoteAddress || ''));
    if (!secret || given !== secret || !loop) return send(res, 403, { error: 'Không có quyền đồng bộ nội bộ.' });
    const b = await readBody(req).catch(() => null);
    if (!b || typeof b !== 'object' || Array.isArray(b)) return send(res, 400, { error: 'Dữ liệu cài đặt không hợp lệ.' });
    const secIn = (b.security && typeof b.security === 'object' && !Array.isArray(b.security)) ? b.security : b;
    const bizIn = (b.business && typeof b.business === 'object' && !Array.isArray(b.business)) ? b.business : b;
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k) && o[k] !== undefined && o[k] !== null;
    const asBool = v => typeof v === 'boolean' ? v
      : typeof v === 'number' ? (v === 1 ? true : v === 0 ? false : undefined)
      : typeof v === 'string' ? (['true', '1', 'on', 'yes'].includes(v.trim().toLowerCase()) ? true
        : ['false', '0', 'off', 'no'].includes(v.trim().toLowerCase()) ? false : undefined)
      : undefined;
    const asNum = v => {
      if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
      if (typeof v === 'string' && v.trim() !== '') { const n = Number(v.trim().replace(',', '.')); return Number.isFinite(n) ? n : undefined; }
      return undefined;
    };
    const asList = v => Array.isArray(v) ? v.map(x => String(x).trim()).filter(Boolean)
      : typeof v === 'string' ? v.split(/[\s,;]+/).map(x => x.trim()).filter(Boolean)
      : undefined;
    const applied = [], rejected = [], persisted = {};
    const save = async (key, fn) => {
      try { await fn(); persisted[key] = true; }
      catch (e) { persisted[key] = false; console.error('[settings-policy] Ghi bền ' + key + ' lỗi (giữ giá trị bộ nhớ):', e.message); }
    };
    /* ---- security -> 'security' ---- */
    const cur = { ...securitySettings() };
    let secDirty = false;
    const setSecBool = (srcKey, dstKey) => {
      if (!has(secIn, srcKey)) return;
      const v = asBool(secIn[srcKey]);
      if (v === undefined) { rejected.push(srcKey); return; }
      cur[dstKey] = v; secDirty = true; applied.push(srcKey);
    };
    setSecBool('blockForeignIp', 'blockForeignLogin');
    if (!has(secIn, 'blockForeignIp')) setSecBool('blockForeignLogin', 'blockForeignLogin');
    setSecBool('pinThrottle', 'pinThrottle');
    setSecBool('autoLogout', 'autoLogout');
    setSecBool('deviceRegister', 'deviceRegister');
    setSecBool('shipDeviceExempt', 'shipDeviceExempt');
    if (has(secIn, 'autoLogoutMins')) {
      const n = asNum(secIn.autoLogoutMins);
      if (n === undefined || n <= 0) rejected.push('autoLogoutMins');
      else { cur.autoLogoutMins = Math.min(n, 10080); secDirty = true; applied.push('autoLogoutMins'); }
    }
    if (has(secIn, 'sessionDays')) {
      const n = asNum(secIn.sessionDays);
      if (n === undefined || n <= 0) rejected.push('sessionDays');
      else { cur.sessionDays = Math.min(n, 3650); secDirty = true; applied.push('sessionDays'); }
    }
    if (secDirty) await save('security', () => setSettingJson('security', cur));
    if (cur.pinThrottle === false) { pinFails.clear(); loginFails.clear(); }
    /* ---- ipDept_* + ipAllowlist -> 'ip_policy' { depts, ips } ---- */
    const deptKeys = Object.keys(secIn).filter(k => k.startsWith('ipDept_'));
    if (deptKeys.length || has(secIn, 'ipAllowlist')) {
      const pol = ipPolicy();
      const depts = { ...pol.depts };
      let ips = pol.ips.slice();
      for (const k of deptKeys) {
        const dept = k.slice('ipDept_'.length);
        const v = asBool(secIn[k]);
        if (dept === 'admin' || !DEPTS.some(d => d.key === dept) || v === undefined) { rejected.push(k); continue; }
        if (v) depts[dept] = true; else delete depts[dept];
        applied.push(k);
      }
      if (has(secIn, 'ipAllowlist')) {
        const list = asList(secIn.ipAllowlist);
        if (list === undefined) rejected.push('ipAllowlist');
        else {
          ips = [];
          for (const entry of list) {
            if (isValidIpEntry(entry)) { if (!ips.includes(entry)) ips.push(entry); }
            else rejected.push('ipAllowlist:' + entry);
          }
          applied.push('ipAllowlist');
        }
      }
      await save('ip_policy', () => setSettingJson('ip_policy', { depts, ips }));
    }
    /* ---- business.weighHoldMins -> 'weigh_cfg'.holdMinutes ---- */
    if (has(bizIn, 'weighHoldMins')) {
      const n = asNum(bizIn.weighHoldMins);
      if (n === undefined || n < 0) rejected.push('weighHoldMins');
      else {
        const rawW = getSettingJson('weigh_cfg', {});
        const cfg = { ...(rawW && typeof rawW === 'object' && !Array.isArray(rawW) ? rawW : {}),
          holdMinutes: 0 }; /* 22/12: không giữ tạm tự nhả, bỏ qua giá trị gửi lên */
        await save('weigh_cfg', async () => {
          await setSettingJson('weigh_cfg', cfg); weighTouch();
          /* Như /api/weigh/config: đổi sang số dương thì dòng đang giữ
             được ít nhất một cửa sổ mới, không tự hủy oan. */
          if (dbConfigured() && cfg.holdMinutes > 0) {
            try {
              await dbEnsureWeighSchema();
              await dbQuery(`UPDATE weigh_lines SET hold_until_ms = GREATEST(hold_until_ms, $1), remind_sent = false
                WHERE status = 'weighed' AND hold_until_ms < $1`, [Date.now() + cfg.holdMinutes * 60000]);
            } catch (e) { console.error('[settings-policy] Gia hạn giữ giỏ cân lỗi:', e.message); }
          }
        });
        applied.push('weighHoldMins');
      }
    }
    /* ---- business còn lại -> 'att_cfg' ---- */
    const attKeys = ['locGate', 'locGateEnabled', 'locRadiusM', 'companyLat', 'companyLng',
      'wifiIp', 'locPingMins', 'randomCheck', 'randomTimeoutMins', 'otCapMonthHours'];
    if (attKeys.some(k => has(bizIn, k))) {
      const rawAtt = getSettingJson('att_cfg', {});
      const next = { ...(rawAtt && typeof rawAtt === 'object' && !Array.isArray(rawAtt) ? rawAtt : {}) };
      next.company = { ...((rawAtt && rawAtt.company && typeof rawAtt.company === 'object') ? rawAtt.company : {}) };
      const setAttBool = (srcKey, dstKey) => {
        if (!has(bizIn, srcKey)) return;
        const v = asBool(bizIn[srcKey]);
        if (v === undefined) { rejected.push(srcKey); return; }
        next[dstKey] = v; applied.push(srcKey);
      };
      setAttBool('locGate', 'locGateEnabled');
      if (!has(bizIn, 'locGate')) setAttBool('locGateEnabled', 'locGateEnabled');
      if (has(bizIn, 'locRadiusM')) {
        const n = asNum(bizIn.locRadiusM);
        if (n === undefined || n <= 0) rejected.push('locRadiusM');
        else { next.company.radiusM = Math.max(10, Math.min(n, 100000)); applied.push('locRadiusM'); }
      }
      const prevLat = next.company.lat, prevLng = next.company.lng;
      for (const [srcKey, dstKey, lo, hi] of [['companyLat', 'lat', -90, 90], ['companyLng', 'lng', -180, 180]]) {
        if (!has(bizIn, srcKey)) continue;
        if (typeof bizIn[srcKey] === 'string' && bizIn[srcKey].trim() === '') { next.company[dstKey] = null; applied.push(srcKey); continue; }
        const n = asNum(bizIn[srcKey]);
        if (n === undefined || n < lo || n > hi) { rejected.push(srcKey); continue; }
        next.company[dstKey] = n; applied.push(srcKey);
      }
      if (next.company.lat === 0 && next.company.lng === 0) {
        next.company.lat = prevLat; next.company.lng = prevLng;
        rejected.push('companyLat/companyLng:0,0');
      }
      if (has(bizIn, 'wifiIp')) {
        const list = asList(bizIn.wifiIp);
        if (list === undefined) rejected.push('wifiIp');
        else {
          const ips = [];
          for (const entry of list) {
            /* attCfg() tự loại IP nội bộ khỏi chuẩn — loại ngay tại đây
               và báo rõ trong rejected thay vì lưu rồi lặng lẽ mất. */
            if (isValidIpEntry(entry) && !isPrivateIp(entry)) { if (!ips.includes(entry)) ips.push(entry); }
            else rejected.push('wifiIp:' + entry);
          }
          next.company.ips = ips; applied.push('wifiIp');
        }
      }
      if (has(bizIn, 'locPingMins')) {
        const n = asNum(bizIn.locPingMins);
        if (n === undefined || n <= 0) rejected.push('locPingMins');
        else { next.locTrackMin = Math.max(1, Math.min(60, n)); applied.push('locPingMins'); }
      }
      if (has(bizIn, 'randomCheck')) {
        const v = bizIn.randomCheck;
        if (typeof v === 'boolean') {
          next.locCheckCount = v ? (Number(next.locCheckCount) > 0 ? Number(next.locCheckCount) : 3) : 0;
          applied.push('randomCheck');
        } else {
          const n = asNum(v);
          if (n === undefined || n < 0) rejected.push('randomCheck');
          else { next.locCheckCount = Math.max(0, Math.min(10, Math.round(n))); applied.push('randomCheck'); }
        }
      }
      if (has(bizIn, 'randomTimeoutMins')) {
        const n = asNum(bizIn.randomTimeoutMins);
        if (n === undefined || n < 0) rejected.push('randomTimeoutMins');
        else { next.locCheckTimeoutMin = Math.max(0, Math.min(120, n)); applied.push('randomTimeoutMins'); }
      }
      if (has(bizIn, 'otCapMonthHours')) {
        const n = asNum(bizIn.otCapMonthHours);
        if (n === undefined || n < 0) rejected.push('otCapMonthHours');
        else { next.otCapMonthHours = n; applied.push('otCapMonthHours'); }
      }
      await save('att_cfg', () => attSaveCfg(next));
    }
    const ac = attCfg();
    return send(res, 200, { ok: true, persisted, applied, rejected,
      security: { blockForeignLogin: blockForeignLoginEnabled(), pinThrottle: pinThrottleEnabled(),
        autoLogout: autoLogoutEnabled(), autoLogoutMins: autoLogoutMins(), sessionDays: sessionDaysCfg(),
        deviceRegister: devicePolicyEnabled(), shipDeviceExempt: shipDeviceExemptEnabled() },
      ipPolicy: ipPolicy(), weighCfg: weighCfg(),
      attCfg: { locGateEnabled: ac.locGateEnabled, company: ac.company, locTrackMin: ac.locTrackMin,
        locCheckCount: ac.locCheckCount, locCheckTimeoutMin: ac.locCheckTimeoutMin,
        otCapMonthHours: Number(ac.otCapMonthHours) || 0 } });
  }

async function adminApiInternalSchedulePolicyPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { nowText, readBody, scheduleWindowState, send, setSettingJson } = deps;

    /* v63: lớp ngoài đồng bộ khóa/mở đăng kí lịch qua secret nội
       bộ + loopback (như device-policy) — không mượn token Admin
       nên June Quản trị + vai trò Admin khóa là backend cũ khóa
       thật, nhân viên client cũ ghi lịch bị 403 tại đây. */
    const secret = String(process.env.VITOT_INTERNAL_SYNC_SECRET || '');
    const given = String(req.headers['x-vitot-internal'] || '');
    const loop = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(String(req.socket.remoteAddress || ''));
    if (!secret || given !== secret || !loop) return send(res, 403, { error: 'Không có quyền đồng bộ nội bộ.' });
    const b = await readBody(req).catch(() => ({}));
    const auto=b.auto===true; let weekday=Number(b.weekday); if(!Number.isInteger(weekday)||weekday<1||weekday>7)weekday=6;
    let persisted = true;
    try { await setSettingJson('schedule_window', { mode: auto?'auto':'manual', auto, weekday, open: b.open!==false, by: String(b.by || 'Admin'), at: nowText() }); }
    catch (e) { persisted = false; console.error('[schedule-policy] Ghi bền schedule_window lỗi:', e.message); }
    return send(res, 200, { ok: true, persisted, scheduleWindow: scheduleWindowState() });
  }

async function adminApiInternalShipPosStatusSnapshotPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { readBody, send, shipPosStatusSnapshot } = deps;

    const secret = String(process.env.VITOT_INTERNAL_SYNC_SECRET || '');
    const given = String(req.headers['x-vitot-internal'] || '');
    const loop = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(String(req.socket.remoteAddress || ''));
    if (!secret || given !== secret || !loop) return send(res, 403, { error: 'Không có quyền đồng bộ nội bộ.' });
    const b = await readBody(req).catch(() => ({}));
    try { return send(res, 200, await shipPosStatusSnapshot(b.force === true)); }
    catch (e) { return send(res, 502, { ok:false, code:e.code || 'POS_STATUS_POLL_FAILED', error:e.message }); }
  }

async function adminApiLoginPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { APP_VERSION, LOGIN_MAX_FAILS, PIN_MAX_FAILS, accountPinFailCount, accountPinLockLeft, blockForeignLoginEnabled, clientIp, crypto, deptIpRestricted, deviceOwnerStaff, emergencyActive, enforceDevicePolicy, findInactiveStaffByPin, findStaffByPin, fmtDur, invalidateSheetCache, ipInAllowlist, ipPolicy, isAdmin, isPrivateIp, loadStaff, loginBlockLeft, loginBlocked, loginFails, lookupCountryCode, markReplaced, messageVisible, noteAccountPinFail, noteLoginFail, persistSessions, pinFails, pinMatches, pinTempMap, pinThrottleEnabled, processLoginDevice, publicUser, readBody, recordAudit, recordLoginLog, refreshHr, savePinTempMap, send, sessionIdleInfo, sessionStaffId, sessionTtlMs, sessions, setPinMustChange, state, systemPgActive, tempPinDeptLoginable, tempPinLookup, tokenHash } = deps;

    const ip = clientIp(req);
    const { pin, deviceId } = await readBody(req);
    const ua = String(req.headers['user-agent'] || '');
    /* IP đã bị khoá dò PIN thì chặn TRƯỚC verify PIN chính đắt đỏ
       (chống đốt CPU) — NGOẠI LỆ v2.221226.33: PIN tạm Admin vừa cấp
       là đường khôi phục, nhân viên thử PIN cũ sai đủ ngưỡng khóa IP
       rồi nhập PIN tạm đúng vẫn phải vào được. Lúc IP đang khóa chỉ
       tra PIN tạm (so thẳng rẻ); không khớp PIN tạm còn hạn thì trả
       khóa IP như cũ, không quét PIN chính, không đếm thêm. PIN tạm
       hết hạn/đã dùng khớp đúng giá trị thì báo rõ trạng thái. */
    const deviceOwner = deviceOwnerStaff(deviceId);
    let staff = null, tempLogin = null, tempRejected = null;
    if (loginBlocked(ip)) {
      const hit = await tempPinLookup(pin);
      if (hit && hit.state === 'issued' && hit.staff) { tempLogin = hit; staff = hit.staff; }
      else if (hit && ['expired', 'used', 'orphan', 'inactive'].includes(hit.state)) tempRejected = hit;
      else return send(res, 429, { error: `Quá nhiều lần nhập sai PIN. Vui lòng thử lại sau ${fmtDur(loginBlockLeft(ip))}.`, code: 'IP_BLOCKED', lockMinutesLeft: Math.ceil(loginBlockLeft(ip) / 60000) });
    }
    if (!staff && !tempRejected) staff = await findStaffByPin(pin, deviceOwner && deviceOwner.id);
    if (!staff && systemPgActive() && Date.now() - (state._staffReloadAt || 0) > 2000) {
      /* v44: nhân viên vừa tạo/tự cấp PIN trực tiếp Neon đăng nhập
         ngay, không chờ đệm HR hết hạn. */
      state._staffReloadAt = Date.now();
      try { await refreshHr('fp'); } catch (e) { console.error('[login] nạp lại nhân sự lỗi:', e.message); }
      staff = await findStaffByPin(pin, deviceOwner && deviceOwner.id);
    }
    if ((!staff || staff.__pinAmbiguous) && !tempRejected && /^\d{6}$/.test(String(pin || ''))) {
      const hit = await tempPinLookup(pin);
      if (hit && hit.state === 'issued' && hit.staff) { tempLogin = hit; staff = hit.staff; }
      else if (hit && ['expired', 'used', 'orphan', 'inactive'].includes(hit.state)) tempRejected = hit;
    }
    /* v3.76 KHẨN CẤP: PIN trên Sheet NHAN_SU có thể cũ/lệch PIN Neon và
       Admin vừa sửa tay trên Sheet — đăng nhập sai lúc khẩn cấp thì nạp
       lại NHAN_SU TƯƠI (bỏ qua TTL đệm HR) rồi kiểm tra lại đúng 1 lần,
       PIN vừa sửa dùng được ngay không chờ restart. PIN đúng mới (khác
       PIN trong bộ nhớ trước khi nạp lại) gỡ khóa thử cũ của tài khoản
       + IP. Chống spam đọc Sheet: nạp tươi tối đa 1 lần/2 giây toàn cục;
       lần sai vẫn tính vào bộ đếm dò PIN như thường, không yếu bảo mật. */
    if (!staff && !tempRejected && emergencyActive('nhan_vien') && Date.now() - (state._emgStaffReloadAt || 0) > 2000) {
      state._emgStaffReloadAt = Date.now();
      const oldPins = new Map(state.staff.map(s => [s.id, s.pin]));
      try { await loadStaff(); invalidateSheetCache('hr'); } catch (e) { console.error('[emergency] nạp lại NHAN_SU khi đăng nhập lỗi:', e.message); }
      staff = await findStaffByPin(pin, deviceOwner && deviceOwner.id);
      /* v96: PIN vừa sửa trên Sheet nhận diện bằng verify — chuỗi băm
         đổi muối sau migration không tính là đổi PIN. */
      if (staff && !(await pinMatches(oldPins.get(staff.id) || '', pin))) {
        pinFails.delete(staff.id); loginFails.delete(ip);
        recordAudit(staff.name, 'Đăng nhập khẩn cấp', 'PIN vừa cập nhật trên Sheet NHAN_SU — đã gỡ khóa thử cũ', ip);
      }
    }
    /* v36: PIN đúng của tài khoản nghỉ/vô hiệu tra riêng để báo đúng
       nguyên nhân, không đốt lượt thử khóa như sai PIN. */
    let inactiveHit = null;
    if ((!staff || staff.__pinAmbiguous) && !tempLogin && !tempRejected)
      inactiveHit = await findInactiveStaffByPin(pin);
    /* Chặn IP nước ngoài (June chốt v1.291126.15): chỉ chặn ở bước ĐĂNG NHẬP,
       trước khi kết luận PIN đúng/sai (không lộ tính đúng sai của PIN cho IP lạ,
       và lần bị chặn KHÔNG tính vào bộ đếm dò PIN). IP private/loopback luôn
       qua; không tra được quốc gia (geo lỗi/timeout) thì vẫn cho đăng nhập. */
    if (blockForeignLoginEnabled() && !isPrivateIp(ip)) {
      const geo = await lookupCountryCode(ip);
      if (geo.cc && geo.cc !== 'VN') {
        recordLoginLog(staff, 'Bị chặn IP nước ngoài');
        recordAudit(staff ? staff.name : '', 'Đăng nhập bị chặn', `IP nước ngoài: ${[geo.city, geo.country].filter(Boolean).join(', ') || geo.cc}`, ip);
        return send(res, 403, { error: 'App chỉ cho phép truy cập từ Việt Nam. IP của bạn đang ở nước ngoài nên đã bị chặn.' });
      }
    }
    /* KHOÁ TẠM THEO TÀI KHOẢN (.57): tài khoản đang bị khoá vì dò PIN thì
       PIN ĐÚNG cũng bị từ chối kèm thời gian còn lại. Kiểm tra TRƯỚC lớp
       khoá theo IP để người dùng nhận đúng thông điệp khoá tài khoản;
       lần bị chặn này không tính thêm vào bộ đếm nào. */
    if (staff && !staff.__pinAmbiguous && !tempLogin) {
      const lockLeft = accountPinLockLeft(staff.id);
      if (lockLeft > 0) {
        recordLoginLog(staff, 'Bị chặn khoá PIN');
        recordAudit(staff.name, 'Đăng nhập bị chặn (khoá PIN)', `Tài khoản đang bị khoá tạm do nhập sai PIN nhiều lần — còn ${fmtDur(lockLeft)}`, ip);
        return send(res, 423, { error: `Tài khoản đang bị khoá tạm thời do nhập sai PIN nhiều lần. Vui lòng thử lại sau ${fmtDur(lockLeft)}.`, code: 'PIN_LOCKED', lockMinutesLeft: Math.ceil(lockLeft / 60000) });
      }
    }
    if (!tempLogin && !tempRejected && loginBlocked(ip)) return send(res, 429, { error: `Quá nhiều lần nhập sai PIN. Vui lòng thử lại sau ${fmtDur(loginBlockLeft(ip))}.`, code: 'IP_BLOCKED', lockMinutesLeft: Math.ceil(loginBlockLeft(ip) / 60000) });
    if ((!staff || staff.__pinAmbiguous) && tempRejected) {
      /* PIN tạm khớp đúng nhưng hết hạn/đã dùng/mồ côi/tài khoản nghỉ:
         báo rõ từng nguyên nhân, KHÔNG tính lần sai vào bộ đếm khóa
         (nhân viên không dò PIN). */
      const rej = {
        expired: [401, 'PIN tạm đã hết hạn. Liên hệ Admin cấp PIN tạm mới rồi đăng nhập ngay.', 'TEMP_PIN_EXPIRED', 'PIN tạm hết hạn'],
        used: [401, 'PIN tạm đã được dùng một lần. Liên hệ Admin cấp PIN tạm mới.', 'TEMP_PIN_USED', 'PIN tạm đã dùng'],
        orphan: [401, 'PIN tạm này không còn khớp hồ sơ nhân viên nào. Liên hệ Admin cấp PIN tạm mới cho đúng hồ sơ.', 'TEMP_PIN_ORPHAN', 'PIN tạm mồ côi'],
        inactive: [403, 'Tài khoản đang nghỉ/vô hiệu nên chưa đăng nhập được. Liên hệ Admin kiểm tra trạng thái hồ sơ.', 'ACCOUNT_INACTIVE', 'Tài khoản nghỉ/vô hiệu'],
      }[tempRejected.state];
      recordLoginLog(tempRejected.staff || null, rej[3]);
      return send(res, rej[0], { error: rej[1], code: rej[2] });
    }
    if (staff && staff.__pinAmbiguous) {
      /* v36: PIN trùng nhiều tài khoản đang làm, thiết bị không chỉ rõ
         người — không tạo phiên nhầm người, không tính sai PIN. */
      recordLoginLog(null, 'PIN trùng nhiều tài khoản');
      recordAudit('', 'Đăng nhập bị chặn (PIN trùng)', `PIN nhập vào trùng ${staff.matches.length} tài khoản đang làm — cần Admin cấp PIN tạm đổi PIN riêng`, ip);
      return send(res, 409, { error: 'PIN này đang trùng với tài khoản khác nên chưa đăng nhập được. Liên hệ Admin cấp PIN tạm để đặt PIN riêng.', code: 'PIN_DUPLICATE' });
    }
    if (!staff && inactiveHit) {
      recordLoginLog(inactiveHit, 'Tài khoản nghỉ/vô hiệu');
      return send(res, 403, { error: 'Tài khoản đang nghỉ/vô hiệu nên chưa đăng nhập được. Liên hệ Admin kiểm tra trạng thái hồ sơ.', code: 'ACCOUNT_INACTIVE' });
    }
    if (!staff) {
      noteLoginFail(ip);
      /* .57: quy lần sai này về tài khoản sở hữu THIẾT BỊ đã đăng ký (nếu
         có) để đếm vào bộ đếm khoá theo tài khoản — đủ 5 lần liên tiếp
         thì khoá + báo Admin (xem noteAccountPinFail). */
      const owner = deviceOwnerStaff(deviceId);
      if (owner) noteAccountPinFail(owner, ip, ua);
      recordLoginLog(null, 'Sai PIN'); recordAudit('', 'Đăng nhập thất bại', 'Sai PIN', ip);
      /* .77: CẢNH BÁO SỐ LẦN THỬ CÒN LẠI + báo khoá NGAY khi lần sai này
         chạm ngưỡng — trước đây người dùng không hề biết mình sắp bị
         khoá, tới lúc bị khoá thì chỉ thấy "bị văng". Số còn lại tính
         trên ĐÚNG bộ đếm đang áp cho lần thử này: quy thuộc được tài
         khoản (thiết bị đã đăng ký) → bộ đếm theo tài khoản; không quy
         thuộc được → bộ đếm theo IP. Ngưỡng và thời gian khoá của .57
         KHÔNG đổi; lần sai thường vẫn 401 như cũ. */
      if (owner) {
        const lockLeft = accountPinLockLeft(owner.id);
        if (lockLeft > 0) return send(res, 423, { error: `Tài khoản đang bị khoá tạm thời do nhập sai PIN nhiều lần. Vui lòng thử lại sau ${fmtDur(lockLeft)}.`, code: 'PIN_LOCKED', lockMinutesLeft: Math.ceil(lockLeft / 60000) });
      }
      const ipBlockLeft = loginBlockLeft(ip);
      if (ipBlockLeft > 0) return send(res, 429, { error: 'Quá nhiều lần nhập sai PIN. Vui lòng thử lại sau ít phút.', code: 'IP_BLOCKED', lockMinutesLeft: Math.ceil(ipBlockLeft / 60000) });
      const attemptsLeft = !pinThrottleEnabled() ? null
        : owner
        ? Math.max(0, PIN_MAX_FAILS - accountPinFailCount(owner.id))
        : Math.max(0, LOGIN_MAX_FAILS - ((loginFails.get(ip) || {}).count || 0));
      return send(res, 401, { error: emergencyActive('nhan_vien')
        ? 'Mã PIN không đúng. Vui lòng thử lại hoặc liên hệ Admin.'
        : 'Mã PIN không đúng. Vui lòng thử lại.', attemptsLeft, emergency: emergencyActive('nhan_vien') });
    }
    /* v36: bộ phận tùy chỉnh chưa mở màn đăng nhập — báo rõ ngay tại
       máy chủ, không tạo phiên rồi bị lớp ngoài hủy, không tiêu PIN tạm. */
    if (!tempPinDeptLoginable(staff)) {
      recordLoginLog(staff, 'Bộ phận chưa mở đăng nhập');
      return send(res, 403, { error: `Bộ phận "${staff.boPhan}" của tài khoản này chưa được mở đăng nhập trên app. Liên hệ Admin sửa bộ phận hồ sơ.`, code: 'DEPT_NOT_OPEN' });
    }
    /* Giới hạn IP nội bộ theo bộ phận (June chốt v1.291126.28): chạy SAU khi
       đã xác định được nhân viên từ PIN (cần biết bộ phận) và SAU lớp chặn IP
       nước ngoài ở trên — hai lớp cùng tồn tại. Bộ phận bị giới hạn mà IP
       khách không nằm trong danh sách cho phép → 403 + nhật ký đăng nhập +
       audit. Lần bị chặn KHÔNG tính vào bộ đếm dò PIN (PIN đã đúng). Chỉ
       chặn ở bước đăng nhập: phiên đã mở sẵn không bị cắt giữa chừng. */
    if (!isAdmin(staff) && deptIpRestricted(staff.dept)) { /* Admin thật (gồm quantri+Admin) không bao giờ bị giới hạn IP */
      const pol = ipPolicy();
      if (!ipInAllowlist(ip, pol.ips)) {
        recordLoginLog(staff, 'Bị chặn IP nội bộ');
        recordAudit(staff.name, 'Đăng nhập bị chặn (IP nội bộ)', `Bộ phận ${staff.boPhan} chỉ dùng được tại mạng công ty · IP: ${ip}`, ip);
        return send(res, 403, { error: `Bộ phận ${staff.boPhan} chỉ dùng được ứng dụng tại mạng công ty. IP hiện tại của bạn: ${ip}` });
      }
    }
    /* v158: thiết bị đầu tiên của từng loại tự gắn; thiết bị thứ hai
       cùng loại bị chặn TRƯỚC khi tạo phiên/tiêu PIN tạm. Ship miễn,
       Admin không bị khóa để còn gỡ/đổi thiết bị cho nhân viên. */
    const deviceGate = await enforceDevicePolicy(staff, deviceId, ua, ip, { allowRebind: true });
    if (!deviceGate.ok) {
      recordLoginLog(staff, 'Bị chặn thiết bị thứ hai');
      recordAudit(staff.name, 'Đăng nhập bị chặn (thiết bị)', deviceGate.error, ip);
      return send(res, 403, { error: deviceGate.error, code: deviceGate.code || 'DEVICE_BLOCKED', deviceKind: deviceGate.kind });
    }
    if (tempLogin && !emergencyActive('nhan_vien')) {
      /* Cờ bắt đặt PIN mới gắn lại đúng mã hồ sơ hiện tại ngay tại
         đăng nhập PIN tạm (phòng cờ cũ lệch mã sau cắt chuyển Neon):
         ghi cờ lỗi thì chưa tạo phiên/chưa tiêu PIN tạm, báo rõ để
         thử lại thay vì vào app rồi kẹt không có PIN chính. */
      try { await setPinMustChange(staff.id, true); }
      catch (e) {
        console.error('Gắn cờ bắt đổi PIN khi đăng nhập PIN tạm lỗi:', e.message);
        return send(res, 500, { error: 'Chưa đăng nhập được bằng PIN tạm, PIN tạm chưa bị dùng. Thử lại sau ít phút hoặc liên hệ Admin.' });
      }
    }
    loginFails.delete(ip);
    pinFails.delete(staff.id); // .57: đăng nhập thành công → reset bộ đếm sai PIN theo tài khoản
    /* MỘT TÀI KHOẢN — MỘT PHIÊN (v1.291126.53): đăng nhập thành công
       vô hiệu NGAY mọi phiên cũ của CHÍNH tài khoản này (áp dụng mọi
       tài khoản kể cả Admin; tài khoản khác không bị đụng). Token cũ
       bị ghi dấu "đã thay thế" để request sau nhận SESSION_REPLACED.
       Có phiên bị thay thế → ghi NHAT_KY qua recordAudit (chi tiết
       không chứa token hay thông tin nhạy cảm). */
    let replacedCount = 0;
    for (const [t, v] of sessions) {
      if (sessionStaffId(v) === staff.id) { sessions.delete(t); markReplaced(t, staff.id); replacedCount++; }
    }
    const token = crypto.randomBytes(24).toString('hex');
    const sessNow = Date.now();
    sessions.set(tokenHash(token), { staffId: staff.id, createdAt: sessNow, expiresAt: sessNow + sessionTtlMs(), lastActivityAt: sessNow }); // v2.201226.14: TTL theo sessionDays (mặc định 60 ngày) + idle theo autoLogout/autoLogoutMins
    if (tempLogin) {
      const temps = pinTempMap();
      /* Bản ghi có thể nằm dưới mã hồ sơ cũ (tra dự phòng tên+bộ
         phận): chuyển về mã hiện tại khi tiêu, để màn đặt PIN mới
         tra đúng bản ghi theo phiên. */
      const rec = temps[tempLogin.staffId] || temps[staff.id];
      if (rec && rec.hash === tempLogin.record.hash && rec.status === 'issued') {
        rec.status = 'used'; rec.usedAt = sessNow; rec.sessionHash = tokenHash(token);
        if (tempLogin.staffId !== staff.id) delete temps[tempLogin.staffId];
        temps[staff.id] = rec;
        try { await savePinTempMap(temps); } catch (e) { console.error('Đánh dấu PIN tạm đã dùng lỗi:', e.message); }
      }
      recordAudit(staff.name, 'Đăng nhập bằng PIN tạm', emergencyActive('nhan_vien') ? 'PIN tạm đã được dùng một lần lúc cầu tạm Sheets; không bắt đặt PIN mới, cờ đổi PIN giữ nguyên khi Neon trở lại' : 'PIN tạm đã được dùng một lần; tài khoản phải đặt PIN mới ngay', ip);
    }
    /* .72/.77: ghi xuyên sổ phiên xuống kho bền (cả phiên mới lẫn các
       phiên cũ vừa bị thay thế) để restart + đổi bản vẫn còn phiên
       trong hạn 60 ngày. Lỗi ghi sổ không chặn đăng nhập. */
    persistSessions().catch(e => console.error('Lưu sổ phiên (.72) lỗi:', e.message)); /* v161: phiên RAM dùng ngay, ghi bền nền */
    if (replacedCount > 0) recordAudit(staff.name, 'Đăng xuất do đăng nhập nơi khác', `Phiên cũ bị vô hiệu vì tài khoản đăng nhập trên thiết bị khác (${replacedCount} phiên)`, ip);
    recordLoginLog(staff, 'Thành công');
    recordAudit(staff.name, 'Đăng nhập', 'Thành công', ip);
    /* .57: đăng nhập BÌNH THƯỜNG không báo Admin nữa (luật .54 đã bỏ).
       Thay vào đó cập nhật SỔ THIẾT BỊ CHÍNH + chỉ báo khi BẤT
       THƯỜNG (IP nước ngoài từ thiết bị chính)
       — chạy nền qua hàng đợi riêng, không await: lỗi sổ/thông báo
       không bao giờ chặn được lần đăng nhập này. Áp dụng cho MỌI tài
       khoản kể cả Admin. */
    processLoginDevice(staff, deviceId, ua, ip);
    return send(res, 200, { token, user: publicUser(staff), version: APP_VERSION,
      unread: state.messages.filter(m => m.to === staff.name && !m.read && messageVisible(m)).length,
      session: sessionIdleInfo(tokenHash(token)) });
  }

async function adminApiGoogleConnectGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { GOOGLE_AUTH_BASE, GOOGLE_CONNECT_SCOPES, OAUTH_CLIENT_ID, OAUTH_CLIENT_SECRET, auth, canAct, crypto, googleOAuthStates, googleRedirectUri, isAdmin, redirectTo, send, sessionUserFromToken, state } = deps;

    const t = (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || String(url.searchParams.get('t') || '');
    const staff = sessionUserFromToken(t, false);
    if (!staff) return send(res, 401, { error: 'Chưa đăng nhập.' });
    /* .60: Admin hoặc tài khoản được cấp Thao tác phần Kết nối Google. */
    if (!isAdmin(staff) && !canAct(staff, 'settings-google')) return send(res, 403, { error: 'Chưa được cấp quyền thao tác phần Kết nối Google.' });
    if (!OAUTH_CLIENT_ID || !OAUTH_CLIENT_SECRET) { redirectTo(res, '/?google=error&code=not_configured'); return; }
    for (const [k, v] of googleOAuthStates) { if (!v || v.exp < Date.now()) googleOAuthStates.delete(k); }
    const stateNonce = crypto.randomBytes(24).toString('hex');
    googleOAuthStates.set(stateNonce, { staffId: staff.id, name: staff.name, exp: Date.now() + 10 * 60 * 1000 });
    const q = new URLSearchParams({
      client_id: OAUTH_CLIENT_ID, redirect_uri: googleRedirectUri(req), response_type: 'code',
      scope: GOOGLE_CONNECT_SCOPES.join(' '), access_type: 'offline', prompt: 'consent', state: stateNonce
    });
    redirectTo(res, `${GOOGLE_AUTH_BASE}/o/oauth2/v2/auth?${q.toString()}`);
    return;
  }

async function adminApiGoogleCallbackGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { GOOGLE_USERINFO_URL, OAUTH_CLIENT_ID, OAUTH_CLIENT_SECRET, TOKEN_URL, clientIp, googleOAuthStates, googleRedirectUri, httpRequest, nowText, recordAudit, redirectTo, setSettingJson } = deps;
  let { connTokenCache } = deps;

  try {
    const fail = code => redirectTo(res, `/?google=error&code=${code}`);
    try {
      const gErr = url.searchParams.get('error');
      if (gErr) { console.error('Google trả lỗi ở bước đồng ý:', gErr); return fail(gErr === 'access_denied' ? 'access_denied' : 'google_error'); }
      const code = url.searchParams.get('code') || '';
      const st = url.searchParams.get('state') || '';
      const bound = googleOAuthStates.get(st);
      if (bound) googleOAuthStates.delete(st); // state chỉ dùng 1 lần, đúng hay sai đều huỷ
      if (!bound || bound.exp < Date.now() || !code) return fail('bad_state');
      const body = [
        ['code', code], ['client_id', OAUTH_CLIENT_ID], ['client_secret', OAUTH_CLIENT_SECRET],
        ['redirect_uri', googleRedirectUri(req)], ['grant_type', 'authorization_code']
      ].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      const r = await httpRequest(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
      let j = {}; try { j = JSON.parse(r.text || '{}'); } catch { /* giữ rỗng */ }
      if (r.status !== 200 || !j.access_token) {
        console.error('Đổi code kết nối Google lỗi:', r.status, String(r.text || '').slice(0, 200));
        return fail(String(j.error || '') === 'redirect_uri_mismatch' ? 'redirect_mismatch' : 'exchange_failed');
      }
      if (!j.refresh_token) { console.error('Google không trả refresh token ở lần kết nối này.'); return fail('no_refresh'); }
      const ui = await httpRequest(GOOGLE_USERINFO_URL, { headers: { Authorization: `Bearer ${j.access_token}` } });
      let uj = {}; try { uj = JSON.parse(ui.text || '{}'); } catch { /* giữ rỗng */ }
      const email = String(uj.email || '').trim();
      if (ui.status !== 200 || !email) { console.error('Lấy email tài khoản Google lỗi:', ui.status, String(ui.text || '').slice(0, 160)); return fail('userinfo_failed'); }
      /* GHI ĐÈ kết nối cũ nếu có — tại một thời điểm chỉ 1 tài khoản. */
      await setSettingJson('google_connection', { refreshToken: String(j.refresh_token), email, at: nowText(), by: bound.name });
      connTokenCache = { token: '', exp: 0 };
      recordAudit(bound.name, 'Kết nối Google', `Đã kết nối tài khoản ${email} làm tài khoản Google của app (thay thế kết nối trước nếu có)`, clientIp(req));
      redirectTo(res, '/?google=connected');
      return;
    } catch (e) { console.error('Callback kết nối Google lỗi:', e.message); return fail('unknown'); }
  
  } finally { if (deps.__set_connTokenCache) deps.__set_connTokenCache(connTokenCache); }
}

async function adminApiLocGateVerifyPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { clientIp, locGateAudit, locGateRequired, persistSessions, readBody, send, sessionRec, sessions, tokenHash, validateLocFix } = deps;

    if (!locGateRequired(user)) return send(res, 200, { ok: true, required: false });
    const b = await readBody(req).catch(() => ({}));
    const key = tokenHash((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
    const rec = sessionRec(sessions.get(key));
    if (!rec) return send(res, 401, { error: 'Chưa đăng nhập.' });
    const ip = clientIp(req);
    if (b && (b.status === 'denied' || b.status === 'unavailable' || b.status === 'unsupported' || b.status === 'timeout')) {
      delete rec.locVerifiedAt; sessions.set(key, rec);
      persistSessions().catch(() => { /* khóa vẫn áp trong bộ nhớ */ });
      locGateAudit(user, 'Đăng nhập bị chặn (vị trí)', b.status === 'denied' ? 'Quyền vị trí bị chặn/tắt trong lúc dùng app — app khóa cứng' : 'Mất tín hiệu định vị trong lúc dùng app — app khóa cứng', ip);
      return send(res, 403, { error: 'Bật vị trí để vào app.', code: 'LOC_REQUIRED' });
    }
    const v = validateLocFix(b);
    if (!v.ok) {
      locGateAudit(user, 'Đăng nhập bị chặn (vị trí)', 'Chưa đạt cổng vị trí: ' + v.reason, ip);
      return send(res, 403, { error: 'Chưa lấy được vị trí đủ tươi và chính xác. Bật định vị rồi thử lại.', code: 'LOC_REQUIRED', reason: v.reason });
    }
    /* Chống nhảy vị trí giả: cùng phiên vừa đạt ở một nơi mà điểm mới
       cách quá xa trong thời gian quá ngắn thì chặn + ghi nhật ký. */
    if (rec.locVerifiedAt && Number.isFinite(rec.locLat)) {
      const dLat = (v.lat - rec.locLat) * 111320, dLng = (v.lng - rec.locLng) * 111320 * Math.cos(v.lat * Math.PI / 180);
      const distM = Math.hypot(dLat, dLng), dtH = Math.max((Date.now() - rec.locVerifiedAt) / 3600000, 1 / 3600);
      if (distM > 5000 && distM / 1000 / dtH > 300) {
        locGateAudit(user, 'Đăng nhập bị chặn (vị trí)', 'Nghi giả vị trí: nhảy ' + Math.round(distM / 1000) + ' km trong ' + Math.max(1, Math.round(dtH * 60)) + ' phút', ip);
        return send(res, 403, { error: 'Vị trí thay đổi bất thường. Kiểm tra định vị rồi thử lại.', code: 'LOC_REQUIRED', reason: 'nhảy vị trí bất thường' });
      }
    }
    const firstVerify = !rec.locVerifiedAt || Date.now() - rec.locVerifiedAt > 10 * 60000;
    rec.locVerifiedAt = Date.now(); rec.locLat = v.lat; rec.locLng = v.lng; rec.locAcc = v.acc; rec.locTs = v.ts;
    sessions.set(key, rec);
    persistSessions().catch(() => { /* đạt cổng vẫn áp trong bộ nhớ */ });
    if (firstVerify) locGateAudit(user, 'Đăng nhập — vị trí đạt', 'Tọa độ ' + v.lat.toFixed(5) + ', ' + v.lng.toFixed(5) + ' · sai số ' + v.acc + 'm', ip);
    return send(res, 200, { ok: true, required: true, acc: v.acc });
  }

async function adminApiLogoutPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { persistSessions, pushDeleteSession, send, sessions, tokenHash } = deps;
  const sessionHash = tokenHash((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
  sessions.delete(sessionHash);
  /* June 27/12/2026: đăng xuất xóa đăng ký push của đúng phiên/máy,
     máy không nhận thêm thông báo. Lỗi xóa push không chặn đăng xuất;
     pushNotifyRows cũng chỉ gửi cho phiên còn sống. */
  if (pushDeleteSession) {
    try { await pushDeleteSession(sessionHash); } catch { /* không chặn đăng xuất */ }
  }
  try { await persistSessions(); } catch { /* lỗi ghi sổ phiên không chặn đăng xuất */ }
  return send(res, 200, { ok: true });
}

async function adminApiSessionActivityPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { SESSION_IDLE_MS, fmtDur, persistSessionActivity, send, sessionIdleInfo, sessionIdleMs, sessionRec, sessions, tokenHash } = deps;

    /* Client chỉ gọi khi có thao tác thật; auth() ở trên đã kiểm hạn
       trước khi gia hạn, nên chạm sau 30 phút không hồi sinh phiên. */
    const key = tokenHash((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
    const rec = sessionRec(sessions.get(key));
    if (!rec) return send(res, 401, { error: `Đã tự đăng xuất do ${fmtDur(sessionIdleMs() || SESSION_IDLE_MS)} không sử dụng — vui lòng đăng nhập lại.`, code: 'SESSION_IDLE_EXPIRED' });
    rec.lastActivityAt = Date.now(); sessions.set(key, rec);
    persistSessionActivity(key).catch(e => console.error('Lưu mốc hoạt động phiên lỗi:', e.message));
    return send(res, 200, { ok: true, session: sessionIdleInfo(key, rec) });
  }

async function adminApiMeHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { publicUser, send, sessionIdleInfo, tokenHash } = deps;

    return send(res, 200, { user: publicUser(user), session: sessionIdleInfo(tokenHash((req.headers.authorization || '').replace(/^Bearer\s+/i, ''))) });
  }

async function adminApiAdminMigrateKhoPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, isAdmin, mergeNhanVienCuRun, migrateDeptRun, readBody, send } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới sao chép Neon.' });
    const b = await readBody(req); const mode = String(b.mode || '');
    const dept = String(b.dept || 'nhan_vien');
    if (dept !== 'nhan_vien') return send(res, 400, { error: 'Kho đã chạy vitot-kho-2, công cụ sao chép Kho đã cắt. Chỉ còn sao chép Nhân viên.' });
    if (!['inventory','copy','sync','verify','merge-inventory','merge'].includes(mode)) return send(res, 400, { error: 'Chế độ không rõ: merge-inventory | merge.' });
    try { const out = (mode === 'merge-inventory' || mode === 'merge')
        ? await mergeNhanVienCuRun(mode === 'merge' ? 'merge' : 'inventory')
        : await migrateDeptRun(dept, mode);
      audit(req, user, 'Neon Nhân viên — ' + mode, mode === 'merge'
        ? `Gộp phần thiếu Neon cũ → Nhân viên-2: thêm ${out.insertedTotal} dòng, bỏ qua trùng khóa phụ ${out.skippedConflictTotal}, không ghi đè/không xóa · ` + out.tables.map(t => t.table + ' thiếu ' + (t.missing == null ? '?' : t.missing) + ' thêm ' + t.inserted).join('; ')
        : mode === 'merge-inventory' ? `Kiểm kê phần thiếu Neon cũ → Nhân viên-2: còn thiếu ${out.totalMissing} dòng`
        : `Bảng ${out.tables.length} · ${mode}`);
      return send(res, 200, out); }
    catch (e) { return send(res, 400, { error: e.message }); }
  }

async function adminApiDb4StatusGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { db4Status, isAdmin, send } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới xem trạng thái cơ sở dữ liệu.' });
    return send(res, 200, await db4Status());
  }

async function adminApiDb4MigratePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DB4_LABEL, DB4_ORDER, audit, db4Migrate, deptBridge, isAdmin, pinMatches, readBody, send } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới chuyển bộ phận sang Neon mới.' });
    const b = await readBody(req); const dept = String(b.dept || '');
    if (!DB4_ORDER.includes(dept)) return send(res, 400, { error: 'Bộ phận không hợp lệ (ship/kho/sale/nhan_vien).' });
    if (!deptBridge(dept) && (!String(b.reason || '').trim() || !(await pinMatches(user.pin, b.pin))))
      return send(res, 400, { error: 'Bộ phận đang chạy Neon — nạp lại bắt buộc lý do + nhập lại PIN Admin.' });
    try { const out = await db4Migrate(dept, user.name); audit(req, user, 'Chuyển ' + DB4_LABEL[dept] + ' sang Neon riêng', `KC hợp nhất ${out.kc.merged} · trùng ${out.kc.skipped} · chờ ${out.kc.waiting}`); return send(res, 200, out); }
    catch (e) { return send(res, 400, { error: e.message }); }
  }

async function adminApiDb4RollbackPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DB4_LABEL, audit, db4Rollback, isAdmin, readBody, send } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới quay lui bộ phận về Sheets.' });
    const b = await readBody(req); const dept = String(b.dept || '');
    try { const out = await db4Rollback(dept); audit(req, user, 'Quay lui ' + DB4_LABEL[dept] + ' về Sheets', 'Cầu tạm từng bộ phận'); return send(res, 200, out); }
    catch (e) { return send(res, 400, { error: e.message }); }
  }

async function adminApiEmergencyStatusGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { emergencyAllRows, emergencyMode, isAdmin, send } = deps;

      const all = await emergencyAllRows().catch(() => []);
      const visible = isAdmin(user) ? all : all.filter(r => r.dept === user.dept);
      const pending = visible.filter(r => r.syncStatus !== 'merged');
      const byDept = {};
      for (const r of pending) byDept[r.dept] = (byDept[r.dept] || 0) + 1;
      return send(res, 200, { ok: true, emergency: true, since: emergencyMode.since,
        pending: pending.length, byDept, rows: pending.slice(0, 300),
        message: '' });
    }

async function adminApiEmergencyMergePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, emergencyMergeToPg, isAdmin, send } = deps;

      if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới hợp nhất dữ liệu khẩn cấp.' });
      try { const out = await emergencyMergeToPg(user.name); audit(req, user, 'Hợp nhất dữ liệu khẩn cấp', `Tổng ${out.total} · đã hợp nhất ${out.merged} · bỏ qua trùng ${out.skipped} · xung đột ${out.conflicts.length}`); return send(res, 200, out); }
      catch (e) { return send(res, 503, { error: 'Cơ sở dữ liệu chưa trở lại — dữ liệu khẩn cấp vẫn nằm an toàn trên Google Sheet.', detail: e.message }); }
    }

async function adminEmergencyApiEmergencyAssignPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, emergencyRecord, isAdmin, readBody, send, shipPosClaimKey, shipPosClaims, shipPosClaimsSave, shipUnclaimForget, shipUnclaimRemember, shipnoteAfterHold, state } = deps;

      if (!(isAdmin(user) || canAct(user, 'vandon')))
        return send(res, 403, { error: 'Chỉ Vận đơn hoặc Admin mới gán ship.' });
      const b = await readBody(req);
      const orderId = Number(b.orderId) || 0, shopId = Number(b.shopId) || 20000801;
      const ship = state.staff.find(x => x.id === String(b.shipId || '') && x.active);
      if (!orderId || !ship) return send(res, 400, { error: 'Thiếu mã đơn hoặc ship không hợp lệ.' });
      const claims = shipPosClaims();
      claims[shipPosClaimKey(shopId, orderId)] = { shopId, orderId, shipId: ship.id, shipName: ship.name,
        at: new Date().toISOString(), holdFromStatus: 9, claimMethod: 'vandon-assign', assignedBy: user.name };
      await shipPosClaimsSave(claims);
      /* v18: gán khẩn cấp ghi ghi chú Ship trực tiếp; lỗi bỏ gán. */
      const emergencyNote = await shipnoteAfterHold({ req, user, shipId: ship.id, shipName: ship.name, shopId, orderId, histRow: null });
      if (!emergencyNote || (emergencyNote.status !== 'ok' && !emergencyNote.untracked)) {
        delete claims[shipPosClaimKey(shopId, orderId)];
        await shipPosClaimsSave(claims).catch(() => {});
        shipUnclaimRemember(shopId, orderId, ship.id);
        return send(res, 502, { error: 'Chưa ghi được POS, thử lại sau.', code: 'POS_WRITE_FAILED' });
      }
      shipUnclaimForget(shopId, orderId);
      const rec = await emergencyRecord({ dept: 'vandon', action: 'assign-ship', user, objectId: orderId,
        payload: { shopId, shipId: ship.id, shipName: ship.name, clientOpId: b.clientOpId || '' } });
      return send(res, 200, { ok: true, emergency: true, kc: rec.id, orderId, shipId: ship.id, shipName: ship.name, posNoteStatus: emergencyNote.status || 'failed', posNoteVerified: !!emergencyNote.verified, posNoteViaKey: emergencyNote.viaKey || '' });
    }

async function adminEmergencyApiVandonOverviewGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canAct, emergencyLedgerRows, isAdmin, send } = deps;

      if (!(isAdmin(user) || canAct(user, 'vandon') || user.dept === 'thungan'))
        return send(res, 403, { error: 'Chỉ Vận đơn, Thu ngân hoặc Admin mới xem mục này.' });
      const rows = await emergencyLedgerRows().catch(() => []);
      return send(res, 200, { ok: true, emergency: true, rows: rows.slice(0, 300),
        totalCod: rows.filter(r => r.action === 'received').reduce((a, r) => a + (r.cod || 0), 0),
        note: 'Số liệu cũ trên cơ sở dữ liệu: Chưa có dữ liệu lúc chạy tạm.' });
    }

async function adminApiBootstrapHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { refreshHr, send, state } = deps;

    if (state.staff.length) refreshHr(false).catch(() => {}); else await refreshHr(false); /* v161: có dữ liệu RAM thì trả ngay, làm mới nền */
    const boot = buildBootstrapPayload();
    /* v162: giao diện mới chỉ dùng user/version/staff/navLabels/prefs/
       unread/locGate — compact bỏ danh mục tính năng tĩnh + trường
       thừa đã có ở bootstrap đầy đủ cho giao diện cũ. */
    if (url.searchParams.get('compact') === '1') {
      return send(res, 200, { user: boot.user, version: boot.version, minVersion: boot.minVersion,
        emergency: boot.emergency, locGateEnabled: boot.locGateEnabled, navLabels: boot.navLabels,
        prefs: boot.prefs, unread: boot.unread, staff: boot.staff, workSchedule: boot.workSchedule });
    }
    return send(res, 200, boot);
  }

async function adminApiBootstrapVersionGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { APP_MIN_VERSION, APP_VERSION, bootstrapSigCache, crypto, refreshHr, send, state } = deps;

    if (state.staff.length) refreshHr(false).catch(() => {}); else await refreshHr(false);
    /* .75 A4: đệm chữ ký theo người dùng 10 giây — poll 30 giây của
       mọi client không còn dựng payload + băm lại mỗi lượt; thay đổi
       thật chậm nhất 10 giây mới lộ sig mới (client poll 30 giây). */
    const nowMs = Date.now();
    const cachedSig = bootstrapSigCache.get(user.id);
    if (cachedSig && cachedSig.version === APP_VERSION && cachedSig.minVersion === APP_MIN_VERSION && nowMs - cachedSig.at < 10000) {
      return send(res, 200, { sig: cachedSig.sig, version: APP_VERSION, minVersion: APP_MIN_VERSION });
    }
    const sig = crypto.createHash('sha1').update(JSON.stringify(buildBootstrapPayload())).digest('hex');
    bootstrapSigCache.set(user.id, { sig, version: APP_VERSION, minVersion: APP_MIN_VERSION, at: nowMs });
    return send(res, 200, { sig, version: APP_VERSION, minVersion: APP_MIN_VERSION });
  }

async function adminApiRealtimeGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { APP_MIN_VERSION, APP_VERSION, attIsManager, attLocStatusFor, attLocSweepChecks, crypto, isAdmin, isDirector, messageKind, messageVisible, send, shipClaimsRefresh, shipClaimsRevision, staffSafeText, state, weighCfg, weighRevision, weighSaleVoiceEvents, weighUnackedAlert } = deps;

    const mine = state.messages.filter(m => m.to === user.name && messageVisible(m));
    const unread = mine.filter(m => !m.read).length;
    const recent = mine.slice(0, 20).map(m => ({
      key: String(m.id || m.row || '') + '|' + String(m.time || '') + '|' + String(m.from || '') + '|' + String(m.content || ''),
      time: String(m.time || ''), from: String(m.from || ''),
      content: attIsManager(user) ? String(m.content || '') : staffSafeText(m.content),
      kind: messageKind(m),
      read: !!m.read
    }));
    /* v150 delta: client gửi msgRev của lượt trước; thông báo không
       đổi thì không gửi lại 20 dòng mỗi 1–3 giây. Client cũ không
       gửi msgRev vẫn nhận đủ messages như cũ. */
    const msgRev = crypto.createHash('sha1')
      .update(unread + '|' + recent.map(m => m.key + '|' + (m.read ? 1 : 0)).join('\n'))
      .digest('hex').slice(0, 16);
    const msgChanged = String(url.searchParams.get('msgRev') || '') !== msgRev;
    let weigh = null;
    if (user.dept === 'kho' || isAdmin(user)) { /* v3.12: Admin cũng nhận loa (June test bằng Admin, máy loa có thể đăng nhập Admin) */
      const rows = await weighUnackedAlert().catch(() => []);
      weigh = {
        unackedCount: rows.length,
        unackedIds: rows.map(r => r.id),
        unackedCodes: rows.map(r => r.code),
        remindSec: weighCfg().remindSec
      };
    }
    /* Chỉ gọi đúng phần của bộ phận: loa ĐÃ NHẬN/ĐÃ CÂN + vị trí
       online là của Sale; Kho/Ship không nhận/không chờ các phần đó. */
    const isSale = user.dept === 'sale';
    const weighVoice = isSale ? await weighSaleVoiceEvents(user).catch(() => []) : [];
    if (isSale || isAdmin(user)) await attLocSweepChecks().catch(() => {});
    else attLocSweepChecks().catch(() => {}); /* quét nền thưa 10s, không chặn phản hồi Kho/Ship */
    let shipRev = '';
    if (user.dept === 'ship' || user.dept === 'vandon' || isAdmin(user) || isDirector(user)) {
      await shipClaimsRefresh(false).catch(() => {});
      shipRev = shipClaimsRevision();
    }
    const out = {
      ok: true, version: APP_VERSION, minVersion: APP_MIN_VERSION,
      unread, msgRev, weigh, weighRev: weighRevision, shipRev
    };
    if (msgChanged) out.messages = recent;
    if (isSale) { out.weighVoice = weighVoice; out.attLoc = attLocStatusFor(user); }
    return send(res, 200, out);
  }

async function adminApiAdminOrdersGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_STATUS_LABELS, POS_ST_PAID, POS_ST_RECEIVED, fetchShipPosOrdersCached, isAdmin, posFullPhone, posSyncCfg, send, shipHistIsFailed, shipLocal119, storedPhoneInfo, todayKey } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới có quyền này.' });
    const tk = todayKey();
    const emptyMilestones = () => ({ claimedAt: '', shipConfirmedAt: '', vandonConfirmedAt: '', endedAt: '' });
    const byId = new Map();
    let hadError = false;
    try {
      /* Nguồn A — giàu nhất */
      try {
        const cfg = posSyncCfg();
        if (cfg.apiKey) {
          const cards = await fetchShipPosOrdersCached(cfg.apiKey, cfg.shopId);
          for (const c of cards) {
            const id = String(c.id);
            if (!id || byId.has(id)) continue;
            byId.set(id, {
              id, time: String(c.createdAt || ''), statusKey: 'waiting', statusLabel: 'Chờ chuyển hàng', pill: 'amber',
              customer: String(c.customer || ''), phone: posFullPhone(c.phone), phoneStatus: c.phoneStatus || storedPhoneInfo(c.phone).phoneStatus, address: String(c.address || ''),
              cod: (c.cod === undefined ? null : c.cod), prepaid: (c.prepaid === undefined ? null : c.prepaid),
              items: Array.isArray(c.items) ? c.items : [], itemsLength: Number(c.itemsLength) || (Array.isArray(c.items) ? c.items.length : 0),
              shipLabel: '', partnerName: String(c.partnerName || ''), milestones: emptyMilestones()
            });
          }
        }
      } catch (e) { hadError = true; console.error('.46 admin/orders: nguồn A (hồ POS đệm) lỗi — bỏ qua nguồn A:', e.message); }
      /* Nguồn B — lịch sử ship RAM v119 */
      {
        try {
          const rows = shipLocal119.history.filter(r =>
            r.claimed_date === tk || r.ship_confirmed_date === tk || r.ended_date === tk);
          for (const r of rows) {
            const id = String(r.pos_order_id);
            if (!id) continue;
            const milestones = { claimedAt: String(r.claimed_at || ''), shipConfirmedAt: String(r.ship_confirmed_at || ''), vandonConfirmedAt: String(r.vandon_confirmed_at || ''), endedAt: String(r.ended_at || '') };
            const shipLabel = r.ship_name ? `Ship nhà · ${r.ship_name}` : '';
            const existing = byId.get(id);
            if (existing) { /* A giàu hơn về khách/sản phẩm — chỉ bổ sung mốc + ship từ B */
              existing.milestones = milestones;
              if (!existing.shipLabel) existing.shipLabel = shipLabel;
              continue;
            }
            let statusKey, statusLabel, pill;
            if (r.unclaimed_at) { statusKey = 'other'; statusLabel = 'Đã hủy nhận'; pill = 'grey'; }
            else if (r.ended_at) {
              if (shipHistIsFailed(r)) { statusKey = 'other'; statusLabel = POS_STATUS_LABELS[Number(r.pos_status)] || String(r.pos_status_name || 'Kết thúc'); pill = 'red'; }
              else if ([POS_ST_RECEIVED, POS_ST_PAID].includes(Number(r.pos_status))) { statusKey = 'delivered'; statusLabel = 'Đã giao'; pill = 'green'; }
              else { statusKey = 'other'; statusLabel = POS_STATUS_LABELS[Number(r.pos_status)] || String(r.pos_status_name || 'Kết thúc'); pill = 'grey'; }
            } else if (Number(r.pos_status) === 2) { statusKey = 'delivering'; statusLabel = 'Đang giao'; pill = 'amber'; }
            else { statusKey = 'waiting'; statusLabel = 'Chờ chuyển hàng'; pill = 'amber'; }
            byId.set(id, {
              id, time: String(r.ship_confirmed_at || r.claimed_at || r.ended_at || ''), statusKey, statusLabel, pill,
              customer: String(r.customer_name || ''), ...storedPhoneInfo(r.customer_phone), address: String(r.address || ''),
              cod: (r.cod === null || r.cod === undefined) ? null : Number(r.cod), prepaid: null,
              items: [], itemsLength: 0, shipLabel, partnerName: '', milestones
            });
          }
        } catch (e) { hadError = true; console.error('.46 admin/orders: nguồn B (ship_order_history) lỗi — bỏ qua nguồn B:', e.message); }
        /* Nguồn C — số liệu ship đã đồng bộ, chỉ đơn chưa có ở A/B */
        try {
          const rows = [...shipLocal119.stats.values()].filter(r =>
            r.stat_date === tk && [POS_ST_RECEIVED, POS_ST_PAID].includes(Number(r.status)));
          for (const r of rows) {
            const id = String(r.pos_order_id);
            if (!id || byId.has(id)) continue;
            const shipName = String(r.ship_name || r.claimed_ship_name || '').trim();
            byId.set(id, {
              id, time: String(r.status_at || r.received_at || ''), statusKey: 'delivered', statusLabel: 'Đã giao', pill: 'green',
              customer: '', phone: '', address: '',
              cod: (r.cod === null || r.cod === undefined) ? null : Number(r.cod), prepaid: (r.prepaid === null || r.prepaid === undefined) ? null : Number(r.prepaid),
              items: [], itemsLength: 0,
              shipLabel: shipName ? `Ship nhà · ${shipName}` : String(r.partner_name || ''), partnerName: String(r.partner_name || ''), milestones: emptyMilestones()
            });
          }
        } catch (e) { hadError = true; console.error('.46 admin/orders: nguồn C (ship_stats_orders) lỗi — bỏ qua nguồn C:', e.message); }
      }
    } catch (e) {
      console.error('.46 admin/orders lỗi:', e.message);
      return send(res, 200, { date: tk, confirmSource: 'none', counts: { all: 0, confirm: 0, waiting: 0, delivering: 0, delivered: 0 }, orders: [], truncated: false, error: true });
    }
    const allOrders = [...byId.values()].sort((a, b) => {
      const ta = Date.parse(a.time || ''), tb = Date.parse(b.time || '');
      if (Number.isFinite(ta) && Number.isFinite(tb)) return tb - ta;
      return String(b.time || '').localeCompare(String(a.time || ''));
    });
    const truncated = allOrders.length > 300;
    const orders = allOrders.slice(0, 300);
    const counts = { all: orders.length, confirm: 0, waiting: 0, delivering: 0, delivered: 0 };
    for (const o of orders) if (counts[o.statusKey] !== undefined) counts[o.statusKey]++;
    return send(res, 200, { date: tk, confirmSource: 'none', counts, orders, truncated, ...(hadError ? { error: true } : {}) });
  }

async function adminApiAdminOnlineGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { accountDevices, adminOnlineCounts, audit, auditTimeKey, dbEnsureSysSchema, dbQuery, deviceExemptDept, deviceExtras, isAdmin, send, sessionIdleMs, sessionRec, sessionStaffId, sessions, state, sysPgActive } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới có quyền này.' });
    const updatedAt = new Date().toISOString();
    const oc = adminOnlineCounts();
    const rows = [];
    try {
      const onlineIds = new Set([...sessions.entries()].filter(([, v]) => { const r = sessionRec(v); return r && r.expiresAt > Date.now() && (sessionIdleMs() === 0 || r.lastActivityAt + sessionIdleMs() > Date.now()); }).map(([, v]) => sessionStaffId(v)));
      const onlineStaff = state.staff.filter(s => s.active && onlineIds.has(s.id));
      /* loginAt từ bảng sessions PG (nếu có) */
      const pgLoginAt = new Map();
      if (sysPgActive()) {
        try {
          await dbEnsureSysSchema();
          const r = await dbQuery('SELECT staff_id, MIN(created_at) AS login_at FROM sessions GROUP BY staff_id');
          for (const row of r.rows) {
            const v = row.login_at;
            pgLoginAt.set(String(row.staff_id), v instanceof Date ? v.toISOString() : String(v || ''));
          }
        } catch (e) { console.error('.46 admin/online: đọc sessions PG lỗi — rơi về audit:', e.message); }
      }
      const book = accountDevices();
      const uaShort = ua => {
        const s = String(ua || '');
        if (s.includes('iPhone')) return 'iPhone';
        if (s.includes('Android')) return 'Android';
        if (s.includes('Windows')) return 'Windows';
        if (s.includes('Mac')) return 'Mac';
        return '';
      };
      for (const s of onlineStaff) {
        /* audit của nhân viên này (account = tên nhân viên trong state.audit) */
        let loginAuditKey = '', loginAuditVal = '', lastKey = '', lastVal = '';
        for (const a of state.audit) {
          if (!a || a.account !== s.name) continue;
          const k = auditTimeKey(a.time);
          if (!k) continue;
          if (k > lastKey) { lastKey = k; lastVal = a.time; }
          if (a.action === 'Đăng nhập' && a.detail === 'Thành công' && k > loginAuditKey) { loginAuditKey = k; loginAuditVal = a.time; }
        }
        let loginAt = pgLoginAt.get(String(s.id)) || '';
        if (!loginAt && loginAuditVal) loginAt = loginAuditVal;
        let lastActivity = lastVal || '';
        if (loginAt && (!lastActivity || auditTimeKey(lastActivity) < auditTimeKey(loginAt))) lastActivity = loginAt;
        /* thiết bị: slot có lastSeen mới nhất */
        let device = '—';
        const rec = book[s.id];
        if (rec && typeof rec === 'object') {
          let best = null;
          for (const kind of ['pc', 'mobile']) {
            const slot = rec[kind];
            if (!slot || !slot.deviceId) continue;
            const k = auditTimeKey(slot.lastSeen || '');
            if (!best || k > best.k) best = { kind, slot, k };
          }
          if (best) {
            const label = best.kind === 'pc' ? 'PC' : 'Điện thoại';
            const short = uaShort(best.slot.ua);
            device = short ? `${label} · ${short}` : label;
            const blockedDev = !deviceExemptDept(s) && (deviceExtras().blocked || []).some(x => x.staffId === s.id);
            device += deviceExemptDept(s) ? ' · Miễn thiết bị chính' : (blockedDev ? ' · Thiết bị chính · có thiết bị thứ hai bị chặn' : ' · Thiết bị chính');
          }
        }
        rows.push({ staffId: s.id, name: s.name, dept: s.boPhan, deptKey: s.dept, device, loginAt, lastActivity });
      }
      rows.sort((a, b) => auditTimeKey(b.lastActivity).localeCompare(auditTimeKey(a.lastActivity)));
    } catch (e) {
      console.error('.46 admin/online lỗi:', e.message);
      return send(res, 200, { online: oc.online, total: oc.total, updatedAt, rows: [], error: true });
    }
    return send(res, 200, { online: oc.online, total: oc.total, updatedAt, rows });
  }

async function adminApiAdminCustomersGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbConfigured, dbEnsureKhoSchema, dbQuery, isAdmin, send, todayKey } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới có quyền này.' });
    const tk = todayKey();
    let month = String(url.searchParams.get('month') || tk.slice(0, 7));
    if (!/^\d{4}-\d{2}$/.test(month)) month = tk.slice(0, 7);
    const windowNote = 'Khách mới = lần đầu xuất hiện trong dữ liệu đơn đã đồng bộ (lưu 3 tháng)';
    const metaBase = { windowNote, source: 'pos_received_orders — đơn Đã nhận/Đã thu tiền đã đồng bộ' };
    if (!dbConfigured()) return send(res, 200, { month, empty: true, reason: 'Chưa có dữ liệu đơn đã đồng bộ', meta: { ...metaBase, skipped: 0 } });
    try {
      await dbEnsureKhoSchema();
      /* v44: chỉ cửa sổ 3 tháng + đệm 5 phút, không kéo toàn
         bảng pos_received_orders mỗi lượt Admin mở. */
      const since44 = new Date(Date.now() - 92 * 86400000)
        .toISOString().slice(0, 10);
      if (!global.__vtCustCache44
          || Date.now() - global.__vtCustCache44.at > 300000
          || global.__vtCustCache44.since !== since44) {
        const fresh44 = (await dbQuery(
          'SELECT date_key, customer_name, customer_phone, total_amount, source FROM pos_received_orders WHERE date_key >= $1 ORDER BY date_key, id',
          [since44], 'kho')).rows;
        global.__vtCustCache44 = { at: Date.now(), since: since44, rows: fresh44 };
      }
      const rows = global.__vtCustCache44.rows;
      if (!rows.length) return send(res, 200, { month, empty: true, reason: 'Chưa có dữ liệu đơn đã đồng bộ', meta: { ...metaBase, skipped: 0 } });
      const channelOf = src => {
        const m = String(src || '').match(/\(([^()]*)\)\s*$/);
        const inner = (m ? m[1] : '').toLowerCase();
        if (inner.includes('facebook')) return 'Facebook';
        if (inner.includes('zalo')) return 'Zalo';
        return 'Khác';
      };
      const custKey = r => {
        const phone = String(r.customer_phone || '').replace(/[\s.\-()]/g, '');
        if (phone) return 'p:' + phone;
        const name = String(r.customer_name || '').trim().toLowerCase().replace(/\s+/g, ' ');
        return name ? 'name:' + name : '';
      };
      let skipped = 0;
      const byCust = new Map(); /* key -> { firstDate, firstRow, rows: [] } */
      for (const r of rows) {
        const dk = String(r.date_key || '').slice(0, 10);
        if (!dk) { skipped++; continue; }
        const k = custKey(r);
        if (!k) { skipped++; continue; }
        let c = byCust.get(k);
        if (!c) { c = { firstDate: dk, firstRow: r, rows: [] }; byCust.set(k, c); }
        if (dk < c.firstDate) { c.firstDate = dk; c.firstRow = r; }
        c.rows.push(r);
      }
      const monthStart = month + '-01';
      let newCustomers = 0, returningCustomers = 0, repeat14Count = 0;
      const chanAgg = new Map(['Facebook', 'Zalo', 'Khác'].map(ch => [ch, { channel: ch, newCustomers: 0, returningCustomers: 0, revenue: 0 }]));
      const newFirstAmounts = [], returningAmounts = [];
      const dayMs = d => Date.parse(d + 'T12:00:00Z');
      for (const c of byCust.values()) {
        const inMonth = c.rows.filter(r => String(r.date_key || '').slice(0, 7) === month);
        if (!inMonth.length) continue;
        const isNew = c.firstDate.slice(0, 7) === month;
        const isReturning = c.firstDate < monthStart;
        if (!isNew && !isReturning) continue;
        /* kênh phân loại khách = kênh của đơn đầu tiên TRONG THÁNG của khách */
        const firstInMonth = inMonth.slice().sort((a, b) => String(a.date_key).localeCompare(String(b.date_key)))[0];
        const agg = chanAgg.get(channelOf(firstInMonth.source));
        if (isNew) {
          newCustomers++; agg.newCustomers++;
          newFirstAmounts.push(Number(c.firstRow.total_amount) || 0);
          /* quay lại trong 14 ngày: đơn thứ hai (toàn bảng) cách đơn đầu ≤ 14 ngày */
          const sortedDates = c.rows.map(r => String(r.date_key).slice(0, 10)).sort();
          if (sortedDates.length >= 2 && (dayMs(sortedDates[1]) - dayMs(sortedDates[0])) <= 14 * 86400000) repeat14Count++;
        } else { returningCustomers++; agg.returningCustomers++; }
        for (const r of inMonth) {
          /* doanh thu kênh = theo kênh của TỪNG đơn trong tháng */
          chanAgg.get(channelOf(r.source)).revenue += Number(r.total_amount) || 0;
          /* đơn KHÔNG phải đơn đầu (toàn cục) của khách → nhóm quay lại cho AOV */
          if (r !== c.firstRow) returningAmounts.push(Number(r.total_amount) || 0);
        }
        if (isReturning) { /* mọi đơn trong tháng của khách quay lại đều không phải đơn đầu — đã cộng ở vòng trên */ }
      }
      const avg = arr => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;
      const newAvg = avg(newFirstAmounts), returningAvg = avg(returningAmounts);
      const aov = {
        newAvg, returningAvg,
        diffPct: (newAvg !== null && returningAvg !== null && newAvg !== 0) ? +(((returningAvg - newAvg) / newAvg) * 100).toFixed(1) : null
      };
      return send(res, 200, {
        month, empty: false,
        summary: { newCustomers, returningCustomers, repeat14Pct: newCustomers ? +((repeat14Count / newCustomers) * 100).toFixed(1) : 0 },
        byChannel: [...chanAgg.values()], aov,
        meta: { ...metaBase, skipped }
      });
    } catch (e) {
      console.error('.46 admin/customers lỗi:', e.message);
      return send(res, 200, { month, empty: true, reason: 'Chưa có dữ liệu đơn đã đồng bộ', error: true, meta: { ...metaBase, skipped: 0 } });
    }
  }

async function adminApiSettingsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEFAULT_PHOTO_FOLDER, DRY_RUN, GOOGLE_CALLBACK_CANONICAL, KHO_PHOTO_FOLDER_NAME, OAUTH_CLIENT_ID, OAUTH_CLIENT_SECRET, SALE_FILE_TITLE, WRITABLE, archiveExportCfg, archiveLastRun, attCfg, attIpIsCompany, attList, attSaveCfg, autoLogoutEnabled, autoLogoutMins, blockForeignLoginEnabled, canDo, clientIp, connIds, creds, dbConfigured, dbUrlPooler, deliveryPhotoFolderId, devicePolicyEnabled, driveAuthMode, driveTokenSource, getSettingJson, googleConnection, googleConnectionPublic, https, ipPolicy, isAdmin, isDirector, isPrivateIp, isPublicIp, khoPhotoAutoFolderId, khoPhotoFolderId, khoSource, khoVoidMirrorPendingCount, khoWriteLocked, photoFoldersPublic, pinThrottleEnabled, posSyncCfg, posSyncPublicStatus, prefsOf, saleMirrorKeysPresent, salePgCounts, saleRawSetting, saleSource, saleStore, saleWriteLocked, scheduleWindowState, send, sessionDaysCfg, settingsSource, shipDeviceExemptEnabled, shipPgActive, shipPgCounts, shipSource, shipWriteLocked, state, sysPgCounts, systemPgCounts, systemSource, systemWriteLocked, trustedClientIpInfo } = deps;

    const out = { prefs: prefsOf(user), writable: WRITABLE, dryRun: DRY_RUN };
    /* .60 (June chốt 02/12): phân quyền CHI TIẾT từng phần Cài đặt — mỗi
       phần chỉ trả dữ liệu cho tài khoản có quyền của ĐÚNG phần đó
       (settings-*; mặc định chỉ Admin, Admin cấp thêm ở màn Phân quyền).
       Chưa cấp phần nào: field của phần đó KHÔNG có trong đáp (client ẩn
       hẳn danh mục) và API ghi của phần đó trả 403 (needAct settings-*).
       Trước .60 cả khối này gói trong if (isAdmin) — hành vi với Admin
       giữ nguyên từng field. */
    const secConn = canDo(user, 'settings-connections');
    const secDrive = canDo(user, 'settings-drive');
    const secSec = canDo(user, 'settings-security');
    const secDom = canDo(user, 'settings-domain');
    const secGg = canDo(user, 'settings-google');
    if (secConn || secDrive || secSec || secDom || secGg) {
      const ids = connIds();
      const conn = (key, label, id, role, extra) => ({ key, label, id, role, link: `https://docs.google.com/spreadsheets/d/${id}/edit`, ...extra });
      if (secConn) out.connections = [
        /* .102: file DATA BASE BACKUP ĐÃ CẮT KHỎI VẬN HÀNH — từ bản
           này app không còn đọc file này ở bất kỳ luồng nào
           (loadBackup đã gỡ; nguồn duy nhất = PostgreSQL + POS API +
           snapshot app tự đồng bộ). Dòng kết nối chỉ còn để Admin biết
           file vẫn tồn tại ngoài hệ thống làm bản sao lịch sử. */
        conn('backup', 'DATA BASE BACKUP — ĐÃ CẮT KHỎI VẬN HÀNH (từ bản .102) · file backup ngoài, ngừng cập nhật từ 01/12/2026', ids.backup, 'Không còn đọc', { status: 'Đã cắt khỏi vận hành', lastSync: '', detail: 'App không còn đọc file này ở bất kỳ luồng vận hành nào. Dữ liệu vận hành chỉ lấy từ PostgreSQL + POS API + snapshot POS do app tự đồng bộ; file chỉ còn là bản sao lịch sử ngoài hệ thống.' }),
        /* .43: 2 kết nối saleKpi / saleReport ĐÃ GỠ theo chốt của June —
           danh sách kết nối không còn 2 mục đó; DATA SALE VITOT (chèn ở
           vị trí 3 bên dưới) là kho Sale duy nhất. */
        conn('kho', 'Kho — QUẢN LÍ KHO HÀNG', ids.kho, 'Ghi + Đọc', { status: state.khoTablesError ? 'Lỗi kết nối' : 'Đã kết nối', lastSync: '', detail: `${state.khoSlips.length} phiếu` }),
        conn('ops', 'DATA SHIP VITOT — dữ liệu Ship (bảng orders/order_steps + 4 sổ Ship POS trên PostgreSQL)', ids.ops, 'Ghi + Đọc', { status: 'Đã kết nối', lastSync: '', detail: shipPgActive() ? 'Nguồn hiện tại: PostgreSQL' : 'Nguồn hiện tại: Google Sheet (dự phòng)' }),
        conn('hr', 'Nhân sự & hệ thống', ids.hr, 'Ghi + Đọc', { status: 'Đã kết nối', lastSync: '', detail: `Nhân sự: nguồn ${state.staffSource === 'sheet' ? 'Sheet' : 'mẫu (Sheet trống)'}` })
      ];
      /* Sheet dữ liệu Sale do app TỰ TẠO (.34): hiện trong danh sách kết nối
         kèm link mở — ID không nằm trong DEFAULT_IDS nên ô ID ở mục này chỉ
         để xem, POST /api/settings/connections bỏ qua (không ghi đè được). */
      const saleDataId = saleStore.fileId || saleRawSetting('sale_file_id');
      if (saleDataId && secConn) out.connections.splice(3, 0, conn('saleData', 'Sale — DATA SALE VITOT (app tự tạo: Kế hoạch KPI / Lỗi & phạt / Thái độ / Báo cáo ngày)', saleDataId, 'Ghi + Đọc', { status: saleStore.error ? 'Lỗi kết nối' : 'Đã kết nối', lastSync: '', detail: '5 tab KE_HOACH_KPI / LOI_PHAT / THAI_DO / BAO_CAO_NGAY / KH_CU_TEAM · ' + (saleStore.via === 'oauth' ? (googleConnection() ? 'app đọc/ghi bằng tài khoản Google đã kết nối: ' + googleConnection().email : 'app đọc/ghi bằng OAuth cấu hình sẵn trên server') : 'đã chia sẻ cho junepham.contact@gmail.com (Editor)') }));
      /* Tên miền riêng (.34): tên miền Admin đã lưu ở CAI_DAT 'custom_domain'
         (rỗng = chưa cấu hình) — client dựng hướng dẫn DNS từ giá trị này. */
      if (secDom) out.customDomain = String(state.settings.custom_domain || '').trim();
      /* Kết nối Google trong app (.40): CHỈ trạng thái công khai — email /
         thời điểm / người kết nối + địa chỉ callback chuẩn để Admin khai
         trong Google Cloud Console. Refresh token KHÔNG BAO GIỜ rời
         server (googleConnectionPublic không chứa token). Kèm file Sheet
         dữ liệu Sale đang dùng (tên + link + đường transport) cho ô trỏ
         Sheet trong cùng mục. */
      if (secGg) {
        out.googleConnection = googleConnectionPublic();
        out.googleCallbackUrl = GOOGLE_CALLBACK_CANONICAL;
        out.googleOAuthConfigured = !!(OAUTH_CLIENT_ID && OAUTH_CLIENT_SECRET);
        out.saleSheet = saleDataId ? { id: saleDataId, name: saleRawSetting('sale_file_name') || SALE_FILE_TITLE, url: `https://docs.google.com/spreadsheets/d/${saleDataId}/edit`, via: saleStore.via || saleRawSetting('sale_file_via') || '' } : null;
      }
      if (secConn || secGg) out.saEmail = creds ? creds.client_email : '';
      /* .84: khối "Cơ sở dữ liệu PostgreSQL" cho mục Kết nối — chỉ trạng
         thái an toàn (đã cấu hình chưa / nguồn module Kho / khoá ghi /
         host có -pooler không / mốc nạp gần nhất / số dòng hủy chưa
         gương). CHUỖI KẾT NỐI không bao giờ rời server. */
      if (secConn) {
        out.dbPg = {
          configured: dbConfigured(), source: khoSource(), writeLock: khoWriteLocked(),
          pooler: dbUrlPooler(), lastImport: getSettingJson('db_import_kho', null),
          voidMirrorPending: null, voidMirrorError: '',
          /* .89 (Module 0): trạng thái nền settings/phiên/thiết bị —
             nguồn hiện tại + mốc nạp nền gần nhất + số đếm 3 bảng nền
             (chỉ SỐ LƯỢNG, không giá trị nào rời server). */
          sysSource: settingsSource(), sysLastImport: getSettingJson('db_import_settings', null),
          sysPg: null, sysPgError: '',
          /* .90 (Module 2): trạng thái Đơn hàng & Ship — nguồn hiện tại
             + khoá ghi riêng + mốc nạp Ship gần nhất + số đếm 4 bảng
             (chỉ SỐ LƯỢNG, không dữ liệu đơn nào rời server ở đây). */
          shipSource: shipSource(), shipWriteLock: shipWriteLocked(),
          shipLastImport: getSettingJson('db_import_ship', null),
          shipPg: null, shipPgError: '',
          /* .91 (Module 3): trạng thái Sale — nguồn hiện tại + khoá ghi
             riêng + mốc nạp Sale gần nhất + số đếm 9 bảng (chỉ SỐ
             LƯỢNG, không dữ liệu Sale nào rời server ở đây). */
          saleSource: saleSource(), saleWriteLock: saleWriteLocked(),
          saleLastImport: getSettingJson('db_import_sale', null),
          salePg: null, salePgError: '',
          /* .95: cờ + danh sách 5 khoá GƯƠNG Sale còn sót trong
             settings (chỉ TÊN khoá) — client hiện nút "Dọn khoá
             gương Sale cũ" trong mục Sale khi còn ít nhất 1 khoá. */
          mirrorKeysPresent: saleMirrorKeysPresent().length > 0,
          mirrorKeys: saleMirrorKeysPresent(),
          /* .92 (Module 4): trạng thái Hệ thống — nguồn hiện tại +
             khoá ghi riêng + mốc nạp Hệ thống gần nhất + số đếm 5
             bảng (chỉ SỐ LƯỢNG, không dữ liệu nhân sự/PIN nào rời
             server ở đây). */
          systemSource: systemSource(), systemWriteLock: systemWriteLocked(),
          systemLastImport: getSettingJson('db_import_system', null),
          systemPg: null, systemPgError: '',
          /* .93: xuất dữ liệu & sao lưu — cấu hình lưu trữ tự động
             mỗi đêm + lần chạy gần nhất (chỉ trạng thái/tóm tắt,
             không dữ liệu nào rời server ở đây). */
          archiveExport: archiveExportCfg(), archiveLastRun: archiveLastRun()
        };
        if (dbConfigured()) {
          try { out.dbPg.voidMirrorPending = await khoVoidMirrorPendingCount(); }
          catch (e) { out.dbPg.voidMirrorError = e.message; }
          try { out.dbPg.sysPg = await sysPgCounts(); }
          catch (e) { out.dbPg.sysPgError = e.message; }
          try { out.dbPg.shipPg = await shipPgCounts(); }
          catch (e) { out.dbPg.shipPgError = e.message; }
          try { out.dbPg.salePg = await salePgCounts(); }
          catch (e) { out.dbPg.salePgError = e.message; }
          try { out.dbPg.systemPg = await systemPgCounts(); }
          catch (e) { out.dbPg.systemPgError = e.message; }
        }
      }
      if (secConn || secSec) {
        const psc0 = posSyncCfg();
        out.posSync = { hasKey: !!psc0.apiKey, shopId: psc0.shopId, canEditKey: secSec, status: posSyncPublicStatus(psc0) };
      }
      if (secSec && !(isDirector(user) && !isAdmin(user))) {
        /* v2.201226.14: Giám đốc (không phải Admin thật) không nhận chi
           tiết bảo mật: blockForeignLogin/deviceRegister/shipDeviceExempt/
           ipPolicy/myIp + pinThrottle/autoLogout/sessionDays. */
        out.blockForeignLogin = blockForeignLoginEnabled();
        out.deviceRegister = devicePolicyEnabled();
        out.shipDeviceExempt = shipDeviceExemptEnabled();
        out.pinThrottle = pinThrottleEnabled();
        out.autoLogout = autoLogoutEnabled();
        out.autoLogoutMins = autoLogoutMins();
        out.sessionDays = sessionDaysCfg();
        /* Giới hạn IP nội bộ theo bộ phận (v1.291126.28): cấu hình hiện tại +
           IP của chính phiên đang thao tác (để nút "Thêm IP hiện tại
           của tôi" điền sẵn trong 1 chạm khi đứng tại văn phòng). */
        out.ipPolicy = ipPolicy();
        out.myIp = clientIp(req);
        /* .70: khối "Kết nối POS đồng bộ" trong mục Bảo mật — CHỈ trạng
           thái công khai (đã lưu key chưa + shopId đang dùng); giá trị
           key KHÔNG bao giờ rời server (như googleConnectionPublic). */
        /* out.posSync đã gắn ở trên kèm trạng thái đồng bộ .17. */
      }
      /* v1.291126.27: không trả kpiTargets/kpiMonth nữa — mục KPI doanh thu
         tháng đã gỡ khỏi Cài đặt (client căn cứ field này để hiện danh mục). */
      /* Ảnh giao hàng → Google Drive (v1.291126.20): thư mục đang áp dụng +
         thư mục mặc định (để client hiện placeholder/gợi ý đặt lại). */
      if (secDrive) out.deliveryPhotoFolderId = deliveryPhotoFolderId();
      if (secDrive) out.deliveryPhotoFolderDefault = DEFAULT_PHOTO_FOLDER;
      /* Ảnh KHO → thư mục Drive RIÊNG (.56): ID Admin đặt tay (rỗng = chưa
         đặt) + ID thư mục app đã tự tạo + tên thư mục tự tạo — client hiện
         đúng 1 trong 3 trạng thái: đang dùng thư mục Admin đặt / đang dùng
         thư mục app tự tạo / chưa đặt, app sẽ tự tạo khi có ảnh Kho đầu
         tiên. */
      if (secDrive) out.khoPhotoFolderId = khoPhotoFolderId();
      if (secDrive) out.khoPhotoFolderAutoId = khoPhotoAutoFolderId();
      if (secDrive) out.khoPhotoFolderName = KHO_PHOTO_FOLDER_NAME;
      if (secDrive) out.photoFolders = photoFoldersPublic(); /* v3.34: mỗi chức năng một thư mục Drive riêng */
      /* Cách A (v1.291126.21): chế độ xác thực Drive — 'oauth' khi Render đã
         có đủ 3 biến GOOGLE_OAUTH_* (tải danh nghĩa chủ app), ngược lại
         'service_account' (dự phòng .20, bị Google chặn trên Drive cá nhân).
         .60: mục Kết nối Google cũng đọc field này (câu "đang đi bằng…"). */
      if (secDrive || secGg) out.driveAuthMode = driveAuthMode();
      /* .67: nguồn token Drive hiệu lực theo cấu hình tĩnh (env →
         connected → service_account) — client hiện 1 dòng nhỏ cạnh mục
         Drive để Admin biết ảnh đang (sẽ) tải bằng danh tính nào. */
      if (secDrive || secGg) out.driveTokenSource = driveTokenSource();
    if (canDo(user, 'settings-attendance')) {
      out.attCfg = attCfg();
      out.scheduleWindow = scheduleWindowState();
      /* .91: chuẩn cũ còn địa chỉ nội bộ thì dọn + lưu + nhật ký ngay
         khi mở Cài đặt, June bấm lấy chuẩn lại một lần là nhận IP
         công cộng thật. */
      const rawAtt = getSettingJson('att_cfg', {});
      const rawIps = rawAtt && rawAtt.company && Array.isArray(rawAtt.company.ips) ? rawAtt.company.ips : [];
      if (rawIps.some(x => isPrivateIp(String(x).trim()))) await attSaveCfg(out.attCfg);
      out.attCfgLog = attList('att_cfg_log').slice(-30).reverse();
      const ipInfo = trustedClientIpInfo(req);
      if (!(isDirector(user) && !isAdmin(user))) {
        out.myTrustedIp = ipInfo.ip;
        out.myTrustedIpPublic = isPublicIp(out.myTrustedIp);
        out.myIpMatchesCompany = attIpIsCompany(out.attCfg, out.myTrustedIp);
      }
      /* .92: chẩn đoán nguồn IP chỉ Admin thấy, để June chụp đối chiếu
         khi IP còn xoay; nhân viên/giám sát không nhận hai trường này. */
      if (isAdmin(user)) { out.myIpSource = ipInfo.source; out.myIpChain = ipInfo.chain; }
    }
    }
    return send(res, 200, out);
  }

async function adminApiSettingsSecurityPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, autoLogoutEnabled, autoLogoutMins, loginFails, needAct, pinFails, pinThrottleEnabled, readBody, securitySettings, send, sessionDaysCfg, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-security')) return;
    const b = await readBody(req);
    const cur = securitySettings();
    if ('blockForeignLogin' in b) cur.blockForeignLogin = !!b.blockForeignLogin;
    if ('blockForeignIp' in b) cur.blockForeignLogin = !!b.blockForeignIp;
    if ('deviceRegister' in b) cur.deviceRegister = !!b.deviceRegister;
    if ('shipDeviceExempt' in b) cur.shipDeviceExempt = !!b.shipDeviceExempt;
    if ('pinThrottle' in b) cur.pinThrottle = !!b.pinThrottle;
    if ('autoLogout' in b) cur.autoLogout = !!b.autoLogout;
    if ('autoLogoutMins' in b && Number(b.autoLogoutMins) > 0) cur.autoLogoutMins = Math.min(Number(b.autoLogoutMins), 10080);
    if ('sessionDays' in b && Number(b.sessionDays) > 0) cur.sessionDays = Math.min(Number(b.sessionDays), 3650);
    await setSettingJson('security', cur);
    if (cur.pinThrottle === false) { pinFails.clear(); loginFails.clear(); }
    audit(req, user, 'Đổi cài đặt bảo mật', `IP nước ngoài ${cur.blockForeignLogin!==false?'bật':'tắt'} · đăng ký thiết bị ${cur.deviceRegister!==false?'bật':'tắt'} · miễn Ship ${cur.shipDeviceExempt!==false?'bật':'tắt'} · khóa PIN ${cur.pinThrottle!==false?'bật':'tắt'} · tự đăng xuất ${cur.autoLogout!==false?autoLogoutMins()+' phút':'tắt'} · phiên ${sessionDaysCfg()} ngày`);
    return send(res, 200, { ok: true, blockForeignLogin: cur.blockForeignLogin!==false, deviceRegister: cur.deviceRegister!==false, shipDeviceExempt: cur.shipDeviceExempt!==false, pinThrottle: pinThrottleEnabled(), autoLogout: autoLogoutEnabled(), autoLogoutMins: autoLogoutMins(), sessionDays: sessionDaysCfg() });
  }

async function adminApiSettingsCustomDomainPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, https, needAct, readBody, send, setSetting } = deps;

    if (!needAct(req, res, 'settings-domain')) return;
    const b = await readBody(req);
    const domain = String(b.domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/\.$/, '');
    if (domain && !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(domain)) return send(res, 400, { error: 'Tên miền chưa đúng định dạng (ví dụ: app.vitot.vn).' });
    await setSetting('custom_domain', domain);
    audit(req, user, 'Cài đặt — Tên miền riêng', domain || '(xoá tên miền)');
    return send(res, 200, { ok: true, customDomain: domain });
  }

async function adminApiGoogleDisconnectPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { GOOGLE_REVOKE_URL, audit, googleConnection, googleConnectionPublic, httpRequest, needAct, send, setSettingJson } = deps;
  let { connTokenCache } = deps;

  try {
    if (!needAct(req, res, 'settings-google')) return;
    const conn = googleConnection();
    if (conn) {
      try { await httpRequest(GOOGLE_REVOKE_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'token=' + encodeURIComponent(conn.refreshToken) }); }
      catch (e) { console.error('Thu hồi token Google (best-effort) lỗi:', e.message); }
      await setSettingJson('google_connection', null);
      connTokenCache = { token: '', exp: 0 };
      audit(req, user, 'Ngắt kết nối Google', `Đã ngắt tài khoản ${conn.email} khỏi app`);
    }
    return send(res, 200, { ok: true, googleConnection: googleConnectionPublic() });
  
  } finally { if (deps.__set_connTokenCache) deps.__set_connTokenCache(connTokenCache); }
}

async function adminApiStaffPosKeyPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, audit, needAdmin, nowFull, readBody, recoverShipPosKeys, saveShipPosKeysDurable, send, shipPosEntryOf, shipPosKeys, shipPosPublic, shipPosStoredEntry, state } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const target = state.staff.find(s => s.id === String(b.staffId || ''));
    if (!target) return send(res, 400, { error: 'Không tìm thấy nhân viên.' });
    let keys = shipPosKeys();
    if (b.clear === true) {
      /* Xoá key = xoá CẢ ID cửa hàng của ship đó (.51). v98 ghi dấu
         clearedAt thay vì xoá hẳn bản ghi để khôi phục tự động từ
         nguồn cũ không hồi sinh key Admin vừa chủ động xoá. */
      keys = { ...shipPosKeys(), [target.id]: { clearedAt: nowFull(), by: user.name } };
      await saveShipPosKeysDurable(keys, [target.id]);
      audit(req, user, 'Xoá key POS nhân viên', `Admin ${user.name} xoá key POS + ID cửa hàng cho ${target.name} (không ghi giá trị key)`);
      return send(res, 200, { ok: true, staffId: target.id, ...shipPosPublic(target) });
    }
    /* .51: key và ID cửa hàng lưu ĐỘC LẬP — body có trường nào thì cập
       nhật trường đó: không gửi apiKey (hoặc để trống) = giữ key cũ;
       không gửi shopId = giữ ID cửa hàng cũ; shopId gửi '' / 0 = xoá ID
       cửa hàng (về mặc định VITOT FOOD). Chỉ khi ship CHƯA có key nào mà
       cũng không gửi key mới thì mới báo lỗi thiếu key. */
    const cur = shipPosEntryOf(target.id);
    const newKey = String(b.apiKey || '').trim();
    const apiKey = newKey || cur.apiKey;
    if (!apiKey) return send(res, 400, { error: 'Hãy nhập API key POS của nhân viên (hoặc chọn Xoá key).' });
    if (newKey && newKey.length < 10) return send(res, 400, { error: 'API key có vẻ chưa đúng — key Pancake POS dài hơn 10 ký tự.' });
    let shopId = cur.shopId;
    if (b.shopId !== undefined && b.shopId !== null) {
      const raw = String(b.shopId).trim();
      if (raw === '' || raw === '0') shopId = 0;
      else {
        shopId = Number(raw);
        if (!Number.isInteger(shopId) || shopId <= 0) return send(res, 400, { error: 'ID cửa hàng phải là số nguyên dương (để trống = dùng mặc định VITOT FOOD 20000801).' });
      }
    }
    /* .30: cơ chế marketer của .29 đã gỡ kéo theo trường
       posUserId/posUserName — endpoint KHÔNG nhận 2 trường đó nữa
       (client .30 không còn gửi); bản ghi cũ còn sót thì giữ nguyên
       trong settings nhưng không nơi nào đọc. Tên ship ghi lên POS
       lấy từ ánh xạ cứng SHIP_POS_DVVC_NAME_SEED theo staff id. */
    /* v98: trước khi ghi, bù từ nguồn cũ mọi ship khác đang thiếu
       trong bộ nhớ (RAM cũ/rỗng ghi đè cả map là đường mất key của
       người khác) rồi lưu MÃ HÓA — không còn apiKey rõ trong settings. */
    try { await recoverShipPosKeys('trước khi Admin lưu key', true); } catch {}
    /* v73: luôn ghi trên map mới nhất sau khôi phục; map chụp trước
       lúc chờ có thể ghi đè key Ship khác vừa cập nhật. */
    keys = { ...shipPosKeys() };
    const curFresh = shipPosEntryOf(target.id);
    const finalKey = newKey || curFresh.apiKey;
    if (!finalKey) return send(res, 400, { error: 'Hãy nhập API key POS của nhân viên (hoặc chọn Xoá key).' });
    keys[target.id] = shipPosStoredEntry(finalKey, shopId, user.name, keys[target.id]);
    await saveShipPosKeysDurable(keys, [target.id]);
    audit(req, user, 'Cập nhật key POS nhân viên', `Admin ${user.name} ${newKey ? 'nhập/thay' : 'cập nhật'} key POS cho ${target.name} lúc ${nowFull()} — ID cửa hàng: ${shopId ? shopId : POS_SHOP_VITOT + ' (mặc định)'} · lưu mã hóa phía máy chủ (không ghi giá trị key)`);
    return send(res, 200, { ok: true, staffId: target.id, ...shipPosPublic(target) });
  }

async function adminApiStaffPosKeyCheckPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, mcpCallTool, needAdmin, nowFull, posOrderPhoneInfo, readBody, send, shipPosErrMsg, shipPosKeyOf, shipPosShopOf, state } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const target = state.staff.find(x => x.id === String(b.staffId || ''));
    if (!target) return send(res, 400, { error: 'Không tìm thấy nhân viên.' });
    const typed = String(b.apiKey || '').trim();
    if (typed && typed.length < 10) return send(res, 200, { ok: false, staffId: target.id, hasKey: !!shipPosKeyOf(target.id), error: 'Key POS có vẻ chưa đúng — key Pancake POS dài hơn 10 ký tự.' });
    const apiKey = typed || shipPosKeyOf(target.id);
    if (!apiKey) return send(res, 200, { ok: false, staffId: target.id, hasKey: false, error: 'Chưa cài key POS cho ' + target.name + ' — nhập key rồi bấm Kiểm tra key.' });
    let shopId = shipPosShopOf(target.id);
    if (b.shopId !== undefined && b.shopId !== null && String(b.shopId).trim() !== '') {
      shopId = Number(b.shopId);
      if (!Number.isInteger(shopId) || shopId <= 0) return send(res, 400, { error: 'ID cửa hàng phải là số nguyên dương.' });
    }
    try {
      /* v183: đọc 20 đơn gần nhất (chỉ đọc) để xác nhận quyền SĐT khách
         + dấu vết đúng người (marketer/người sửa trạng thái khớp tên
         hoặc SĐT hồ sơ). POS không trả danh tính chủ key trực tiếp nên
         không khớp dấu vết = 'chưa xác minh được chủ key', không kết
         luận sai người. Tuyệt đối không trả SĐT khách/giá trị key. */
      const listed = await mcpCallTool(apiKey, 'pos_order', { action: 'list', shop_id: shopId, page_size: 10, page_number: 1 });
      const rows = Array.isArray(listed && listed.data) ? listed.data : [];
      let phoneFull = 0, phoneMasked = 0, phoneMissing = 0, identityHits = 0;
      const normName = x => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
      const digits = x => String(x || '').replace(/\D/g, '').replace(/^84(?=\d{9}$)/, '0');
      const targetPhone = digits(target.phone);
      for (const o of rows) {
        const ps = posOrderPhoneInfo(o).phoneStatus;
        if (ps === 'full') phoneFull++; else if (ps === 'masked') phoneMasked++; else phoneMissing++;
        const mk = o && o.marketer && typeof o.marketer === 'object' ? o.marketer : {};
        let hit = normName(mk.name) === normName(target.name) && !!normName(target.name);
        const hist = Array.isArray(o && o.status_history) ? o.status_history : [];
        for (const h of hist) {
          const ed = h && h.editor && typeof h.editor === 'object' ? h.editor : {};
          if ((normName(h && h.name) === normName(target.name) && normName(target.name)) ||
              (targetPhone && digits(ed.phone_number) === targetPhone)) hit = true;
        }
        if (hit) identityHits++;
      }
      const phonePerm = phoneFull > 0 ? 'full' : (phoneMasked > 0 ? 'masked' : 'unknown');
      const identity = identityHits > 0 ? 'matched' : 'unverified';
      const phoneMsg = phonePerm === 'full' ? 'có quyền xem SĐT khách đầy đủ (' + phoneFull + '/' + rows.length + ' đơn mẫu)'
        : phonePerm === 'masked' ? 'POS đang che SĐT khách với key này — cần cấp quyền xem SĐT khách trên Pancake POS'
        : 'chưa đủ đơn mẫu để kết luận quyền SĐT khách';
      const idMsg = identity === 'matched' ? 'thấy dấu vết đúng ' + target.name + ' trên ' + identityHits + ' đơn mẫu'
        : 'chưa thấy dấu vết tên/SĐT của ' + target.name + ' trong đơn mẫu (POS không trả chủ key trực tiếp)';
      audit(req, user, 'Kiểm tra key POS nhân viên', `Admin ${user.name} kiểm tra key POS của ${target.name} (${target.boPhan || target.dept || ''}) — đọc thử POS thành công, ID cửa hàng ${shopId}, quyền SĐT: ${phonePerm}, dấu vết người: ${identity} (không ghi giá trị key/SĐT khách, không ghi trạng thái đơn)`);
      return send(res, 200, { ok: true, staffId: target.id, hasKey: true, keyHint: apiKey.slice(-4), shopId, checkedAt: nowFull(),
        phonePermission: phonePerm, phoneSample: { total: rows.length, full: phoneFull, masked: phoneMasked, missing: phoneMissing },
        identity, identityHits,
        message: 'Key POS của ' + target.name + ' đọc được đơn của cửa hàng ' + shopId + ' · ' + phoneMsg + ' · ' + idMsg + '.' });
    } catch (e) {
      audit(req, user, 'Kiểm tra key POS nhân viên', `Admin ${user.name} kiểm tra key POS của ${target.name} — đọc thử POS chưa được, ID cửa hàng ${shopId} (không ghi giá trị key)`);
      return send(res, 200, { ok: false, staffId: target.id, hasKey: true, keyHint: apiKey.slice(-4), shopId, checkedAt: nowFull(), error: shipPosErrMsg(e) });
    }
  }

async function adminApiStaffPosKeyCheckShipsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { POS_SHOP_VITOT, POS_ST_PACKING, POS_ST_WAITING, audit, fetchShipPosOrders, mcpCallTool, needAdmin, nowFull, posOrderPhoneInfo, readBody, send, shipPoolReaderKey, shipPoolReaderPub, shipPosEntryNorm, shipPosErrMsg, shipPosKeys, state } = deps;

    if (!needAdmin(req, res)) return;
    await readBody(req).catch(() => ({}));
    const wanted = ['Lê Tuấn Sơn', 'Đỗ Văn Chiến', 'Nguyễn Bá Dần',
      'Nguyễn Gia Bảo', 'Nguyễn Xuân Hoàng'];
    const norm = x => String(x || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const ships = [];
    /* v23: mốc hồ 8/9 theo key đọc hồ để so tầm nhìn từng key Ship
       (đơn partner rỗng key thường hay bị POS giấu). Chỉ đếm số,
       không trả mã đơn/khách. */
    let readerPool = null;
    try {
      const rk = shipPoolReaderKey();
      if (rk) {
        const [c8, c9] = await Promise.all([
          fetchShipPosOrders(rk, POS_SHOP_VITOT, POS_ST_PACKING, { maxPages: 2 }),
          fetchShipPosOrders(rk, POS_SHOP_VITOT, POS_ST_WAITING, { maxPages: 2 })]);
        readerPool = { packing: c8.length, waiting: c9.length,
          partnerEmpty: c8.concat(c9).filter(c => !String(c.partnerName || '').trim()).length,
          readerName: shipPoolReaderPub().shipName || '' };
      }
    } catch { readerPool = null; }
    for (const name of wanted) {
      const target = state.staff.find(x => norm(x.name) === norm(name)
        && String(x.dept || x.boPhan || '').toLowerCase().includes('ship'))
        || state.staff.find(x => norm(x.name) === norm(name));
      if (!target) {
        ships.push({ name, staffId: null, hasKey: false, decryptOk: false,
          posOk: false, shopId: null,
          error: 'Chưa tìm thấy hồ sơ Ship ' + name + ' trong Nhân sự.' });
        continue;
      }
      const raw = shipPosKeys()[target.id];
      const entry = shipPosEntryNorm(raw);
      const hasKey = !!(raw && !raw.clearedAt && (raw.apiKeyEnc || raw.apiKey));
      const decryptOk = !!entry.apiKey;
      const shopId = entry.shopId || POS_SHOP_VITOT;
      if (!hasKey || !decryptOk) {
        ships.push({ name: target.name, staffId: target.id, hasKey,
          decryptOk, posOk: false, shopId,
          error: !hasKey ? 'Chưa có Key POS đã lưu cho ' + target.name + '.'
            : 'Có bản ghi Key POS nhưng máy chủ không giải mã được cho ' + target.name + ' — kiểm tra biến bí mật phía máy chủ.' });
        continue;
      }
      try {
        const listed = await mcpCallTool(entry.apiKey, 'pos_order',
          { action: 'list', shop_id: shopId, page_size: 10, page_number: 1 });
        const rows = Array.isArray(listed && listed.data) ? listed.data : [];
        let full = 0, masked = 0;
        for (const o of rows) {
          const ps = posOrderPhoneInfo(o).phoneStatus;
          if (ps === 'full') full++; else if (ps === 'masked') masked++;
        }
        const phonePermission = full > 0 ? 'full' : (masked > 0 ? 'masked' : 'unknown');
        /* v23 tầm nhìn hồ 8/9 của chính key Ship này. */
        let pool = null;
        try {
          const [p8, p9] = await Promise.all([
            fetchShipPosOrders(entry.apiKey, shopId, POS_ST_PACKING, { maxPages: 2 }),
            fetchShipPosOrders(entry.apiKey, shopId, POS_ST_WAITING, { maxPages: 2 })]);
          pool = { packing: p8.length, waiting: p9.length,
            partnerEmpty: p8.concat(p9).filter(c => !String(c.partnerName || '').trim()).length };
          if (readerPool) {
            pool.readerPacking = readerPool.packing;
            pool.readerWaiting = readerPool.waiting;
            pool.missing = Math.max(0, readerPool.packing - pool.packing)
              + Math.max(0, readerPool.waiting - pool.waiting);
            pool.poolOk = pool.missing === 0;
          }
        } catch { pool = null; }
        ships.push({ name: target.name, staffId: target.id, hasKey: true,
          decryptOk: true, posOk: true, shopId, phonePermission, pool,
          message: 'Đọc được đơn shop ' + shopId + ' · '
            + (phonePermission === 'full' ? 'SĐT khách đầy đủ'
              : phonePermission === 'masked' ? 'POS đang che SĐT khách'
              : 'chưa đủ đơn mẫu để kết luận quyền SĐT')
            + (pool ? ' · Hồ 8/9 thấy ' + pool.packing + '/' + pool.waiting + ' đơn'
              + (pool.missing ? ', thiếu ' + pool.missing + ' so key đọc hồ — cần cấp quyền xem tất cả đơn' : ', đủ so key đọc hồ')
              : ' · Chưa đo được hồ 8/9') + '.' });
      } catch (e) {
        ships.push({ name: target.name, staffId: target.id, hasKey: true,
          decryptOk: true, posOk: false, shopId,
          error: shipPosErrMsg(e) });
      }
    }
    audit(req, user, 'Kiểm tra Key POS 5 Ship',
      'Admin ' + user.name + ' kiểm tra Key POS từng Ship — '
      + ships.map(x => x.name + ': ' + (x.posOk ? 'đọc POS đạt'
        : !x.hasKey ? 'chưa có key' : !x.decryptOk ? 'không giải mã được'
        : 'đọc POS lỗi')).join('; ')
      + ' (chỉ đọc POS, không ghi giá trị key/4 số cuối/SĐT khách)');
    return send(res, 200, { ok: true, checkedAt: nowFull(),
      okCount: ships.filter(x => x.posOk).length, readerPool, ships });
  }

async function adminApiStaffPosKeyRecoverPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, encryptPlainShipPosKeys, needAdmin, recoverShipPosKeys, send } = deps;

    if (!needAdmin(req, res)) return;
    const r = await recoverShipPosKeys('Admin bấm khôi phục', true);
    try { await encryptPlainShipPosKeys('sau khôi phục'); } catch {}
    audit(req, user, 'Khôi phục key POS ship', `Admin ${user.name} khôi phục key POS từ nguồn cũ — đã bù ${r.recovered.length} người${r.recovered.length ? ' (' + r.recovered.map(x => x.name).join(', ') + ')' : ''} · còn thiếu ${r.missing.length} người (không ghi giá trị key)`);
    return send(res, 200, { ok: true, recovered: r.recovered, missing: r.missing });
  }

async function adminApiShipPosMyKeyHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { recoverShipPosKeys, send, shipPosKeyOf, shipPosPublic } = deps;
 /* v18: client cũ còn cache gọi POST */
    /* Trạng thái kết nối POS của CHÍNH tài khoản đang đăng nhập — chỉ để
       hiển thị chỉ-đọc (màn Tài khoản của ship). Không có chiều ghi. */
    if (user.dept === 'ship' && !shipPosKeyOf(user.id)) {
      try { await recoverShipPosKeys('kiểm tra key của Ship', false); } catch {}
    }
    const pub = shipPosPublic(user);
    return send(res, 200, { dept: user.dept, ...pub,
      readOnly: user.dept === 'ship' && !pub.hasKey });
  }

async function adminApiSettingsConnectionsStatusGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DB4_ENV, DB4_LABEL, DB4_ORDER, DB4_URL, canDo, connAutoPublic, connGatesStatus, db4AutoState, db4BudgetStatus, db4ProbeState, dbUrlDiag, deptBridge, deptDown, deptEnvConfigured, emergencyActive, getSettingJson, isAdmin, isDirector, send } = deps;

    if (!canDo(user, 'settings-connections') && !isAdmin(user) && !isDirector(user)) return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem mục này.' });
    /* Chỉ Admin thấy đầy đủ. Giám đốc (và tài khoản được cấp xem) chỉ
       tổng quan: trạng thái + ghi chú, không trường cấu hình dạng che,
       không người/giờ thay đổi, không chi tiết Neon. */
    if (!isAdmin(user)) {
      const overview = connGatesStatus().map(g => ({ gate: g.gate, label: g.label, status: g.status, note: g.note, fields: [], updatedAt: '', updatedBy: '', lastTest: g.lastTest ? { ok: !!g.lastTest.ok, at: g.lastTest.at || '' } : null, hasPrevious: false }));
      return send(res, 200, { ok: true, gates: overview, connections: overview, emergency: emergencyActive(), db4: [], overview: true, auto: { gates: connAutoPublic().gates.map(g => ({ gate: g.gate, ok: g.ok, waiting: g.waiting })) } });
    }
    const quota = getSettingJson('conn_quota', {});
    const q = k => { const x = (quota && quota[k]) || {}; return { used: Number(x.used) || 0, limit: Number(x.limit) || 0, unit: String(x.unit || '') }; };
    const gates = connGatesStatus();
    const db4 = DB4_ORDER.map(d => { const a = getSettingJson('db4_auto_' + d, null); return { dept: d, label: DB4_LABEL[d], env: DB4_ENV[d], configured: deptEnvConfigured(d), bridge: deptBridge(d), down: deptDown[d].active, downReason: deptDown[d].reason || '', probe: db4ProbeState[d], envDiag: dbUrlDiag(DB4_URL[d]), auto: a, error: (a && a.status === 'failed' && a.error) || deptDown[d].reason || (db4ProbeState[d].ok === false ? db4ProbeState[d].error : ''), budget: db4BudgetStatus(d) }; });
    return send(res, 200, { ok: true, gates, connections: gates, emergency: emergencyActive(), db4, autoState: db4AutoState, auto: connAutoPublic() });
  }

async function adminApiSettingsConnectionsTestPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { CONN_GATES, audit, connCandidateFields, connGateStatus, connRecordLastTest, connTestGate, needAdmin, nowFull, readBody, send } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req); const gate = String(b.gate || '');
    if (!CONN_GATES[gate]) return send(res, 400, { error: 'Cổng kết nối không hợp lệ.' });
    try {
      const msg = await connTestGate(gate, connCandidateFields(gate, b.fields));
      await connRecordLastTest(gate, true, msg);
      audit(req, user, 'Kiểm tra cổng kết nối', `Admin ${user.name} kiểm tra cổng ${CONN_GATES[gate].label} lúc ${nowFull()} — đạt: ${msg} (không ghi giá trị bí mật)`);
      return send(res, 200, { ok: true, gate, checkedAt: nowFull(), message: msg, connection: connGateStatus(gate) });
    } catch (e) {
      await connRecordLastTest(gate, false, String(e.message || e).slice(0, 200));
      audit(req, user, 'Kiểm tra cổng kết nối', `Admin ${user.name} kiểm tra cổng ${CONN_GATES[gate].label} lúc ${nowFull()} — chưa đạt (không ghi giá trị bí mật)`);
      return send(res, 200, { ok: false, gate, checkedAt: nowFull(), error: String(e.message || e).slice(0, 300), connection: connGateStatus(gate) });
    }
  }

async function adminApiSettingsConnectionsSavePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { CONN_GATES, applyManualConnections, audit, connAutoActivate, connAutoPublic, connCandidateFields, connGateStatus, connGatesStatus, connManualStore, connStoredRecord, connTestGate, needAdmin, nowFull, pinMatches, readBody, send, setSettingJson } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req); const gate = String(b.gate || '');
    if (!CONN_GATES[gate]) return send(res, 400, { error: 'Cổng kết nối không hợp lệ.' });
    if (!(await pinMatches(user.pin, b.pin))) return send(res, 400, { error: 'PIN Admin chưa đúng — chưa lưu thay đổi.' });
    const fields = connCandidateFields(gate, b.fields);
    let msg;
    try { msg = await connTestGate(gate, fields); }
    catch (e) {
      audit(req, user, 'Sửa cấu hình cổng kết nối', `Admin ${user.name} sửa cổng ${CONN_GATES[gate].label} lúc ${nowFull()} — kiểm tra chưa đạt, đã quay lui cấu hình trước (không ghi giá trị bí mật/PIN)`);
      return send(res, 400, { ok: false, rolledBack: true, error: 'Kiểm tra kết nối chưa đạt nên chưa lưu, đã giữ cấu hình trước: ' + String(e.message || e).slice(0, 240), connection: connGateStatus(gate) });
    }
    const store = connManualStore();
    store.previous = store.previous || {}; store.current = store.current || {};
    if (store.current[gate]) store.previous[gate] = store.current[gate];
    store.current[gate] = connStoredRecord(gate, fields, user.name, { ok: true, at: nowFull(), message: msg });
    await setSettingJson('conn_manual_v1', store);
    await applyManualConnections();
    const activated = await connAutoActivate(gate).catch(e => ({ gate, ok: false, error: String(e.message || e).slice(0, 200) }));
    audit(req, user, 'Sửa cấu hình cổng kết nối', `Admin ${user.name} sửa cổng ${CONN_GATES[gate].label} lúc ${nowFull()} — đã nhập lại PIN, kiểm tra đạt, lưu mã hóa phía máy chủ (không ghi giá trị bí mật/PIN)`);
    return send(res, 200, { ok: true, gate, message: msg, activated, connection: connGateStatus(gate), connections: connGatesStatus(), auto: connAutoPublic() });
  }

async function adminApiSettingsConnectionsRollbackPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { CONN_GATES, applyManualConnections, audit, connAutoActivate, connGateFields, connGateRecord, connGateStatus, connGatesStatus, connManualStore, connTestGate, needAdmin, nowFull, pinMatches, readBody, send, setSettingJson } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req); const gate = String(b.gate || '');
    if (!CONN_GATES[gate]) return send(res, 400, { error: 'Cổng kết nối không hợp lệ.' });
    if (!(await pinMatches(user.pin, b.pin))) return send(res, 400, { error: 'PIN Admin chưa đúng — chưa quay lui.' });
    const prev = connGateRecord(gate, 'previous');
    if (!prev) return send(res, 400, { error: 'Chưa có cấu hình trước để quay lui.' });
    const fields = connGateFields(gate, 'previous');
    let msg;
    try { msg = await connTestGate(gate, fields); }
    catch (e) { return send(res, 400, { ok: false, error: 'Cấu hình trước kiểm tra chưa đạt nên chưa quay lui: ' + String(e.message || e).slice(0, 240) }); }
    const store = connManualStore();
    store.current = store.current || {}; store.previous = store.previous || {};
    const cur = store.current[gate];
    store.current[gate] = { ...prev, updatedAt: nowFull(), updatedBy: user.name, lastTest: { ok: true, at: nowFull(), message: msg } };
    if (cur) store.previous[gate] = cur; else delete store.previous[gate];
    await setSettingJson('conn_manual_v1', store);
    await applyManualConnections();
    const activated = await connAutoActivate(gate).catch(e => ({ gate, ok: false, error: String(e.message || e).slice(0, 200) }));
    audit(req, user, 'Quay lui cấu hình cổng kết nối', `Admin ${user.name} quay lui cổng ${CONN_GATES[gate].label} lúc ${nowFull()} — đã nhập lại PIN, kiểm tra đạt (không ghi giá trị bí mật/PIN)`);
    return send(res, 200, { ok: true, gate, message: msg, connection: connGateStatus(gate), connections: connGatesStatus() });
  }

async function adminApiSettingsConnectionsQuotaPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, getSettingJson, needAct, pinMatches, readBody, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    if (!(await pinMatches(user.pin, b.pin))) return send(res, 400, { error: 'PIN chưa đúng — chưa lưu thay đổi.' });
    const key = String(b.key || '');
    if (!['neon','pos','sheets','drive','oracle','google','gemini','domain'].includes(key)) return send(res, 400, { error: 'Cổng kết nối không hợp lệ.' });
    const quota = getSettingJson('conn_quota', {});
    quota[key] = { used: Math.max(0, Number(b.used) || 0), limit: Math.max(0, Number(b.limit) || 0), unit: String(b.unit || '').slice(0, 20) };
    await setSettingJson('conn_quota', quota);
    audit(req, user, 'Sửa hạn mức kết nối', `${key}: ${quota[key].used}/${quota[key].limit} ${quota[key].unit} (đã xác nhận PIN)`);
    return send(res, 200, { ok: true, quota: quota[key] });
  }

async function adminApiSettingsSaleSheetPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { SALE_FILE_TITLE, audit, initSaleStore, needAct, readBody, saleFileUrl, saleRawSetting, saleStorageError, saleStore, send, setSetting, setSettingJson, sheetIdFrom, validateSaleSheetCandidate } = deps;
  let { saleInitPromise } = deps;

  try {
    if (!needAct(req, res, 'settings-google')) return;
    const b = await readBody(req);
    const id = sheetIdFrom(String(b.link || b.id || b.url || ''));
    if (!id || !/^[a-zA-Z0-9-_]{6,}$/.test(id)) return send(res, 400, { error: 'Link/ID Sheet chưa đúng định dạng — hãy dán link Google Sheet đầy đủ hoặc ID của Sheet.' });
    const curId = saleStore.fileId || saleRawSetting('sale_file_id');
    if (id === curId) return send(res, 200, { ok: true, unchanged: true, saleSheet: { id, name: saleRawSetting('sale_file_name') || SALE_FILE_TITLE, url: saleFileUrl(), via: saleStore.via || saleRawSetting('sale_file_via') || '' } });
    let v;
    try { v = await validateSaleSheetCandidate(id); }
    catch (e) { return send(res, 400, { error: e.message }); }
    await setSetting('sale_file_id', id);
    await setSetting('sale_file_via', v.via);
    await setSetting('sale_file_name', v.name || '');
    await setSettingJson('sale_file_shared', true);
    await setSettingJson('sale_file_sa_shared', true);
    saleStore.mode = null; saleStore.fileId = ''; saleStore.via = '';
    saleStore.plans = null; saleStore.errors = null; saleStore.attitude = null; saleStore.reports = null; saleStore.oldCust = null; saleStore.rowCounts = {}; saleStore.lastRefreshAt = 0;
    saleInitPromise = null;
    await initSaleStore({ skipCaiMigration: true });
    if (saleStore.mode !== 'sheet') {
      const se = saleStorageError();
      return send(res, 400, { error: 'Sheet đã qua kiểm tra nhưng khởi tạo kho Sale chưa xong' + (se ? ': ' + se.message : '') + ' — hãy bấm Đồng bộ hoặc tải lại trang; nếu vẫn lỗi, dán lại link Sheet cũ để quay lại.' });
    }
    audit(req, user, 'Đổi Sheet dữ liệu Sale', `Chuyển sang Sheet "${v.name || id}" (${id})`);
    return send(res, 200, { ok: true, saleSheet: { id, name: v.name || '', url: saleFileUrl(), via: saleStore.via } });
  
  } finally { if (deps.__set_saleInitPromise) deps.__set_saleInitPromise(saleInitPromise); }
}

async function adminApiSettingsDomainCheckGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dns, needFeature, nowText, send, state } = deps;

    if (!needFeature(req, res, 'settings-domain')) return;
    const domain = String(state.settings.custom_domain || '').trim();
    const checkedAt = nowText();
    if (!domain) return send(res, 200, { status: 'empty', domain: '', checkedAt });
    let cnames = [], addrs = [];
    try { cnames = await dns.resolveCname(domain); } catch (e) { /* ENODATA/ENOTFOUND: không có CNAME — thử tiếp bản ghi A */ }
    if (!cnames.length) { try { addrs = await dns.resolve4(domain); } catch (e) { /* không có A */ } }
    const norm = c => String(c || '').replace(/\.$/, '').toLowerCase();
    if (cnames.some(c => norm(c) === 'onrender.com' || norm(c).endsWith('.onrender.com'))) return send(res, 200, { status: 'ok', domain, cnames, checkedAt });
    if (cnames.length || addrs.length) return send(res, 200, { status: 'wrong', domain, cnames, addrs, checkedAt });
    return send(res, 200, { status: 'undeclared', domain, checkedAt });
  }

async function adminApiSettingsIpPolicyPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEPTS, audit, ipPolicy, isValidIpEntry, needAct, readBody, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-security')) return;
    const b = await readBody(req);
    const deptsIn = (b && typeof b.depts === 'object' && b.depts) || {};
    const depts = {};
    for (const d of DEPTS) { if (d.key !== 'admin' && deptsIn[d.key]) depts[d.key] = true; }
    const ipsIn = Array.isArray(b && b.ips) ? b.ips : [];
    const ips = [];
    for (const raw of ipsIn) {
      const e = String(raw || '').trim();
      if (!e) continue;
      if (!isValidIpEntry(e)) return send(res, 400, { error: `IP không đúng định dạng: "${e}". Nhập IP đơn (ví dụ 14.224.0.1) hoặc dải CIDR (ví dụ 14.224.0.0/24).` });
      if (!ips.includes(e)) ips.push(e);
    }
    await setSettingJson('ip_policy', { depts, ips });
    const onList = DEPTS.filter(d => depts[d.key]).map(d => d.boPhan);
    audit(req, user, 'Đổi chính sách IP nội bộ', `Bộ phận giới hạn: ${onList.length ? onList.join(', ') : 'không'} · IP cho phép: ${ips.length ? ips.join(', ') : '(trống)'}`);
    return send(res, 200, { ok: true, ipPolicy: { depts, ips } });
  }

async function adminApiSettingsNavLabelsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, getSettingJson, isAdmin, readBody, send, setSettingJson } = deps;

    const b = await readBody(req);
    const NAV_ITEM_KEYS = ['procedures', 'dashboard', 'sale-reports', 'sale-kpi', 'sale-overview', 'sale-errors', 'sale-schedule', 'sale-programs', 'sale-attitude', 'sale-home', 'sale-capability', 'kho-dashboard', 'kho-inventory', 'kho-stats-in', 'kho-stats-out', 'kho-stats-check', 'kho-stats-process', 'kho-stats-recon', 'kho-inbound', 'kho-outbound', 'kho-stocktake', 'kho-processing', 'kho-recon', 'kho-calendar', 'kho-history', 'kho-home', 'ship-pos', 'ship-today', 'vandon-overview', 'ship-history', 'ship-holders', 'ship-home', 'orders', 'online', 'profit', 'customers', 'cskh', 'messages', 'settings', 'staff', 'permissions', 'audit'];
    const NAV_GROUP_KEYS = ['TỔNG QUAN', 'SALE', 'KHO', 'SHIP – VẬN ĐƠN – THU NGÂN', 'CÀI ĐẶT', 'GIAO HÀNG – THU NGÂN', 'QUẢN TRỊ', 'HỆ THỐNG'];
    const key = String(b.key || '');
    const isItem = NAV_ITEM_KEYS.includes(key);
    const isGroup = key.startsWith('g:') && NAV_GROUP_KEYS.includes(key.slice(2));
    if (!isItem && !isGroup) return send(res, 400, { error: 'Khoá mục/nhóm không hợp lệ.' });
    const label = String(b.label == null ? '' : b.label).replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!isAdmin(user)) {
      /* v80: nhân viên đổi tên mục của riêng mình (prefs cá nhân). */
      const all = getSettingJson('prefs', {});
      const mine = { ...(all[user.id] || {}) };
      const labels = { ...(mine.navLabels || {}) };
      if (label) labels[key] = label; else delete labels[key];
      mine.navLabels = labels; all[user.id] = mine;
      await setSettingJson('prefs', all);
      audit(req, user, 'Đổi tên điều hướng cá nhân', label ? `${key} → "${label}"` : `${key} → về mặc định`);
      return send(res, 200, { ok: true, personal: true, navLabels: labels });
    }
    const cur = getSettingJson('nav_labels', {});
    if (label) cur[key] = label; else delete cur[key];
    await setSettingJson('nav_labels', cur);
    audit(req, user, 'Đổi tên điều hướng', label ? `${key} → "${label}"` : `${key} → về mặc định`);
    return send(res, 200, { ok: true, navLabels: cur });
  }

async function adminApiSettingsDriveFolderPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEFAULT_PHOTO_FOLDER, audit, deliveryPhotoFolderId, needAct, readBody, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-drive')) return;
    const b = await readBody(req);
    const raw = String(b.folderId == null ? '' : b.folderId).trim();
    let id = '';
    if (raw) {
      const fm = raw.match(/\/folders\/([a-zA-Z0-9-_]+)/) || raw.match(/\/d\/([a-zA-Z0-9-_]+)/);
      id = fm ? fm[1] : raw;
      if (!/^[a-zA-Z0-9-_]{10,}$/.test(id)) return send(res, 400, { error: 'Link/ID thư mục Drive không hợp lệ.' });
    }
    await setSettingJson('delivery_photo', { folderId: id });
    audit(req, user, 'Đổi thư mục ảnh giao hàng', id ? `Thư mục Drive: ${id}` : `Về thư mục mặc định (${DEFAULT_PHOTO_FOLDER})`);
    return send(res, 200, { ok: true, deliveryPhotoFolderId: deliveryPhotoFolderId(), deliveryPhotoFolderDefault: DEFAULT_PHOTO_FOLDER });
  }

async function adminApiSettingsKhoDriveFolderPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { KHO_PHOTO_FOLDER_NAME, audit, khoPhotoAutoFolderId, khoPhotoFolderId, needAct, readBody, send, setSetting } = deps;

    if (!needAct(req, res, 'settings-drive')) return;
    const b = await readBody(req);
    const raw = String(b.folderId == null ? '' : b.folderId).trim();
    let id = '';
    if (raw) {
      const fm = raw.match(/\/folders\/([a-zA-Z0-9-_]+)/) || raw.match(/\/d\/([a-zA-Z0-9-_]+)/);
      id = fm ? fm[1] : raw;
      if (!/^[a-zA-Z0-9-_]{10,}$/.test(id)) return send(res, 400, { error: 'Link/ID thư mục Drive không hợp lệ.' });
    }
    await setSetting('kho_photo_folder_id', id);
    audit(req, user, 'Đổi thư mục ảnh Kho', id ? `Thư mục Drive: ${id}` : `Bỏ đặt thư mục ảnh Kho (app dùng thư mục tự tạo "${KHO_PHOTO_FOLDER_NAME}")`);
    return send(res, 200, { ok: true, khoPhotoFolderId: khoPhotoFolderId(), khoPhotoFolderAutoId: khoPhotoAutoFolderId(), khoPhotoFolderName: KHO_PHOTO_FOLDER_NAME });
  }

async function adminApiSettingsDriveTestPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DRIVE_APP_ROOT_NAME, audit, driveAppStatus, isAdmin, send, trashDriveFile, uploadToDrive } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin kiểm tra Google Drive.' });
    let up = null;
    try {
      const st = await driveAppStatus(true);
      const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');
      up = await uploadToDrive({ name: 'TEST-VITOT-DRIVE.png', mimeType: 'image/png', buffer: png, folderId: st.rootFolderId });
      await trashDriveFile(up.id);
      audit(req, user, 'Kiểm tra kết nối Drive', `${DRIVE_APP_ROOT_NAME}: tải ảnh TEST + đưa vào thùng rác thành công (nguồn token: ${st.sourceLabel})`);
      return send(res, 200, { ok: true, folderId: st.rootFolderId, driveSource: st.source, drive: st, test: { uploaded: true, trashed: true, fileId: up.id } });
    } catch (e) {
      audit(req, user, 'Kiểm tra kết nối Drive', `LỖI — ${String(e.message).slice(0, 180)}`);
      return send(res, 400, { ok: false, error: 'Kiểm tra kết nối Drive thất bại: ' + e.message, test: up && up.id ? { uploaded: true, trashed: false, fileId: up.id } : { uploaded: false, trashed: false } });
    }
  }

async function adminApiSettingsPrefsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { getSettingJson, readBody, send, setSettingJson } = deps;

    const b = await readBody(req);
    const all = getSettingJson('prefs', {});
    const cur = all[user.id] || {};
    /* Gộp với lựa chọn đã lưu: mỗi lần gọi chỉ cần gửi trường muốn đổi
       (theme/lang từ Cài đặt cá nhân, rail từ nút thu gọn thanh bên). */
    all[user.id] = {
      theme: ['light', 'dark', 'system'].includes(b.theme) ? b.theme : (cur.theme || 'system'),
      lang: b.lang === 'en' ? 'en' : (b.lang === 'vi' ? 'vi' : (cur.lang || 'vi')),
      rail: b.rail !== undefined ? !!b.rail : !!cur.rail,
      /* .44 (Đ4): công tắc Hiệu ứng chuyển động ở Cài đặt cá nhân —
         mặc định BẬT (chưa lưu = true), tắt thì client gắn lớp
         no-motion lên <html> làm mọi chuyển động về tĩnh ngay. */
      motion: b.motion !== undefined ? !!b.motion : (cur.motion !== undefined ? !!cur.motion : true),
      navLabels: cur.navLabels || {}
    };
    await setSettingJson('prefs', all);
    return send(res, 200, { ok: true, prefs: all[user.id] });
  }

async function adminApiSettingsPinPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, isEasyPin6, isPinMustChange, persistStaffPin, pinFails, pinInUse, pinMatches, pinTempMap, pinTempRecord, readBody, savePinTempMap, send, setPinMustChange, storePinValue, tempPinRecordMatches, tokenHash } = deps;

    const b = await readBody(req);
    const tempRec = pinTempRecord(user.id);
    const sessionHash = tokenHash((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
    const tempCurrentOk = !!(tempRec && tempRec.status === 'used' && tempRec.sessionHash === sessionHash && (await tempPinRecordMatches(tempRec, b.currentPin)));
    if (!(await pinMatches(user.pin, b.currentPin)) && !tempCurrentOk) {
      if (!String(user.pin || '').trim() && !(tempRec && tempRec.status === 'issued'))
        return send(res, 400, { error: 'PIN tạm đã hết hạn hoặc đã dùng và tài khoản chưa có PIN chính. Liên hệ Admin cấp PIN tạm mới.', code: 'TEMP_PIN_EXPIRED' });
      return send(res, 400, { error: 'PIN hiện tại không đúng.' });
    }
    if (!/^\d{6}$/.test(String(b.newPin || ''))) return send(res, 400, { error: 'PIN mới phải gồm đúng 6 chữ số.' });
    if (tempRec && (await tempPinRecordMatches(tempRec, b.newPin))) return send(res, 400, { error: 'PIN mới không được trùng PIN tạm.' });
    if (await pinMatches(user.pin, b.newPin)) return send(res, 400, { error: 'PIN mới không được trùng PIN hiện tại.' });
    if (isEasyPin6(b.newPin)) return send(res, 400, { error: 'PIN mới quá dễ đoán — hãy chọn dãy số khác (tránh số lặp, dãy tăng/giảm liền).' });
    if (await pinInUse(b.newPin, user.id)) return send(res, 400, { error: 'PIN này đã có người dùng.' });
    /* v96: PIN mới chỉ lưu dạng băm scrypt muối riêng; lỗi ghi bền thì
       khôi phục băm cũ trong bộ nhớ, không để lệch nguồn. */
    const oldPinHash = user.pin;
    user.pin = await storePinValue(b.newPin);
    try { await persistStaffPin(user); }
    catch (e) { user.pin = oldPinHash; return send(res, 400, { error: e.message }); }
    /* .40: đặt xong PIN 6 số mới → TẮT cờ bắt buộc đổi PIN (Đ3) để tài
       khoản dùng app bình thường ngay, không cần đăng nhập lại. */
    if (isPinMustChange(user)) { try { await setPinMustChange(user.id, false); } catch (e) { console.error('Tắt cờ bắt buộc đổi PIN (.40) lỗi:', e.message); } }
    if (tempRec) {
      const temps = pinTempMap(); delete temps[user.id];
      try { await savePinTempMap(temps); } catch (e) { console.error('Xoá PIN tạm sau khi đổi PIN lỗi:', e.message); }
    }
    pinFails.delete(user.id);
    audit(req, user, 'Đổi PIN đăng nhập', tempCurrentOk ? 'Đã đặt PIN mới sau khi đăng nhập bằng PIN tạm' : 'Tự đổi PIN của tài khoản đang đăng nhập');
    return send(res, 200, { ok: true });
  }

async function adminApiSettingsConnectionsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEFAULT_IDS, audit, ensureCache, getSettingJson, needAct, readBody, send, setSettingJson, sheetIdFrom, state } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const cur = getSettingJson('conn_overrides', {});
    const changed = [];
    for (const k of Object.keys(DEFAULT_IDS)) { const v = sheetIdFrom(b[k] || ''); if (v) { cur[k] = v; changed.push(k); } }
    await setSettingJson('conn_overrides', cur);
    audit(req, user, 'Đổi kết nối Sheet', changed.length ? `Kết nối: ${changed.join(', ')}` : 'Lưu lại kết nối hiện tại');
    state.loaded = false;
    try { await ensureCache(); } catch (e) { return send(res, 400, { error: e.message }); }
    return send(res, 200, { ok: true });
  }

async function adminApiSettingsDbCheckPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbCheckConnection, dbEnsureKhoSchema, needAct, send } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const r = await dbCheckConnection();
    if (r.ok) { try { await dbEnsureKhoSchema(); } catch (e) { return send(res, 200, { ...r, schemaError: e.message }); } }
    audit(req, user, 'Kiểm tra kết nối PostgreSQL', r.configured ? (r.ok ? `Kết nối OK (${r.ms}ms) · host ${r.pooler ? 'có' : 'KHÔNG có'} -pooler` : 'Lỗi: ' + String(r.error || '').slice(0, 140)) : 'Chưa cấu hình DATABASE_URL');
    return send(res, 200, r);
  }

async function adminApiSettingsDbImportKhoPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, khoPgActive, mirrorPendingKhoVoids, needAct, nowFull, pgImportKho, pinMatches, readBody, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận trên Render → Environment — bộ phận giữ cầu tạm Sheets.' });
    const bImp = await readBody(req);
    /* .88: KHOÁ NẠP Ở MỨC PHÁ HUỶ khi nguồn đang là 'pg' (chuẩn xác nhận
       June chốt 03/12 22:20) — nạp lúc này = database bị thay bằng trạng
       thái Sheet, dữ liệu phát sinh trên database sau lần nạp trước sẽ
       mất. Bắt buộc: lý do (ghi vào NHAT_KY cùng sự kiện nạp) + Admin
       nhập lại đúng PIN của CHÍNH tài khoản đang đăng nhập (kiểm phía
       server bằng pinMatches như /api/settings/pin). Nguồn 'sheet' giữ
       hành vi cũ — nạp không phá dữ liệu đang làm việc. */
    let importReason = '';
    if (khoPgActive()) {
      importReason = String(bImp.reason || '').trim();
      if (!importReason) {
        audit(req, user, 'Nạp dữ liệu Kho vào PostgreSQL', 'Bị chặn: đang ở nguồn PostgreSQL nhưng không nhập lý do nạp lại');
        return send(res, 400, { error: 'Module Kho đang chạy trên PostgreSQL — nạp lại sẽ ghi đè dữ liệu đang làm việc nên bắt buộc nhập lý do.' });
      }
      if (!(await pinMatches(user.pin, bImp.pin))) {
        audit(req, user, 'Nạp dữ liệu Kho vào PostgreSQL', 'Bị chặn: nhập lại PIN không đúng');
        return send(res, 400, { error: 'PIN nhập lại không đúng với tài khoản đang đăng nhập — nạp lại đã bị chặn.' });
      }
    }
    try {
      /* Đang ở chế độ pg mà còn dòng hủy CHƯA GƯƠNG xuống Sheet: thử
         gương bù trước; vẫn chưa gương được thì CHẶN nạp — nạp lại sẽ
         xoá-nạp-lại bảng kho_voids từ Sheet và làm mất đúng những dòng
         hủy chưa có bản sao trên Sheet đó. */
      if (khoPgActive()) {
        const m = await mirrorPendingKhoVoids('trước khi nạp');
        if (m.pending > 0) return send(res, 400, { error: `Còn ${m.pending} dòng hủy phiếu chưa gương được xuống Sheet PHIẾU_HỦY — đã chặn lần nạp này để không mất dữ liệu. Kiểm tra kết nối Sheet rồi bấm "Thử lại gương phiếu hủy" trước.` });
      }
      const report = await pgImportKho();
      await setSettingJson('db_import_kho', { at: nowFull(), by: user.name, ok: report.ok, tables: report.tables, stock: report.stock, headers: report.headers, fieldChecks: report.fieldChecks, notes: report.notes || [] });
      audit(req, user, 'Nạp dữ liệu Kho vào PostgreSQL', (report.ok ? 'Đối chiếu KHỚP 100% (số dòng + từng trường + tồn theo sản phẩm)' : 'Đối chiếu CÓ LỆCH — xem báo cáo nạp trong Cài đặt') + (importReason ? ` · Lý do: ${importReason}` : ''));
      return send(res, 200, { ok: true, report });
    } catch (e) {
      audit(req, user, 'Nạp dữ liệu Kho vào PostgreSQL', 'Lỗi: ' + String(e.message || '').slice(0, 160));
      return send(res, 400, { error: e.message });
    }
  }

async function adminApiSettingsDbSourcePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbCheckConnection, dbConfigured, dbEnsureKhoSchema, dbQuery, invalidateSheetCache, loadKho, needAct, readBody, send, setSetting, stampSheetCache } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const target = String(b.source || '').trim();
    if (!['sheet', 'pg'].includes(target)) return send(res, 400, { error: 'Nguồn không hợp lệ (chỉ sheet / pg).' });
    if (target === 'pg') {
      if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận — chưa chuyển sang PostgreSQL được, giữ cầu tạm Sheets.' });
      const chk = await dbCheckConnection();
      if (!chk.ok) return send(res, 400, { error: 'Kết nối PostgreSQL đang lỗi: ' + String(chk.error || 'không rõ') + ' — chưa chuyển nguồn.' });
      await dbEnsureKhoSchema();
      const n = Number((await dbQuery('SELECT (SELECT COUNT(*) FROM kho_slips) + (SELECT COUNT(*) FROM pos_received_orders) + (SELECT COUNT(*) FROM pos_stock_snapshot) AS c')).rows[0].c);
      if (!(n > 0)) return send(res, 400, { error: 'PostgreSQL chưa có dữ liệu Kho — hãy bấm "Nạp dữ liệu Kho từ Sheet" và đối chiếu khớp trước khi chuyển nguồn.' });
    }
    await setSetting('data_source_kho', target);
    invalidateSheetCache('kho');
    await loadKho();
    stampSheetCache('kho');
    audit(req, user, 'Chuyển nguồn dữ liệu module Kho', target === 'pg' ? 'Sang PostgreSQL (Neon)' : 'Về Google Sheet');
    return send(res, 200, { ok: true, source: target });
  }

async function adminApiSettingsDbImportSettingsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, needAct, nowFull, pgImportSettings, pgSetSetting, send, sessions, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận trên Render → Environment — bộ phận giữ cầu tạm Sheets.' });
    try {
      const report = await pgImportSettings();
      const summary = { at: nowFull(), by: user.name, ok: report.ok, keys: report.keys, sessions: report.sessions, devices: report.devices, sensitive: report.sensitive };
      await setSettingJson('db_import_settings', summary);
      /* Ghi thẳng bản tóm tắt vào bảng settings của Postgres (bất kể
         nguồn hiện tại): đây là siêu dữ liệu CỦA lần nạp vào Postgres —
         nhờ vậy khối Cài đặt vẫn thấy "lần nạp gần nhất" sau khi lật
         nguồn sang pg, và lần nạp sau đối chiếu khoá này hai phía vẫn
         khớp (cùng một giá trị ở cả CAI_DAT lẫn bảng). */
      try { await pgSetSetting('db_import_settings', JSON.stringify(summary)); } catch (e) { console.error('Ghi tóm tắt nạp nền vào PostgreSQL lỗi:', e.message); }
      audit(req, user, 'Nạp nền cài đặt vào PostgreSQL', report.ok
        ? `Đối chiếu KHỚP 100% (${report.keys.sheet} khoá cài đặt · ${report.sessions.sheet} phiên · ${report.devices.sheet} thiết bị)`
        : `Đối chiếu CÓ LỆCH — khoá lệch: ${report.keys.mismatches.slice(0, 8).join(', ') || 'phiên/thiết bị'} (xem báo cáo nạp trong Cài đặt)`);
      return send(res, 200, { ok: true, report });
    } catch (e) {
      audit(req, user, 'Nạp nền cài đặt vào PostgreSQL', 'Lỗi: ' + String(e.message || '').slice(0, 160));
      return send(res, 400, { error: e.message });
    }
  }

async function adminApiSettingsDbSourceSettingsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { accountDevices, audit, dbCheckConnection, dbConfigured, dbEnsureSysSchema, dbQuery, loadSettings, loadSettingsFromPg, needAct, persistSessions, pgSetSetting, readBody, saveAccountDevices, send, setSetting, setSettingSheet, state } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const target = String(b.source || '').trim();
    if (!['sheet', 'pg'].includes(target)) return send(res, 400, { error: 'Nguồn không hợp lệ (chỉ sheet / pg).' });
    try {
      if (target === 'pg') {
        if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận — chưa chuyển sang PostgreSQL được, giữ cầu tạm Sheets.' });
        const chk = await dbCheckConnection();
        if (!chk.ok) return send(res, 400, { error: 'Kết nối PostgreSQL đang lỗi: ' + String(chk.error || 'không rõ') + ' — chưa chuyển nguồn.' });
        await dbEnsureSysSchema();
        const n = Number((await dbQuery('SELECT COUNT(*) AS c FROM settings')).rows[0].c);
        if (!(n > 0)) return send(res, 400, { error: 'PostgreSQL chưa có dữ liệu nền — hãy bấm "Nạp nền cài đặt từ Sheet" và đối chiếu khớp trước khi chuyển nguồn.' });
        /* Giữ cuốn sổ thiết bị trong bộ nhớ TRƯỚC khi nạp lại settings
           từ Postgres (bản trong settings có thể cũ hơn sổ đang sống
           nếu có đăng nhập sau lần nạp) — lát nữa đồng bộ ngược xuống
           bảng để không mất lần đăng ký nào. */
        const bookBefore = accountDevices();
        state.sysSource = 'pg';
        await setSetting('data_source_settings', 'pg'); // bộ nhớ + bảng settings (đường pg của setSetting)
        /* Đồng bộ khoá công tắc sang CAI_DAT cho đường lui (bản app cũ
           đọc công tắc ở Sheet). Lỗi ghi Sheet ở bước này KHÔNG chặn
           việc lật nguồn — bản có thẩm quyền là hàng trong Postgres. */
        try { await setSettingSheet('data_source_settings', 'pg'); }
        catch (e) { console.error('Đồng bộ khoá data_source_settings sang Sheet lỗi (không chặn lật nguồn):', e.message); }
        await loadSettingsFromPg();
        /* Sau khi settings đã là bản Postgres: đồng bộ phiên đang sống
           + sổ thiết bị hiện tại xuống hai bảng riêng. */
        await persistSessions();
        await saveAccountDevices(bookBefore);
        audit(req, user, 'Chuyển nguồn nền cài đặt/phiên/thiết bị', 'Sang PostgreSQL (Neon)');
        return send(res, 200, { ok: true, source: 'pg' });
      }
      /* Về 'sheet': cập nhật hàng công tắc trong Postgres trước (best
         effort — Postgres đang lỗi thì lần khởi động sau tự rơi về
         Sheet theo initSettingsSource), rồi chuyển runtime về Sheet và
         nạp lại settings từ CAI_DAT làm bản có thẩm quyền. */
      if (dbConfigured()) { try { await pgSetSetting('data_source_settings', 'sheet'); } catch (e) { console.error('Ghi khoá data_source_settings=sheet vào PostgreSQL lỗi (vẫn tiếp tục về Sheet):', e.message); } }
      state.sysSource = 'sheet';
      state.devicesPg = null;
      /* Nạp lại settings từ CAI_DAT TRƯỚC (bản có thẩm quyền khi về
         sheet + dựng lại settingsRows trỏ đúng ô Sheet), rồi mới ghi
         khoá công tắc xuống đúng ô đó. */
      await loadSettings();
      await setSetting('data_source_settings', 'sheet'); // bộ nhớ + CAI_DAT (đường sheet của setSetting)
      await persistSessions(); // ghi sổ phiên đang sống xuống blob CAI_DAT để restart ở nguồn sheet còn phiên
      audit(req, user, 'Chuyển nguồn nền cài đặt/phiên/thiết bị', 'Về Google Sheet');
      return send(res, 200, { ok: true, source: 'sheet' });
    } catch (e) {
      audit(req, user, 'Chuyển nguồn nền cài đặt/phiên/thiết bị', 'Lỗi: ' + String(e.message || '').slice(0, 160));
      return send(res, 400, { error: e.message });
    }
  }

async function adminApiSettingsDbWriteLockPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, needAct, readBody, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const locked = !!b.locked;
    await setSettingJson('kho_write_lock', locked);
    audit(req, user, locked ? 'Bật khoá ghi module Kho' : 'Tắt khoá ghi module Kho', locked ? 'Mọi thao tác ghi Kho tạm dừng (bảo trì/cắt chuyển)' : 'Module Kho ghi bình thường trở lại');
    return send(res, 200, { ok: true, writeLock: locked });
  }

async function adminApiSettingsDbVoidMirrorRetryPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, khoPgActive, mirrorPendingKhoVoids, needAct, send } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    if (!khoPgActive()) return send(res, 200, { ok: true, skipped: 'not-pg', mirrored: 0, pending: 0 });
    const r = await mirrorPendingKhoVoids('Admin bấm thử lại');
    audit(req, user, 'Thử lại gương phiếu hủy xuống Sheet', r.ok ? `Đã gương xong — còn chờ ${r.pending}` : `Chưa xong — còn chờ ${r.pending}${r.error ? ' · Lỗi: ' + String(r.error).slice(0, 120) : ''}`);
    return send(res, 200, { ok: true, ...r });
  }

async function adminApiSettingsDbImportShipPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, needAct, nowFull, pgImportShip, pinMatches, readBody, send, setSettingJson, shipPgActive } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    return send(res, 410, { error: 'Ship lưu trực tiếp trên app, không nạp Neon nữa.', code: 'SHIP_APP_LOCAL' });
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận trên Render → Environment — bộ phận giữ cầu tạm Sheets.' });
    const bImp = await readBody(req);
    let importReason = '';
    if (shipPgActive()) {
      importReason = String(bImp.reason || '').trim();
      if (!importReason) {
        audit(req, user, 'Nạp dữ liệu Ship vào PostgreSQL', 'Bị chặn: đang ở nguồn PostgreSQL nhưng không nhập lý do nạp lại');
        return send(res, 400, { error: 'Module Ship đang chạy trên PostgreSQL — nạp lại sẽ ghi đè dữ liệu đang làm việc nên bắt buộc nhập lý do.' });
      }
      if (!(await pinMatches(user.pin, bImp.pin))) {
        audit(req, user, 'Nạp dữ liệu Ship vào PostgreSQL', 'Bị chặn: nhập lại PIN không đúng');
        return send(res, 400, { error: 'PIN nhập lại không đúng với tài khoản đang đăng nhập — nạp lại đã bị chặn.' });
      }
    }
    try {
      const report = await pgImportShip();
      await setSettingJson('db_import_ship', { at: nowFull(), by: user.name, ok: report.ok, tables: report.tables, statuses: report.statuses, stepsByStep: report.stepsByStep, markers: report.markers, claimsDetail: report.claimsDetail, samples: report.samples, headers: report.headers, notes: report.notes || [] });
      audit(req, user, 'Nạp dữ liệu Ship vào PostgreSQL', (report.ok ? `Đối chiếu KHỚP 100% (${report.tables.orders.pg} đơn · tổng COD ${report.tables.orders.pgCod} · ${report.tables.order_steps.pg} dòng thao tác · ${report.tables.ship_claims.pg} claim · ${report.tables.ship_deliveries.pg} bản ghi giao)` : 'Đối chiếu CÓ LỆCH — xem báo cáo nạp Ship trong Cài đặt') + (importReason ? ` · Lý do: ${importReason}` : ''));
      return send(res, 200, { ok: true, report });
    } catch (e) {
      audit(req, user, 'Nạp dữ liệu Ship vào PostgreSQL', 'Lỗi: ' + String(e.message || '').slice(0, 160));
      return send(res, 400, { error: e.message });
    }
  }

async function adminApiSettingsDbSourceShipPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbCheckConnection, dbConfigured, dbEnsureShipSchema, dbQuery, loadShipPgMirrors, needAct, readBody, send, setSetting } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    return send(res, 410, { error: 'Ship lưu trực tiếp trên app, không chuyển nguồn Neon nữa.', code: 'SHIP_APP_LOCAL' });
    const b = await readBody(req);
    const target = String(b.source || '').trim();
    if (!['sheet', 'pg'].includes(target)) return send(res, 400, { error: 'Nguồn không hợp lệ (chỉ sheet / pg).' });
    if (target === 'pg') {
      if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận — chưa chuyển sang PostgreSQL được, giữ cầu tạm Sheets.' });
      const chk = await dbCheckConnection();
      if (!chk.ok) return send(res, 400, { error: 'Kết nối PostgreSQL đang lỗi: ' + String(chk.error || 'không rõ') + ' — chưa chuyển nguồn.' });
      await dbEnsureShipSchema();
      const n = Number((await dbQuery('SELECT (SELECT COUNT(*) FROM orders) + (SELECT COUNT(*) FROM order_steps) + (SELECT COUNT(*) FROM ship_claims) + (SELECT COUNT(*) FROM ship_deliveries) AS c')).rows[0].c);
      if (!(n > 0)) return send(res, 400, { error: 'PostgreSQL chưa có dữ liệu Ship — hãy bấm "Nạp dữ liệu Ship từ Sheet" và đối chiếu khớp trước khi chuyển nguồn.' });
    }
    await setSetting('data_source_ship', target);
    if (target === 'pg') { try { await loadShipPgMirrors(); } catch (e) { console.error('Nạp gương Ship sau khi lật nguồn lỗi:', e.message); } }
    audit(req, user, 'Chuyển nguồn dữ liệu module Ship', target === 'pg' ? 'Sang PostgreSQL (Neon)' : 'Về Google Sheet (DATA SHIP + settings)');
    return send(res, 200, { ok: true, source: target });
  }

async function adminApiSettingsDbWriteLockShipPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, needAct, readBody, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const locked = !!b.locked;
    await setSettingJson('ship_write_lock', locked);
    audit(req, user, locked ? 'Bật khoá ghi module Ship' : 'Tắt khoá ghi module Ship', locked ? 'Mọi thao tác ghi của luồng đơn/ship tạm dừng (bảo trì/cắt chuyển)' : 'Module Ship ghi bình thường trở lại');
    return send(res, 200, { ok: true, writeLock: locked });
  }

async function adminApiSettingsDbImportSalePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, needAct, nowFull, pgImportSale, pinMatches, readBody, salePgActive, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận trên Render → Environment — bộ phận giữ cầu tạm Sheets.' });
    const bImp = await readBody(req);
    let importReason = '';
    if (salePgActive()) {
      importReason = String(bImp.reason || '').trim();
      if (!importReason) {
        audit(req, user, 'Nạp dữ liệu Sale vào PostgreSQL', 'Bị chặn: đang ở nguồn PostgreSQL nhưng không nhập lý do nạp lại');
        return send(res, 400, { error: 'Module Sale đang chạy trên PostgreSQL — nạp lại sẽ ghi đè dữ liệu đang làm việc nên bắt buộc nhập lý do.' });
      }
      if (!(await pinMatches(user.pin, bImp.pin))) {
        audit(req, user, 'Nạp dữ liệu Sale vào PostgreSQL', 'Bị chặn: nhập lại PIN không đúng');
        return send(res, 400, { error: 'PIN nhập lại không đúng với tài khoản đang đăng nhập — nạp lại đã bị chặn.' });
      }
    }
    try {
      const report = await pgImportSale();
      await setSettingJson('db_import_sale', { at: nowFull(), by: user.name, ok: report.ok, tables: report.tables, settings: report.settings, mirror: report.mirror, kpiSpotCheck: report.kpiSpotCheck, headers: report.headers, notes: report.notes || [] });
      const t = report.tables || {};
      const cnt = k => (t[k] && t[k].pg != null ? t[k].pg : 0);
      audit(req, user, 'Nạp dữ liệu Sale vào PostgreSQL', (report.ok ? `Đối chiếu KHỚP 100% (${cnt('reports')} báo cáo ngày · ${cnt('errors')} bản ghi lỗi · ${cnt('kpiPlan')} dòng kế hoạch KPI · ${cnt('oldCust')} ngày KH cũ team)` : 'Đối chiếu CÓ LỆCH / có tab bị dừng — xem báo cáo nạp Sale trong Cài đặt') + (importReason ? ` · Lý do: ${importReason}` : ''));
      return send(res, 200, { ok: true, report });
    } catch (e) {
      audit(req, user, 'Nạp dữ liệu Sale vào PostgreSQL', 'Lỗi: ' + String(e.message || '').slice(0, 160));
      return send(res, 400, { error: e.message });
    }
  }

async function adminApiSettingsDbSourceSalePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbCheckConnection, dbConfigured, dbEnsureSaleSchema, ensureSaleStore, loadSaleStoreFromPg, needAct, readBody, salePgCounts, saleStore, send, setSetting } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const target = String(b.source || '').trim();
    if (!['sheet', 'pg'].includes(target)) return send(res, 400, { error: 'Nguồn không hợp lệ (chỉ sheet / pg).' });
    if (target === 'pg') {
      if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận — chưa chuyển sang PostgreSQL được, giữ cầu tạm Sheets.' });
      const chk = await dbCheckConnection();
      if (!chk.ok) return send(res, 400, { error: 'Kết nối PostgreSQL đang lỗi: ' + String(chk.error || 'không rõ') + ' — chưa chuyển nguồn.' });
      await dbEnsureSaleSchema();
      const c = await salePgCounts();
      const n = Object.values(c).reduce((a, v) => a + (Number(v) || 0), 0);
      if (!(n > 0)) return send(res, 400, { error: 'PostgreSQL chưa có dữ liệu Sale — hãy bấm "Nạp dữ liệu Sale từ Sheet" và đối chiếu khớp trước khi chuyển nguồn.' });
    }
    await setSetting('data_source_sale', target);
    if (target === 'pg') { try { await loadSaleStoreFromPg(); } catch (e) { console.error('Nạp kho Sale từ PostgreSQL sau khi lật nguồn lỗi:', e.message); } }
    else { saleStore.mode = null; try { await ensureSaleStore(); } catch (e) { console.error('Khởi tạo lại kho Sale Sheet sau khi lật về sheet lỗi:', e.message); } }
    audit(req, user, 'Chuyển nguồn dữ liệu module Sale', target === 'pg' ? 'Sang PostgreSQL (Neon)' : 'Về Google Sheet (DATA SALE VITOT + settings)');
    return send(res, 200, { ok: true, source: target });
  }

async function adminApiSettingsDbWriteLockSalePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, needAct, readBody, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const locked = !!b.locked;
    await setSettingJson('sale_write_lock', locked);
    audit(req, user, locked ? 'Bật khoá ghi module Sale' : 'Tắt khoá ghi module Sale', locked ? 'Mọi thao tác ghi của module Sale tạm dừng (bảo trì/cắt chuyển)' : 'Module Sale ghi bình thường trở lại');
    return send(res, 200, { ok: true, writeLock: locked });
  }

async function adminApiSettingsSaleMirrorCleanupPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, deleteSetting, needAct, pinMatches, readBody, saleMirrorKeysPresent, send } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const reason = String(b.reason || '').trim();
    if (!reason) {
      audit(req, user, 'Dọn khoá gương Sale cũ', 'Bị chặn: không nhập lý do');
      return send(res, 400, { error: 'Dọn khoá gương là thao tác phá huỷ — bắt buộc nhập lý do.' });
    }
    if (!(await pinMatches(user.pin, b.pin))) {
      audit(req, user, 'Dọn khoá gương Sale cũ', 'Bị chặn: nhập lại PIN không đúng');
      return send(res, 400, { error: 'PIN nhập lại không đúng với tài khoản đang đăng nhập — dọn khoá gương đã bị chặn.' });
    }
    const present = saleMirrorKeysPresent();
    if (!present.length) return send(res, 400, { error: 'Không còn khoá gương Sale nào trong cài đặt — không có gì để dọn.' });
    try {
      for (const k of present) await deleteSetting(k);
    } catch (e) {
      audit(req, user, 'Dọn khoá gương Sale cũ', 'Lỗi khi xoá: ' + String(e.message || '').slice(0, 140));
      return send(res, 400, { error: 'Xoá khoá gương lỗi: ' + e.message });
    }
    audit(req, user, 'Dọn khoá gương Sale cũ', `Đã xoá ${present.length} khoá: ${present.join(', ')} · Lý do: ${reason}`);
    return send(res, 200, { ok: true, removed: present });
  }

async function adminApiSettingsDbImportSystemPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, loadMessages, loadSystemPgMirrors, needAct, nowFull, pgImportSystem, pgLoadStaff, pinMatches, readBody, send, setSettingJson, systemPgActive } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận trên Render → Environment — bộ phận giữ cầu tạm Sheets.' });
    const bImp = await readBody(req);
    let importReason = '';
    if (systemPgActive()) {
      importReason = String(bImp.reason || '').trim();
      if (!importReason) {
        audit(req, user, 'Nạp dữ liệu Hệ thống vào PostgreSQL', 'Bị chặn: đang ở nguồn PostgreSQL nhưng không nhập lý do nạp lại');
        return send(res, 400, { error: 'Module Hệ thống đang chạy trên PostgreSQL — nạp lại sẽ ghi đè dữ liệu đang làm việc nên bắt buộc nhập lý do.' });
      }
      if (!(await pinMatches(user.pin, bImp.pin))) {
        audit(req, user, 'Nạp dữ liệu Hệ thống vào PostgreSQL', 'Bị chặn: nhập lại PIN không đúng');
        return send(res, 400, { error: 'PIN nhập lại không đúng với tài khoản đang đăng nhập — nạp lại đã bị chặn.' });
      }
    }
    try {
      const report = await pgImportSystem();
      await setSettingJson('db_import_system', { at: nowFull(), by: user.name, ok: report.ok, staff: report.staff, audit: report.audit, login: report.login, notifications: report.notifications, attendance: report.attendance, mirrorCleanup: report.mirrorCleanup, notes: report.notes || [] });
      const mc = report.mirrorCleanup || {};
      audit(req, user, 'Nạp dữ liệu Hệ thống vào PostgreSQL',
        (report.ok
          ? `Đối chiếu KHỚP 100% (${report.staff.pg} nhân viên · ${report.audit.pg} dòng nhật ký · ${report.login.pg} dòng đăng nhập · ${report.notifications.pg} thông báo · ${report.attendance.pg} bản ghi điểm danh · tổng giờ làm tháng ${report.attendance.month} toàn team khớp)`
          : 'Đối chiếu CÓ LỆCH — xem báo cáo nạp Hệ thống trong Cài đặt')
        + (mc.done ? ` · Đã xoá ${mc.keys.length} khoá gương Sale khỏi settings (${mc.keys.join(', ')})` : '')
        + (importReason ? ` · Lý do: ${importReason}` : ''));
      /* Sau nạp: nếu đang ở nguồn pg thì nạp lại nhân sự + thông báo +
         gương điểm danh từ chính dữ liệu vừa nạp để app dùng ngay. */
      if (systemPgActive()) {
        try { await pgLoadStaff(); await loadMessages(); await loadSystemPgMirrors(); }
        catch (e) { console.error('Nạp lại dữ liệu Hệ thống sau khi nạp (pg) lỗi:', e.message); }
      }
      return send(res, 200, { ok: true, report });
    } catch (e) {
      audit(req, user, 'Nạp dữ liệu Hệ thống vào PostgreSQL', 'Lỗi: ' + String(e.message || '').slice(0, 160));
      return send(res, 400, { error: e.message });
    }
  }

async function adminApiSettingsDbSourceSystemPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbCheckConnection, dbConfigured, dbEnsureSystemSchema, dbQuery, loadMessages, loadStaff, loadSystemPgMirrors, needAct, pgLoadStaff, readBody, send, setSetting, state } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const target = String(b.source || '').trim();
    if (!['sheet', 'pg'].includes(target)) return send(res, 400, { error: 'Nguồn không hợp lệ (chỉ sheet / pg).' });
    if (target === 'pg') {
      if (!dbConfigured()) return send(res, 400, { error: 'Chưa cấu hình biến Neon bộ phận — chưa chuyển sang PostgreSQL được, giữ cầu tạm Sheets.' });
      const chk = await dbCheckConnection();
      if (!chk.ok) return send(res, 400, { error: 'Kết nối PostgreSQL đang lỗi: ' + String(chk.error || 'không rõ') + ' — chưa chuyển nguồn.' });
      await dbEnsureSystemSchema();
      const n = Number((await dbQuery('SELECT COUNT(*) AS c FROM staff')).rows[0].c);
      if (!(n > 0)) return send(res, 400, { error: 'PostgreSQL chưa có dữ liệu nhân sự — hãy bấm "Nạp dữ liệu Hệ thống từ Sheet" và đối chiếu khớp trước khi chuyển nguồn.' });
    }
    await setSetting('data_source_system', target);
    if (target === 'pg') {
      try { await pgLoadStaff(); } catch (e) { console.error('Nạp nhân sự từ PostgreSQL sau khi lật nguồn lỗi:', e.message); }
      try { await loadSystemPgMirrors(); } catch (e) { console.error('Nạp gương điểm danh sau khi lật nguồn Hệ thống lỗi:', e.message); }
      try { await loadMessages(); } catch (e) { console.error('Nạp thông báo sau khi lật nguồn Hệ thống lỗi:', e.message); }
    } else {
      state.attendancePg = null;
      try { await loadStaff(); } catch (e) { console.error('Nạp lại nhân sự từ Sheet sau khi lật về sheet lỗi:', e.message); }
      try { await loadMessages(); } catch (e) { console.error('Nạp lại thông báo từ Sheet sau khi lật về sheet lỗi:', e.message); }
    }
    audit(req, user, 'Chuyển nguồn dữ liệu module Hệ thống', target === 'pg' ? 'Sang PostgreSQL (Neon)' : 'Về Google Sheet (file HR + settings)');
    return send(res, 200, { ok: true, source: target });
  }

async function adminApiSettingsDbWriteLockSystemPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, needAct, readBody, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const locked = !!b.locked;
    await setSettingJson('system_write_lock', locked);
    audit(req, user, locked ? 'Bật khoá ghi module Hệ thống' : 'Tắt khoá ghi module Hệ thống', locked ? 'Mọi thao tác ghi dữ liệu hệ thống tạm dừng (bảo trì/cắt chuyển)' : 'Module Hệ thống ghi bình thường trở lại');
    return send(res, 200, { ok: true, writeLock: locked });
  }

async function adminApiSettingsExportSheetPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, buildExportTabs, createExportWorkbook, exportCounts, exportSets, needAct, parseExportRange, readBody, send } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const setKey = String(b.dataset || '').trim();
    if (!exportSets()[setKey]) return send(res, 400, { error: 'Bộ dữ liệu không hợp lệ (kho / ship / sale / system).' });
    let range;
    try { range = parseExportRange(b); } catch (e) { return send(res, 400, { error: e.message }); }
    const name = `XUAT_${setKey.toUpperCase()}_${range.from}_${range.to}`;
    try {
      const tabs = await buildExportTabs(setKey, range);
      const wb = await createExportWorkbook({ title: name, folderId: '', tabs });
      const counts = exportCounts(tabs);
      audit(req, user, 'Xuất Google Sheet', `${exportSets()[setKey].label} · ${range.from} → ${range.to} · ${Object.values(counts).reduce((a, x) => a + x, 0)} dòng · ${wb.link}`);
      return send(res, 200, { ok: true, fileId: wb.id, link: wb.link, name, counts });
    } catch (e) {
      audit(req, user, 'Xuất Google Sheet', `LỖI (${exportSets()[setKey].label} · ${range.from} → ${range.to}): ` + String(e.message || '').slice(0, 160));
      return send(res, 400, { error: e.message });
    }
  }

async function adminApiSettingsExportCsvPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, buildExportTabs, buildZipBuffer, exportCounts, exportSets, needAct, parseExportRange, readBody, rowsToCsvBuffer, send } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const setKey = String(b.dataset || '').trim();
    if (!exportSets()[setKey]) return send(res, 400, { error: 'Bộ dữ liệu không hợp lệ (kho / ship / sale / system).' });
    let range;
    try { range = parseExportRange(b); } catch (e) { return send(res, 400, { error: e.message }); }
    const name = `XUAT_${setKey.toUpperCase()}_${range.from}_${range.to}`;
    try {
      const tabs = await buildExportTabs(setKey, range);
      const counts = exportCounts(tabs);
      const zip = buildZipBuffer(tabs.map(t => ({ name: t.title + '.csv', buffer: rowsToCsvBuffer(t.rows) })));
      audit(req, user, 'Tải CSV dữ liệu', `${exportSets()[setKey].label} · ${range.from} → ${range.to} · ${Object.values(counts).reduce((a, x) => a + x, 0)} dòng · gói ${name}.zip (${tabs.length} file CSV)`);
      res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${name}.zip"`, 'Content-Length': String(zip.length) });
      return res.end(zip);
    } catch (e) {
      audit(req, user, 'Tải CSV dữ liệu', `LỖI (${exportSets()[setKey].label} · ${range.from} → ${range.to}): ` + String(e.message || '').slice(0, 160));
      return send(res, 400, { error: e.message });
    }
  }

async function adminApiSettingsArchiveConfigPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, needAct, normTimeSetting, readBody, send, setSettingJson } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const b = await readBody(req);
    const time = normTimeSetting(b.time);
    if (!time) return send(res, 400, { error: 'Giờ lưu trữ không hợp lệ (cần dạng HH:MM, 00:00–23:59).' });
    const cfg = { enabled: !!b.enabled, time };
    await setSettingJson('archive_export', cfg);
    audit(req, user, 'Cấu hình lưu trữ tự động', cfg.enabled ? `BẬT · mỗi đêm lúc ${cfg.time} (giờ Việt Nam)` : 'Đã TẮT lưu trữ tự động');
    return send(res, 200, { ok: true, archiveExport: cfg });
  }

async function adminApiSettingsArchiveRunPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { archiveLastRun, needAct, runArchiveExport, send } = deps;

    if (!needAct(req, res, 'settings-connections')) return;
    const r = await runArchiveExport('thủ công', user.name);
    if (!r.ok) return send(res, 400, { error: r.error || 'Lưu trữ thất bại.', archiveLastRun: archiveLastRun() });
    return send(res, 200, { ok: true, name: r.name, fileId: r.fileId, link: r.link, counts: r.counts, archiveLastRun: archiveLastRun() });
  }

async function adminApiStaffProfileHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbEnsureSystemSchema, dbQuery, normalizeStaffPhone, pgLoadStaff, readBody, refreshHr, send, state, systemPgActive } = deps;

    await refreshHr(false);
    let me = state.staff.find(s => user.id && String(s.id) === String(user.id))
      || state.staff.find(s => s.name === user.name && s.dept === user.dept)
      || state.staff.find(s => s.name === user.name);
    if (!me) return send(res, 404, { error: 'Chưa thấy hồ sơ nhân sự của tài khoản này.' });
    const profileOf = s => ({ id:s.id, name:s.name||'', dept:s.dept||'', boPhan:s.boPhan||'',
      role:s.role||'', phone:String(s.phone||''), dob:String(s.dob||'').slice(0,10),
      address:String(s.address||''), gmail:String(s.gmail||''),
      joined:String(s.joined||'').slice(0,10), startDate:String(s.joined||'').slice(0,10) });
    if (method === 'GET') return send(res, 200, { ok:true, profile:profileOf(me) });
    const b = await readBody(req);
    const clean=(v,n)=>String(v==null?'':v).trim().replace(/\s+/g,' ').slice(0,n);
    /* v2.201226.14: trường KHÔNG gửi (hoặc null) thì giữ nguyên giá trị
       hiện tại, chỉ ghi trường có mặt; gửi chuỗi rỗng = chủ động xóa
       trường đó (trừ tên: rỗng thì giữ tên cũ). */
    const hasField=k=>Object.prototype.hasOwnProperty.call(b,k)&&b[k]!==undefined&&b[k]!==null;
    const next={name:me.name,phone:String(me.phone||''),dob:String(me.dob||'').slice(0,10),
      address:String(me.address||''),gmail:String(me.gmail||'')};
    if(hasField('name')) next.name=clean(b.name,120)||me.name;
    if(hasField('phone')){
      const phoneRaw=clean(b.phone,30);
      const phoneNorm=normalizeStaffPhone(phoneRaw);
      if(phoneRaw && !phoneNorm.ok) return send(res,400,{error:phoneNorm.error});
      next.phone=phoneRaw?phoneNorm.phone:'';
    }
    if(hasField('dob')){
      next.dob=clean(b.dob,10);
      if(next.dob && !/^\d{4}-\d{2}-\d{2}$/.test(next.dob)) return send(res,400,{error:'Ngày sinh chưa đúng.'});
    }
    if(hasField('gmail')){
      next.gmail=clean(b.gmail,120).toLowerCase();
      if(next.gmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(next.gmail)) return send(res,400,{error:'Gmail chưa đúng dạng.'});
    }
    if(hasField('address')) next.address=clean(b.address,240);
    /* v4.271226.94: chỉ Họ và tên, SĐT, Địa chỉ bắt buộc. */
    const missingProfile=[
      ['Họ và tên',next.name],['SĐT',next.phone],
      ['Địa chỉ',next.address]
    ].filter(([,value])=>!String(value||'').trim())
      .map(([label])=>label);
    if(missingProfile.length)
      return send(res,400,{error:'Chưa đủ thông tin bắt buộc: '
        +missingProfile.join(', ')+'.'});
    try{
      if(systemPgActive()){
        await dbEnsureSystemSchema();
        const rows=await dbQuery(`UPDATE staff SET full_name=$1,phone=$2,dob=$3,
          address=$4,gmail=$5 WHERE legacy_id=$6
          RETURNING legacy_id,full_name,dept,role,phone,dob,address,gmail,joined`,
          [next.name,next.phone,next.dob,next.address,next.gmail,me.id]);
        if(!rows.rows.length) return send(res,404,{error:'Chưa thấy dòng hồ sơ trong Neon để lưu.'});
        await pgLoadStaff();
        me=state.staff.find(s=>String(s.id)===String(me.id))||me;
      }else{
        Object.assign(me,next);
      }
      audit(req,user,'Cập nhật hồ sơ cá nhân',me.name+' · '+me.boPhan);
      return send(res,200,{ok:true,profile:profileOf(me)});
    }catch(e){ return send(res,400,{error:e.message}); }
  }

async function adminApiStaffForceLogoutPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, killStaffSessions, needAdmin, readBody, refreshHr, send, state, vhLocNormText } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req).catch(() => ({}));
    const name = String((b && b.name) || '').trim();
    const idIn = String((b && (b.id || b.staffId)) || '').trim();
    if (!name && !idIn) return send(res, 400, { error: 'Chưa nêu tên nhân viên cần đăng xuất.' });
    await refreshHr(false);
    const target = state.staff.find(s => s.active && ((idIn && String(s.id) === idIn) || (name && s.name === name)))
      || state.staff.find(s => s.active && name && vhLocNormText(s.name) === vhLocNormText(name));
    if (!target) return send(res, 404, { error: 'Không tìm thấy nhân viên ' + (name || idIn) + '.' });
    const killed = await killStaffSessions(target.id, false);
    audit(req, user, 'Đăng xuất cưỡng bức', `${target.name} · hủy ${killed} phiên`);
    return send(res, 200, { ok: true, name: target.name, killed });
  }

async function adminApiStaffGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canDo, departmentNames, isAdmin, migratePlainStaffPins, pinPlainMigrationSummary, pinStorageCounts, pinTempRecord, recoverShipPosKeys, refreshHr, send, shipPosPublic, staffPinStatus, state, vhLocNormText } = deps;

    const staffReaderAdminRole = user.dept === 'quantri'
      && /\badmin\b/i.test(vhLocNormText(user.role || ''));
    if (!(canDo(user, 'settings-staff') || user.dept === 'hcns'
        || staffReaderAdminRole))
      return send(res, 403, { error: 'Chỉ HCNS/Admin mới xem danh sách nhân sự.' });
    await refreshHr(false); // .81: nhân sự làm mới theo TTL 25s
    if (isAdmin(user) || staffReaderAdminRole) {
      try { await migratePlainStaffPins({ source: 'admin-mo-nhan-su' }); } catch (e) { console.error('[pin-plain] Migration khi Admin mở Nhân sự lỗi:', e.message); }
    }
    /* v98: còn ship thiếu key → thử khôi phục từ nguồn cũ (ghìm 60s,
       chỉ bù chỗ thiếu) trước khi trả trạng thái Đã cài/Chưa cài. */
    try { await recoverShipPosKeys('mở danh sách nhân sự', false); } catch (e) { console.error('[ship-pos-key] Khôi phục key khi mở Nhân sự lỗi:', e.message); }
    /* v96 LUẬT CỨNG: đáp TUYỆT ĐỐI không chứa pin/hash — chỉ pinStatus
       (Đã đặt/Chưa đặt/PIN tạm chờ/PIN tạm đã dùng/PIN tạm hết hạn) +
       hạn PIN tạm cho bảng Nhân sự hiển thị trạng thái + nút Cấp PIN
       tạm. tempPinStatus giữ tương thích bảng THIẾT KẾ .96 đang đọc. */
    return send(res, 200, { staff: state.staff.map(s => {
      const st = staffPinStatus(s);
      const tr = pinTempRecord(s.id);
      const tempActive = !!(tr && ((tr.status === 'issued' && Number(tr.expiresAt) > Date.now()) || tr.status === 'used'));
      return { id: s.id, row: s.row, name: s.name, boPhan: s.boPhan, dept: s.dept, role: s.role, pinStatus: st.pinStatus, pinViewable: !!st.pinViewable, pinKind: st.pinKind, tempPinStatus: tempActive ? tr.status : '', tempPinExpiresAt: st.tempPinExpiresAt, phone: String(s.phone || ''), dob: String(s.dob || ''), address: String(s.address || ''), gmail: String(s.gmail || ''), joined: String(s.joined || ''), startDate: String(s.joined || ''), workForm: String(s.workForm || ''), form: String(s.workForm || ''), workTime: String(s.workTime || ''), contractType: String(s.contractType || ''), contractEnd: String(s.contractEnd || ''), doc: String(s.doc || ''), docDue: String(s.docDue || ''), baseSalary: Number(s.baseSalary) || 0, active: s.active, status: String(s.status || (s.active ? 'Đang làm' : 'Nghỉ việc')), deleted: /đã xóa|deleted/i.test(String(s.status || '')), posKey: shipPosPublic(s) };
    }), source: state.staffSource, departments: departmentNames(),
      ...((isAdmin(user) || staffReaderAdminRole)
        ? { pinStorage: pinStorageCounts(), pinPlainMigration: pinPlainMigrationSummary() } : {}) });
  }

async function adminApiStaffPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { HR_TABS, WRITABLE, apiValuesAppend, apiValuesUpdate, audit, canAct, connIds, dbEnsureSystemSchema, dbQuery, departmentNames, deptOfBoPhan, isDirector, isEasyPin6, isPinEncrypted, isPinMustChange, killStaffSessions, loadStaff, normalizeStaffPhone, pgLoadStaff, pinFails, pinInUse, pinMatches, pinTempMap, pinTempRecord, plainPinValue, readBody, requireWritable, savePinTempMap, send, setPinMustChange, staffPinStatus, state, storePinValue, systemPgActive, vhLocNormText } = deps;

    const staffWriterAdminRole = user.dept === 'quantri'
      && /\badmin\b/i.test(vhLocNormText(user.role || ''));
    const staffWriterFull = canAct(user, 'settings-staff')
      || staffWriterAdminRole;
    if (!(staffWriterFull || user.dept === 'hcns'))
      return send(res, 403, { error: 'Chỉ HCNS/Admin mới thêm/sửa nhân sự.' });
    const b = await readBody(req);
    const name = String(b.name || '').trim();
    if (!name) return send(res, 400, { error: 'Chưa nhập Họ và tên bắt buộc.' });
    const target = b.id ? state.staff.find(s => s.id === b.id) : null;
    /* v96: sửa nhân sự KHÔNG gửi pin (thiếu trường hoặc rỗng) = giữ
       nguyên PIN cũ (kể cả đang chờ PIN tạm); gửi pin mới = kiểm tra
       rồi băm scrypt; thêm mới bắt buộc PIN 6 số rồi băm. Đáp/audit
       không bao giờ chứa giá trị PIN. */
    const pinProvided = String(b.pin == null ? '' : b.pin).trim() !== '';
    const keepPin = !!(target && !pinProvided);
    if (!keepPin && !/^\d{6}$/.test(String(b.pin || ''))) return send(res, 400, { error: 'PIN phải gồm đúng 6 chữ số.' });
    if (!keepPin && isEasyPin6(b.pin)) return send(res, 400, { error: 'PIN quá dễ đoán — hãy chọn dãy số khác (tránh số lặp, dãy tăng/giảm liền).' });
    /* .32: SĐT hồ sơ — chỉ xử lý khi client GỬI field phone (bản
       client cũ không gửi thì giữ nguyên số đã lưu, không xoá
       oan); gửi rỗng = xoá số; sai định dạng → 400. */
    const hasPhoneField = Object.prototype.hasOwnProperty.call(b, 'phone');
    const phoneNorm = hasPhoneField ? normalizeStaffPhone(b.phone) : null;
    if (phoneNorm && !phoneNorm.ok) return send(res, 400, { error: phoneNorm.error });
    const phone = hasPhoneField ? phoneNorm.phone : String((target && target.phone) || '');
    const hasAddressField = Object.prototype.hasOwnProperty.call(b, 'address');
    const address = hasAddressField
      ? String(b.address || '').trim().replace(/\s+/g, ' ').slice(0, 240)
      : String((target && target.address) || '');
    /* v4.271226.94: chỉ Họ và tên, SĐT, Địa chỉ bắt buộc khi
       thêm/sửa nhân sự; trường còn lại bổ sung sau. */
    const missingStaff=[['SĐT',phone],['Địa chỉ',address]]
      .filter(([,value])=>!String(value||'').trim())
      .map(([label])=>label);
    if (missingStaff.length)
      return send(res, 400, { error: 'Chưa đủ thông tin bắt buộc: '
        + missingStaff.join(', ') + '.' });
    /* Gửi lại đúng PIN hiện tại (client cũ điền sẵn) = không đổi PIN,
       giữ nguyên chuỗi băm + phiên; PIN khác phải không trùng ai
       (verify băm) rồi mới băm lưu. */
    const samePin = !!(target && pinProvided && (await pinMatches(target.pin, b.pin)));
    if (pinProvided && !samePin && (await pinInUse(b.pin, target ? target.id : ''))) return send(res, 400, { error: 'PIN này đã có người dùng.' });
    const pinChanged = !!(target && pinProvided && !samePin);
    let storedPin;
    if (keepPin || samePin) {
      storedPin = String(target.pin || '');
      if (storedPin && isPinEncrypted(storedPin)) storedPin = plainPinValue(storedPin) || storedPin; /* v32: PIN mã hóa cũ giải mã chuyển thẳng, không mã hóa/băm lại */
    } else storedPin = await storePinValue(b.pin);
    /* .88: Bộ phận phải thuộc danh sách bộ phận động (đã gồm mọi giá trị
       đang có trong nhân sự nên sửa nhân sự cũ không bao giờ kẹt) — tên
       ngoài danh sách bị chặn, Admin tạo bộ phận trước ở POST
       /api/departments. */
    const boPhan = String(b.boPhan || '').trim();
    if (!boPhan) return send(res, 400, { error: 'Chưa chọn bộ phận.' });
    if (!departmentNames().includes(boPhan)) return send(res, 400, { error: `Bộ phận "${boPhan}" chưa có trong danh sách bộ phận — Admin hãy tạo bộ phận này trước (Cài đặt → Nhân sự → Tạo bộ phận).` });
    if (!staffWriterFull) {
      const targetDeptKey = target ? target.dept : '';
      const nextDeptKey = deptOfBoPhan(boPhan).key;
      if (targetDeptKey === 'admin' || nextDeptKey === 'admin'
          || isDirector(target || {}) || /giám đốc|giam doc|director|ceo/i
            .test(String(b.role || '') + ' ' + boPhan))
        return send(res, 403, { error: 'HCNS không sửa/tạo tài khoản Admin hoặc Giám đốc.' });
      if (target && pinProvided && !samePin)
        return send(res, 403, { error: 'HCNS không đổi PIN nhân sự đã có mã đăng nhập.' });
    }
    const rowVals = [name, boPhan, String(b.role || ''), storedPin, b.active === false ? 'Nghỉ' : 'Đang làm'];
    try {
      /* .92 (Module 4): nguồn Hệ thống 'pg' → nhân sự ghi vào bảng
         staff trên PostgreSQL: sửa theo legacy_id; thêm mới lấy
         row_no = max + 1 và legacy_id = 'staff-r<row_no>' (đúng định
         danh Sheet). Ghi xong nạp lại danh sách từ Postgres. */
      if (systemPgActive()) {
        await dbEnsureSystemSchema();
        if (target) {
          await dbQuery('UPDATE staff SET full_name = $1, dept = $2, role = $3, pin = $4, status = $5, phone = $6, address = $7 WHERE legacy_id = $8',
            [rowVals[0], rowVals[1], rowVals[2], rowVals[3], rowVals[4], phone, address, target.id]);
        } else {
          const mx = await dbQuery('SELECT COALESCE(MAX(row_no), 1) AS m FROM staff');
          const rowNo = (Number(mx.rows[0].m) || 1) + 1;
          await dbQuery('INSERT INTO staff (row_no, legacy_id, full_name, dept, role, pin, status, phone, address) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
            [rowNo, 'staff-r' + rowNo, rowVals[0], rowVals[1], rowVals[2], rowVals[3], rowVals[4], phone, address]);
        }
        await pgLoadStaff();
      } else {
        requireWritable();
        if (target && target.row) await apiValuesUpdate(connIds().hr, HR_TABS.staff, `A${target.row}`, [rowVals], true);
        else await apiValuesAppend(connIds().hr, HR_TABS.staff, [rowVals], true);
        if (WRITABLE) await loadStaff();
        else { // dry-run / chưa ghi thật: cập nhật bộ nhớ
          if (target) Object.assign(target, { name, boPhan: rowVals[1], dept: deptOfBoPhan(rowVals[1]).key, role: rowVals[2], pin: rowVals[3], status: rowVals[4], phone, address, active: b.active !== false });
          else state.staff.push({ id: 'staff-local-' + Date.now(), row: null, name, boPhan: rowVals[1], dept: deptOfBoPhan(rowVals[1]).key, role: rowVals[2], pin: rowVals[3], phone, address, status: 'Đang làm', active: true });
        }
        /* .32: đường Sheet KHÔNG có cột SĐT (tab giữ 5 cột) → sau
           khi ghi/nạp lại, gán phone vào đúng object nhân sự trong
           BỘ NHỚ để app dùng ngay trong phiên này (dry-run + Sheet
           writable đều vậy; production chạy Postgres nên số lưu
           bền ở cột staff.phone). */
        const savedStaff = target ? state.staff.find(s => s.id === target.id)
          : [...state.staff].reverse().find(s => s.name === name && s.boPhan === boPhan);
        if (savedStaff) { savedStaff.phone = phone; savedStaff.address = address; }
      }
      if (pinChanged) {
        /* Admin đặt PIN mới qua sửa nhân sự: PIN tạm cũ + cờ bắt đổi +
           mọi phiên của tài khoản mất hiệu lực như cấp PIN tạm. */
        if (pinTempRecord(target.id)) { const temps = pinTempMap(); delete temps[target.id]; await savePinTempMap(temps); }
        if (isPinMustChange(target)) await setPinMustChange(target.id, false);
        await killStaffSessions(target.id, true);
        pinFails.delete(target.id);
      }
      audit(req, user, target ? 'Sửa nhân sự' : 'Thêm nhân sự', `${name} · ${rowVals[1]} · ${rowVals[2]} · ${rowVals[4]}${pinChanged ? ' · đã đổi PIN (không ghi giá trị)' : (!target ? ' · đã đặt PIN (không ghi giá trị)' : '')}`);
      const savedStaffRow = target
        ? state.staff.find(s => s.id === target.id)
        : [...state.staff].reverse().find(s => s.name === name && s.boPhan === boPhan);
      return send(res, 200, { ok: true, staff: savedStaffRow ? {
        id: savedStaffRow.id, name: savedStaffRow.name,
        boPhan: savedStaffRow.boPhan, dept: savedStaffRow.dept,
        role: savedStaffRow.role, phone: String(savedStaffRow.phone || ''),
        address: String(savedStaffRow.address || address || ''),
        active: savedStaffRow.active,
        status: String(savedStaffRow.status || (savedStaffRow.active ? 'Đang làm' : 'Nghỉ việc')),
        pinStatus: staffPinStatus(savedStaffRow).pinStatus
      } : null });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }

async function adminApiStaffDeleteSoftPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, canAct, dbEnsureSystemSchema, dbQuery, deviceExtras, isAdmin, killStaffSessions, needUser, pgLoadStaff, pinFails, pinTempMap, readBody, refreshHr, saveDeviceExtras, savePinTempMap, send, setPinMustChange, state, systemPgActive, vhLocNormText } = deps;

    const actor = needUser(req, res); if (!actor) return;
    const actorAdminRole = actor.dept === 'quantri'
      && /\badmin\b/i.test(vhLocNormText(actor.role || ''));
    if (!(isAdmin(actor) || actor.dept === 'hcns' || actorAdminRole
        || canAct(actor, 'settings-staff')))
      return send(res, 403, { error: 'Chỉ HCNS/Admin mới xóa nhân sự được.' });
    const b = await readBody(req);
    if (b.confirm !== true)
      return send(res, 400, { error: 'Xóa nhân sự cần xác nhận trước.' });
    await refreshHr('fp');
    const wantedId = String(b.id || '').trim();
    const name = String(b.name || '').trim();
    const boPhan = String(b.boPhan || b.dept || '').trim();
    let candidates = wantedId
      ? state.staff.filter(s => s.id === wantedId)
      : state.staff.filter(s => s.name === name && s.boPhan === boPhan
          && !/đã xóa|deleted/i.test(String(s.status || '')));
    if (!wantedId && candidates.length > 1) {
      const role = String(b.role || '').trim();
      const phone = String(b.phone || '').trim();
      const narrowed = candidates.filter(s =>
        (!role || s.role === role) && (!phone || String(s.phone || '') === phone));
      if (narrowed.length) candidates = narrowed;
    }
    if (candidates.length > 1)
      return send(res, 409, { error: 'Có ' + candidates.length
        + ' dòng trùng ' + name + ' · ' + boPhan
        + ' nhưng chưa xác định đúng mã nguồn. Chưa xóa dòng nào để tránh xóa nhầm.' });
    const target = candidates[0] || null;
    if (!target) return send(res, 404, { error: 'Không thấy đúng dòng nhân sự này để xóa.' });
    if (target.id === actor.id)
      return send(res, 400, { error: 'Không tự xóa tài khoản đang đăng nhập.' });
    const reason = String(b.reason || 'Xóa nhân viên').trim().slice(0, 300);
    try {
      if (!systemPgActive())
        return send(res, 503, { error: 'Neon Nhân viên chưa sẵn sàng nên chưa xóa được nhân viên. Thử lại sau ít phút.' });
      await dbEnsureSystemSchema();
      /* Xóa liên quan trước, staff sau cùng: lỗi giữa chừng thì hồ sơ
         còn nguyên để thử lại, không mất người mà phiên còn sống. */
      const killed = await killStaffSessions(target.id, true);
      await dbQuery('DELETE FROM sessions WHERE staff_id=$1', [target.id]);
      const devDel = await dbQuery(
        'DELETE FROM account_devices WHERE staff_id=$1', [target.id]);
      if (state.devicesPg && typeof state.devicesPg === 'object')
        delete state.devicesPg[target.id];
      const temps = pinTempMap();
      if (temps[target.id]) { delete temps[target.id]; await savePinTempMap(temps); }
      await setPinMustChange(target.id, false);
      const ex = deviceExtras();
      let exChanged = false;
      for (const k of ['pending', 'blocked']) {
        if (Array.isArray(ex[k]) && ex[k].some(x => x && x.staffId === target.id)) {
          ex[k] = ex[k].filter(x => !(x && x.staffId === target.id)); exChanged = true;
        }
      }
      if (exChanged) await saveDeviceExtras(ex);
      const del = await dbQuery(
        `UPDATE staff SET status='Đã nghỉ', pin=''
         WHERE legacy_id=$1 RETURNING legacy_id`,
        [target.id]);
      if (!del.rows.length)
        return send(res, 404, { error: 'Không còn dòng nhân sự này trong Neon Nhân viên.' });
      pinFails.delete(target.id);
      await pgLoadStaff();
      audit(req, actor, 'Nhân viên Đã nghỉ',
        `${target.name} · ${target.boPhan} · ${reason} · chuyển Đã nghỉ, giữ hồ sơ/lịch sử công/lương/nhật ký, đã xóa tài khoản/phiên/thiết bị/PIN tạm`);
      const remainingDuplicates = state.staff.filter(s =>
        s.id !== target.id && s.name === target.name
        && s.boPhan === target.boPhan
        && !/đã xóa|deleted/i.test(String(s.status || ''))).length;
      return send(res, 200, { ok:true, resigned:true, hardDeleted:false, softDeleted:true, status:'Đã nghỉ',
        id:target.id, name:target.name, boPhan:target.boPhan,
        killedSessions:killed,
        deletedDevices:Number(devDel.rowCount) || 0,
        remainingDuplicates });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }

async function adminApiStaffPinResetRequestsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { migratePlainStaffPins, needAdmin, pinHealthReport, pinPlainMigrationSummary, pinResetRequests, pinStorageCounts, send } = deps;

    if (!needAdmin(req, res)) return;
    /* Admin mở Bảo mật: giải mã nốt PIN hai chiều còn sót (idempotent)
       rồi trả SỐ LƯỢNG theo dạng lưu + tóm tắt trước/sau, không giá trị. */
    try { await migratePlainStaffPins({ source: 'admin-mo-bao-mat' }); } catch (e) { console.error('[pin-plain] Migration khi Admin mở Bảo mật lỗi:', e.message); }
    const reqs = pinResetRequests().slice().sort((a, b) => Number(b.requestedAtMs || 0) - Number(a.requestedAtMs || 0));
    return send(res, 200, { ok: true, requests: reqs.slice(0, 100),
      pinStorage: pinStorageCounts(), pinPlainMigration: pinPlainMigrationSummary(),
      pinHealth: await pinHealthReport() });
  }

async function adminApiStaffPinResetRequestsApprovePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { issueTempPin, needAdmin, pinResetRequests, readBody, send, state } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const item = pinResetRequests().find(r => r.id === String(b.id || ''));
    if (!item || item.status !== 'pending') return send(res, 404, { error: 'Yêu cầu không còn chờ duyệt.' });
    const target = state.staff.find(s => s.id === item.staffId && s.active);
    if (!target) return send(res, 404, { error: 'Nhân viên không còn hoạt động.' });
    try {
      const issued = await issueTempPin(user, target, req, item.id);
      return send(res, 200, { ok: true, pin: issued.pin, name: target.name, expiresAt: issued.expiresAt });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }

async function adminApiStaffPinResetRequestsRejectPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { clientIp, needAdmin, nowText, pinResetRequests, readBody, recordAudit, savePinResetRequests, send } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const reason = String(b.reason || '').trim();
    if (!reason) return send(res, 400, { error: 'Hãy nhập lý do từ chối.' });
    const reqs = pinResetRequests();
    const item = reqs.find(r => r.id === String(b.id || ''));
    if (!item || item.status !== 'pending') return send(res, 404, { error: 'Yêu cầu không còn chờ duyệt.' });
    item.status = 'rejected'; item.decidedBy = user.name; item.decidedAt = nowText(); item.reason = reason.slice(0, 300);
    await savePinResetRequests(reqs);
    recordAudit(user.name, 'Từ chối yêu cầu cấp lại PIN', `Đã từ chối yêu cầu của ${item.name} (${item.boPhan}) — lý do: ${item.reason}`, clientIp(req));
    return send(res, 200, { ok: true });
  }

async function adminApiStaffPinRevealPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { clientIp, deptOfBoPhan, isPinEncrypted, needAdmin, persistStaffPin, pinTempRecord, plainPinValue, readBody, recordAudit, refreshHr, send, staffPinStatus, state, tempPlainPinValue } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    let target = state.staff.find(s => s.id === String(b.id || ''));
    if (!target && b.name) {
      /* v44: dòng giao diện thiếu legacy_id vẫn tra đúng người theo
         tên+bộ phận; chưa thấy thì nạp lại nhân sự (người vừa tạo
         trực tiếp Neon) rồi tra lần nữa. */
      const normName = v => String(v || '').toLowerCase().normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '');
      const findByName = () => {
        const byName = state.staff.filter(s => normName(s.name) === normName(b.name));
        const byDept = byName.filter(s => !b.dept || s.dept === String(b.dept)
          || deptOfBoPhan(s.boPhan).key === String(b.dept)
          || normName(s.boPhan) === normName(b.dept));
        return byDept.length === 1 ? byDept[0] : (byName.length === 1 ? byName[0] : null);
      };
      target = findByName();
      if (!target) { try { await refreshHr('fp'); } catch {} target = findByName(); }
    }
    if (!target) return send(res, 404, { error: 'Không tìm thấy tài khoản đăng nhập của nhân viên này. Lưu lại nhân sự để hệ thống tự cấp mã đăng nhập.' });
    /* June chốt 17/12/2026: modal PIN nhân viên bỏ ô PIN Admin; vẫn chỉ Admin tuyệt đối + audit, không log giá trị PIN. */
    const st = staffPinStatus(target);
    let pin = '', kind = st.pinKind;
    if (kind === 'temp') pin = tempPlainPinValue(pinTempRecord(target.id));
    else if (kind === 'main') {
      pin = plainPinValue(target.pin);
      if (pin && isPinEncrypted(target.pin)) { target.pin = pin; persistStaffPin(target).catch(() => {}); }
    }
    if (!pin) {
      recordAudit(user.name, 'Xem PIN nhân viên', `PIN của ${target.name} (${target.boPhan}) chưa xem lại được (${st.pinStatus})`, clientIp(req));
      return send(res, 409, { error: 'PIN cũ dạng băm một chiều không xem lại được. Nhân viên đăng nhập một lần hoặc Admin đặt PIN mới, từ đó lưu thẳng xem lại được.', pinStatus: st.pinStatus, pinViewable: false });
    }
    recordAudit(user.name, 'Xem PIN nhân viên', `Đã xem ${kind === 'temp' ? 'PIN tạm' : 'PIN'} của ${target.name} (${target.boPhan})`, clientIp(req));
    return send(res, 200, { ok: true, pin, kind, pinStatus: st.pinStatus, expiresAt: st.tempPinExpiresAt || 0, hideAfterSeconds: 10 });
  }

async function adminApiStaffTempPinPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { issueTempPin, needAdmin, readBody, send, state } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const target = state.staff.find(s => s.id === String(b.id || ''));
    if (!target) return send(res, 404, { error: 'Không tìm thấy nhân viên.' });
    try {
      const issued = await issueTempPin(user, target, req, '');
      return send(res, 200, { ok: true, pin: issued.pin, name: target.name, expiresAt: issued.expiresAt });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }

async function adminApiStaffResetPinPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { issueTempPin, needAdmin, readBody, send, state } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const target = state.staff.find(s => s.id === String(b.id || ''));
    if (!target) return send(res, 404, { error: 'Không tìm thấy nhân viên.' });
    if (target.id === user.id) return send(res, 400, { error: 'Admin tự đổi mật khẩu của mình ở Cài đặt cá nhân — không dùng nút đặt lại cho chính mình.' });
    try {
      const issued = await issueTempPin(user, target, req, '', 'Đặt lại PIN nhân viên (cấp PIN tạm)');
      return send(res, 200, { ok: true, pin: issued.pin, name: target.name, expiresAt: issued.expiresAt, tempPin: true });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }

async function adminApiStaffPinBulkResetGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { needAdmin, pinBulkResetDone, pinBulkResetTargets, send } = deps;

    if (!needAdmin(req, res)) return;
    const done = pinBulkResetDone();
    return send(res, 200, { ok: true, done: !!done, count: done ? done.count : 0, at: done ? done.at : '', targets: done ? 0 : pinBulkResetTargets(user).length });
  }

async function adminApiStaffPinBulkResetPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { PIN_BULK_RESET_CONFIRM, activatePinBulkReset, needAdmin, readBody, send } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    if (String(b.confirm || '') !== PIN_BULK_RESET_CONFIRM) return send(res, 400, { error: 'Chưa xác nhận reset PIN loạt.' });
    /* June chốt 17/12/2026: bỏ nhập lại PIN Admin khi reset PIN nhân viên; vẫn chỉ Admin tuyệt đối + tick xác nhận + audit, không log giá trị PIN. */
    try {
      const r = await activatePinBulkReset(user, req);
      res.setHeader('Cache-Control', 'no-store');
      return send(res, 200, { ok: true, count: r.table.length, killed: r.killed, table: r.table });
    } catch (e) { return send(res, e.status || 500, { error: e.message }); }
  }

async function adminApiDepartmentsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, departmentNames, needAdmin, readBody, send, setSettingJson } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const name = String(b.name || '').trim().replace(/\s+/g, ' ');
    if (!name) return send(res, 400, { error: 'Chưa nhập tên bộ phận.' });
    if (name.length > 60) return send(res, 400, { error: 'Tên bộ phận quá dài (tối đa 60 ký tự).' });
    const cur = departmentNames();
    if (cur.some(x => x.toLowerCase() === name.toLowerCase())) return send(res, 400, { error: `Bộ phận "${name}" đã tồn tại.` });
    await setSettingJson('departments', [...cur, name]);
    audit(req, user, 'Tạo bộ phận mới', name);
    return send(res, 200, { ok: true, departments: departmentNames() });
  }

async function adminApiPermissionsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEPT_FEATURES, EXTRA_PERMS, FEATURES, departmentNames, deptGrants, deptStandardPerms, effectivePerms, grants, needAdmin, permExceptions, send, state } = deps;

    if (!needAdmin(req, res)) return;
    /* v162: giao diện mới chỉ cần ngoại lệ quyền để suy mức
       Quản lí/Nhân viên; danh mục tính năng tĩnh đã ở bootstrap. */
    if (url.searchParams.get('compact') === '1')
      return send(res, 200, { exceptions: permExceptions() });
    return send(res, 200, { features: FEATURES, extraPerms: EXTRA_PERMS, deptFeatures: DEPT_FEATURES, grants: grants(), deptGrants: deptGrants(), deptStandard: deptStandardPerms(), exceptions: permExceptions(), departments: departmentNames(), effective: effectivePerms(), staff: state.staff.filter(s => s.active).map(s => ({ id: s.id, name: s.name, boPhan: s.boPhan, dept: s.dept })) });
  }

async function adminApiPermissionsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { FEATURES, MSG_SEND_KEY, REMOVED_FEATURE_KEYS, audit, departmentNames, deptGrants, deptOfBoPhan, deptStandardPerms, effectivePerms, grants, needAdmin, normalizeGrantRaw, permExceptions, readBody, send, setSettingJson, state } = deps;

    if (!needAdmin(req, res)) return;
    const b = await readBody(req);
    const staffId = String(b.staffId || '');
    const feature = String(b.feature || '');
    const stPerm = state.staff.find(s => s.id === staffId);
    /* .93: chuẩn quyền THEO BỘ PHẬN — tick một lần áp cả bộ phận;
       nhân viên mới tự nhận chuẩn; ngoại lệ cá nhân vẫn thắng chuẩn. */
    if (b.scope === 'dept') {
      const boPhan = String(b.boPhan || '').trim();
      if (!departmentNames().includes(boPhan)) return send(res, 400, { error: 'Bộ phận không hợp lệ.' });
      if (deptOfBoPhan(boPhan).key === 'admin') return send(res, 400, { error: 'Bộ phận Admin giữ toàn quyền, không chỉnh chuẩn được.' });
      const dg = deptGrants();
      if (!dg[boPhan]) dg[boPhan] = {};
      if (feature === MSG_SEND_KEY) {
        dg[boPhan][MSG_SEND_KEY] = !!b.view;
        await setSettingJson('perm_dept_grants', dg);
        audit(req, user, 'Phân quyền bộ phận', `${boPhan} · Gửi thông báo / tin nhắn · ${b.view ? 'Bật' : 'Tắt'}`);
        return send(res, 200, { ok: true, grants: grants(), deptGrants: dg, deptStandard: deptStandardPerms(), exceptions: permExceptions(), effective: effectivePerms() });
      }
      if (!FEATURES.some(f => f.key === feature)) {
        if (REMOVED_FEATURE_KEYS.includes(feature)) return send(res, 200, { ok: true, ignored: true, grants: grants(), deptGrants: dg, deptStandard: deptStandardPerms(), exceptions: permExceptions(), effective: effectivePerms() });
        return send(res, 400, { error: 'Chức năng không hợp lệ.' });
      }
      const dkind = b.kind === 'act' ? 'a' : 'v';
      const don = b.on !== undefined ? !!b.on : !!b.view;
      const dcur = normalizeGrantRaw(dg[boPhan][feature]);
      dcur[dkind] = don;
      dg[boPhan][feature] = dcur;
      await setSettingJson('perm_dept_grants', dg);
      audit(req, user, 'Phân quyền bộ phận', `${boPhan} · ${feature} · ${dkind === 'a' ? 'Thao tác' : 'Xem'} · ${don ? 'Bật' : 'Tắt'}`);
      return send(res, 200, { ok: true, grants: grants(), deptGrants: dg, deptStandard: deptStandardPerms(), exceptions: permExceptions(), effective: effectivePerms() });
    }
    /* .93: đưa một nhân viên về chuẩn bộ phận — xóa ngoại lệ cá nhân
       (toàn bộ, hoặc một tính năng khi gửi kèm feature). */
    if (b.scope === 'reset-staff') {
      if (!stPerm) return send(res, 400, { error: 'Không tìm thấy nhân viên.' });
      const g2 = grants();
      if (feature) { if (g2[staffId]) delete g2[staffId][feature]; }
      else delete g2[staffId];
      await setSettingJson('perm_grants', g2);
      audit(req, user, 'Phân quyền', `${stPerm.name} · đưa về chuẩn bộ phận ${stPerm.boPhan}${feature ? ' · ' + feature : ''}`);
      return send(res, 200, { ok: true, grants: g2, deptGrants: deptGrants(), deptStandard: deptStandardPerms(), exceptions: permExceptions(), effective: effectivePerms() });
    }
    const g = grants();
    if (!g[staffId]) g[staffId] = {};
    /* Quyền riêng 'msg-send' (v1.291126.26): giữ nguyên bật/tắt boolean. */
    if (feature === MSG_SEND_KEY) {
      g[staffId][MSG_SEND_KEY] = !!b.view;
      await setSettingJson('perm_grants', g);
      audit(req, user, 'Phân quyền', `${stPerm ? stPerm.name : staffId} · Gửi thông báo / tin nhắn · ${b.view ? 'Bật' : 'Tắt'}`);
      return send(res, 200, { ok: true, grants: g, deptGrants: deptGrants(), deptStandard: deptStandardPerms(), exceptions: permExceptions(), effective: effectivePerms() });
    }
    /* Quyền theo chức năng (v1.291126.27): 2 chiều độc lập — kind 'view' ghi
       vào v, kind 'act' ghi vào a của mục grant dạng object { v, a }; giá trị
       là ghi đè tường minh (true = cấp, false = thu hồi, kể cả mặc định bộ
       phận). Thiếu kind → hiểu là 'view' (tương thích lệnh gọi cũ), thiếu
       on → lấy theo trường view cũ. */
    /* .54: key đã loại bỏ (REMOVED_FEATURE_KEYS) mà client cũ còn gửi lên
       → bỏ qua an toàn: trả 200, KHÔNG ghi grant, KHÔNG cấp quyền lạ.
       Key lạ khác vẫn 400 như cũ. */
    if (!FEATURES.some(f => f.key === feature)) {
      if (REMOVED_FEATURE_KEYS.includes(feature)) return send(res, 200, { ok: true, ignored: true, grants: g, deptGrants: deptGrants(), deptStandard: deptStandardPerms(), exceptions: permExceptions(), effective: effectivePerms() });
      return send(res, 400, { error: 'Chức năng không hợp lệ.' });
    }
    const kind = b.kind === 'act' ? 'a' : 'v';
    const on = b.on !== undefined ? !!b.on : !!b.view;
    const cur = normalizeGrantRaw(g[staffId][feature]);
    cur[kind] = on;
    g[staffId][feature] = cur;
    await setSettingJson('perm_grants', g);
    audit(req, user, 'Phân quyền', `${stPerm ? stPerm.name : staffId} · ${feature} · ${kind === 'a' ? 'Thao tác' : 'Xem'} · ${on ? 'Bật' : 'Tắt'}`);
    return send(res, 200, { ok: true, grants: g, deptGrants: deptGrants(), deptStandard: deptStandardPerms(), exceptions: permExceptions(), effective: effectivePerms() });
  }

/* Handler root handleAuth chuyển vào module admin 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleAuth(deps, req, res, url) {
  const { PRESENCE_TTL_MS, SESSION_TTL_MS, backendPresenceUsers, cleanAuthError, clientIp, crypto, getSession, isAdminLike, loginAttemptCache, mapUser, mergePresenceUsers, onlinePresenceUsers, presenceKey, presenceSessions, presenceUser, pruneSessions, readBody, sendJson, sessionCookie, sessions, syncDevicePolicy, touchPresence, upstream } = deps;

  const p = url.pathname;

  if (p === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    const pin = String(body.pin || '').replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(pin)) return sendJson(req, res, 400, { error: 'Nhập mã PIN để đăng nhập.' });
    const deviceId = String(body.deviceId || '').slice(0, 120);
    /* Một lần bấm/Enter chỉ được đốt đúng một lượt thử ở app cũ.
       Request trùng cùng IP+thiết bị+PIN đang chạy hoặc vừa sai trong
       5 giây trả lại cùng kết quả, không gọi upstream lần nữa. PIN chỉ
       nằm trong khóa băm bộ nhớ ngắn hạn, không ghi log/lưu bền. */
    const attemptKey = crypto.createHash('sha256')
      .update(clientIp(req) + '|' + deviceId + '|' + pin).digest('hex');
    let up;
    try {
      /* v50: đồng bộ công tắc thiết bị TRƯỚC cache lượt thử — lượt
         vừa bị chặn thiết bị không được trả lại từ cache sau khi
         June đã tắt công tắc (sync đổi key thì xóa cache). */
      await syncDevicePolicy(req,false).catch(()=>null);
      const cachedAttempt = loginAttemptCache.get(attemptKey);
      if (cachedAttempt && (cachedAttempt.promise
          || Date.now() - cachedAttempt.at < 5000)) {
        up = cachedAttempt.promise ? await cachedAttempt.promise : cachedAttempt.result;
      } else {
        const promise = upstream(req, 'POST', '/api/login', { pin, deviceId });
        loginAttemptCache.set(attemptKey, { promise, at: Date.now() });
        try {
          up = await promise;
          /* PIN đúng nhưng bị chặn thiết bị/khóa thử sai/PIN tạm hết
             hạn-đã dùng: không đệm kết quả, Admin cấp PIN tạm mới
             hoặc hết khóa là thử lại vào ngay, không trả kết quả cũ. */
          if ((up.status === 200 && up.json.token)
              || (up.json && ['DEVICE_BLOCKED', 'DEVICE_ID_REQUIRED', 'PIN_LOCKED', 'IP_BLOCKED', 'TEMP_PIN_EXPIRED', 'TEMP_PIN_USED', 'TEMP_PIN_ORPHAN', 'ACCOUNT_INACTIVE', 'PIN_DUPLICATE', 'DEPT_NOT_OPEN'].includes(up.json.code)))
            loginAttemptCache.delete(attemptKey);
          else loginAttemptCache.set(attemptKey, { result: up, at: Date.now() });
        } catch (err) {
          loginAttemptCache.delete(attemptKey);
          throw err;
        }
      }
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    } finally {
      for (const [k, v] of loginAttemptCache)
        if (!v.promise && Date.now() - v.at > 30000) loginAttemptCache.delete(k);
    }
    if (up.status !== 200 || !up.json.token) {
      const j = up.json || {};
      return sendJson(req, res, up.status || 401, {
        error: cleanAuthError(j.error, 'Chưa đăng nhập được. Kiểm tra mạng rồi thử lại, hoặc liên hệ Admin.'),
        code: j.code || undefined,
        attemptsLeft: typeof j.attemptsLeft === 'number' ? j.attemptsLeft : undefined,
        lockMinutesLeft: j.lockMinutesLeft || undefined
      });
    }
    const user = mapUser(up.json.user);
    if (!user) {
      /* Đăng nhập đúng nhưng bộ phận chưa có giao diện riêng:
         hủy phiên vừa tạo ở app cũ, không để phiên treo. */
      upstream(req, 'POST', '/api/logout', {}, up.json.token).catch(() => {});
      return sendJson(req, res, 403, {
        error: 'Bộ phận của tài khoản này chưa được mở đăng nhập trên app. Liên hệ Admin sửa bộ phận hồ sơ.',
        code: 'DEPT_NOT_OPEN'
      });
    }
    pruneSessions();
    req.__vhUser = user; /* v40 đo hoạt động đăng nhập */
    touchPresence({ rec: { token: String(up.json.token) } }, user, { dept: user.dept, doing: 'Vừa đăng nhập' });
    const sid = 't1.' + Buffer.from(String(up.json.token), 'utf8').toString('base64url');
    return sendJson(req, res, 200, { ok: true, user },
      { 'Set-Cookie': sessionCookie(req, sid, Math.floor(SESSION_TTL_MS / 1000)) });
  }

  if (p === '/api/auth/pin-reset/options' && req.method === 'GET') {
    try {
      const up = await upstream(req, 'GET', '/api/pin-reset/options');
      return sendJson(req, res, up.status, up.json || {});
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  if (p === '/api/auth/pin-reset/request' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    try {
      const up = await upstream(req, 'POST', '/api/pin-reset/request', {
        name: String(body.name || '').trim(),
        boPhan: String(body.boPhan || '').trim()
      });
      const j = Object.assign({}, up.json || {});
      if (j.error) j.error = cleanAuthError(j.error, 'Chưa gửi được yêu cầu. Thử lại hoặc liên hệ Admin.');
      return sendJson(req, res, up.status, j);
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401, { error: 'Chưa đăng nhập.', code: 'NO_SESSION' });

  if (p === '/api/auth/me' && req.method === 'GET') {
    try {
      const up = await upstream(req, 'GET', '/api/me', null, sess.rec.token);
      if (up.status !== 200) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 401,
          { error: cleanAuthError(up.json && up.json.error, 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.'), code: (up.json && up.json.code) || 'SESSION_EXPIRED' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      const user = mapUser(up.json.user);
      if (!user) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 403, { error: 'Bộ phận của tài khoản này chưa được mở trên giao diện mới. Liên hệ Admin.' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      sess.rec.user = user;
      touchPresence(sess, user, { dept: user.dept });
      return sendJson(req, res, 200, { ok: true, user });
    } catch (err) {
      /* Mạng/máy chủ chậm không xóa phiên. */
      return sendJson(req, res, 502, { error: err.message, code: 'UPSTREAM_DOWN' });
    }
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    presenceSessions.delete(presenceKey(sess));
    sessions.delete(sess.sid);
    /* Chờ backend xóa phiên + đăng ký push của máy trước khi trả
       đăng xuất xong; lỗi mạng không giữ người dùng ở màn cũ. */
    try { await upstream(req, 'POST', '/api/logout', {}, sess.rec.token); } catch {}
    return sendJson(req, res, 200, { ok: true },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
  }


  if (p === '/api/auth/presence' && req.method === 'POST') {
    const body = await readBody(req).catch(() => ({}));
    const user = await presenceUser(req, sess).catch(() => null);
    if (!user) return sendJson(req, res, 401,
      { error: 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code: 'SESSION_EXPIRED' },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
    touchPresence(sess, user, body || {});
    return sendJson(req, res, 200, { ok: true, ttlSeconds: PRESENCE_TTL_MS / 1000 });
  }

  if (p === '/api/auth/presence' && req.method === 'GET') {
    const user = await presenceUser(req, sess).catch(() => null);
    if (!user) return sendJson(req, res, 401,
      { error: 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code: 'SESSION_EXPIRED' },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
    if (!isAdminLike(user) && user.dept !== 'hcns')
      return sendJson(req, res, 403, { error: 'Chỉ Admin/HCNS xem được nhân viên đang online.' });
    touchPresence(sess, user, { dept: user.dept, screen: 'nhan-vien-dang-lam', doing: 'Nhân sự online' });
    const users = mergePresenceUsers(onlinePresenceUsers(),
      await backendPresenceUsers(req));
    return sendJson(req, res, 200, {
      ok: true, users, count: users.length,
      ttlSeconds: PRESENCE_TTL_MS / 1000, serverTime: Date.now()
    });
  }

  if (p === '/api/auth/activity' && req.method === 'POST') {
    try {
      const up = await upstream(req, 'POST', '/api/session/activity', {}, sess.rec.token);
      if (up.status === 401) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 401,
          { error: cleanAuthError(up.json && up.json.error, 'Đã tự đăng xuất do không sử dụng — vui lòng đăng nhập lại.'), code: (up.json && up.json.code) || 'SESSION_EXPIRED' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      if (up.status === 200 && sess.rec.user) touchPresence(sess, sess.rec.user, { dept: sess.rec.user.dept });
      return sendJson(req, res, up.status, up.json || { ok: true });
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message, code: 'UPSTREAM_DOWN' });
    }
  }

  if (p === '/api/auth/change-pin' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    const currentPin = String(body.currentPin || '').replace(/\D/g, '');
    const newPin = String(body.newPin || '').replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(currentPin))
      return sendJson(req, res, 400, { error: 'Nhập PIN hiện tại.' });
    if (!/^\d{6}$/.test(newPin))
      return sendJson(req, res, 400, { error: 'PIN mới phải gồm đúng 6 chữ số.' });
    if (newPin === currentPin)
      return sendJson(req, res, 400, { error: 'PIN mới phải khác PIN hiện tại.' });
    try {
      const up = await upstream(req, 'POST', '/api/settings/pin',
        { currentPin, newPin }, sess.rec.token);
      if (up.status === 200 && sess.rec.user) sess.rec.user.mustChangePin = false;
      const j = Object.assign({}, up.json || {});
      if (j.error) j.error = cleanAuthError(j.error, 'Chưa đổi được PIN. Thử lại hoặc liên hệ Admin.');
      return sendJson(req, res, up.status, j);
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  if (p === '/api/auth/loc-verify' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    /* Giao diện gửi {status:'ok',lat,lng,acc,ts} — phải chuyển đủ
       tọa độ lên app cũ; trước đây chỉ gửi status nên cổng vị trí
       không bao giờ xác minh được, user đăng nhập đúng vẫn kẹt. */
    const payload = String(body.status || 'ok') === 'ok'
      ? {
          status: 'ok',
          lat: Number(body.lat), lng: Number(body.lng),
          acc: Number(body.acc), ts: Number(body.ts)
        }
      : { status: String(body.status) };
    try {
      const up = await upstream(req, 'POST', '/api/loc-gate/verify', payload, sess.rec.token);
      const j = Object.assign({}, up.json || {});
      if (j.error) j.error = cleanAuthError(j.error, 'Chưa xác minh được vị trí. Bật định vị rồi thử lại.');
      return sendJson(req, res, up.status, j);
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
}
/* Handler root handleAuth chuyển vào module admin 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleAuth(deps, req, res, url) {
  const { PRESENCE_TTL_MS, SESSION_TTL_MS, backendPresenceUsers, cleanAuthError, clientIp, crypto, getSession, isAdminLike, loginAttemptCache, mapUser, mergePresenceUsers, onlinePresenceUsers, presenceKey, presenceSessions, presenceUser, pruneSessions, readBody, sendJson, sessionCookie, sessions, syncDevicePolicy, touchPresence, upstream } = deps;

  const p = url.pathname;

  if (p === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    const pin = String(body.pin || '').replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(pin)) return sendJson(req, res, 400, { error: 'Nhập mã PIN để đăng nhập.' });
    const deviceId = String(body.deviceId || '').slice(0, 120);
    /* Một lần bấm/Enter chỉ được đốt đúng một lượt thử ở app cũ.
       Request trùng cùng IP+thiết bị+PIN đang chạy hoặc vừa sai trong
       5 giây trả lại cùng kết quả, không gọi upstream lần nữa. PIN chỉ
       nằm trong khóa băm bộ nhớ ngắn hạn, không ghi log/lưu bền. */
    const attemptKey = crypto.createHash('sha256')
      .update(clientIp(req) + '|' + deviceId + '|' + pin).digest('hex');
    let up;
    try {
      /* v50: đồng bộ công tắc thiết bị TRƯỚC cache lượt thử — lượt
         vừa bị chặn thiết bị không được trả lại từ cache sau khi
         June đã tắt công tắc (sync đổi key thì xóa cache). */
      await syncDevicePolicy(req,false).catch(()=>null);
      const cachedAttempt = loginAttemptCache.get(attemptKey);
      if (cachedAttempt && (cachedAttempt.promise
          || Date.now() - cachedAttempt.at < 5000)) {
        up = cachedAttempt.promise ? await cachedAttempt.promise : cachedAttempt.result;
      } else {
        const promise = upstream(req, 'POST', '/api/login', { pin, deviceId });
        loginAttemptCache.set(attemptKey, { promise, at: Date.now() });
        try {
          up = await promise;
          /* PIN đúng nhưng bị chặn thiết bị/khóa thử sai/PIN tạm hết
             hạn-đã dùng: không đệm kết quả, Admin cấp PIN tạm mới
             hoặc hết khóa là thử lại vào ngay, không trả kết quả cũ. */
          if ((up.status === 200 && up.json.token)
              || (up.json && ['DEVICE_BLOCKED', 'DEVICE_ID_REQUIRED', 'PIN_LOCKED', 'IP_BLOCKED', 'TEMP_PIN_EXPIRED', 'TEMP_PIN_USED', 'TEMP_PIN_ORPHAN', 'ACCOUNT_INACTIVE', 'PIN_DUPLICATE', 'DEPT_NOT_OPEN'].includes(up.json.code)))
            loginAttemptCache.delete(attemptKey);
          else loginAttemptCache.set(attemptKey, { result: up, at: Date.now() });
        } catch (err) {
          loginAttemptCache.delete(attemptKey);
          throw err;
        }
      }
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    } finally {
      for (const [k, v] of loginAttemptCache)
        if (!v.promise && Date.now() - v.at > 30000) loginAttemptCache.delete(k);
    }
    if (up.status !== 200 || !up.json.token) {
      const j = up.json || {};
      return sendJson(req, res, up.status || 401, {
        error: cleanAuthError(j.error, 'Chưa đăng nhập được. Kiểm tra mạng rồi thử lại, hoặc liên hệ Admin.'),
        code: j.code || undefined,
        attemptsLeft: typeof j.attemptsLeft === 'number' ? j.attemptsLeft : undefined,
        lockMinutesLeft: j.lockMinutesLeft || undefined
      });
    }
    const user = mapUser(up.json.user);
    if (!user) {
      /* Đăng nhập đúng nhưng bộ phận chưa có giao diện riêng:
         hủy phiên vừa tạo ở app cũ, không để phiên treo. */
      upstream(req, 'POST', '/api/logout', {}, up.json.token).catch(() => {});
      return sendJson(req, res, 403, {
        error: 'Bộ phận của tài khoản này chưa được mở đăng nhập trên app. Liên hệ Admin sửa bộ phận hồ sơ.',
        code: 'DEPT_NOT_OPEN'
      });
    }
    pruneSessions();
    req.__vhUser = user; /* v40 đo hoạt động đăng nhập */
    touchPresence({ rec: { token: String(up.json.token) } }, user, { dept: user.dept, doing: 'Vừa đăng nhập' });
    const sid = 't1.' + Buffer.from(String(up.json.token), 'utf8').toString('base64url');
    return sendJson(req, res, 200, { ok: true, user },
      { 'Set-Cookie': sessionCookie(req, sid, Math.floor(SESSION_TTL_MS / 1000)) });
  }

  if (p === '/api/auth/pin-reset/options' && req.method === 'GET') {
    try {
      const up = await upstream(req, 'GET', '/api/pin-reset/options');
      return sendJson(req, res, up.status, up.json || {});
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  if (p === '/api/auth/pin-reset/request' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    try {
      const up = await upstream(req, 'POST', '/api/pin-reset/request', {
        name: String(body.name || '').trim(),
        boPhan: String(body.boPhan || '').trim()
      });
      const j = Object.assign({}, up.json || {});
      if (j.error) j.error = cleanAuthError(j.error, 'Chưa gửi được yêu cầu. Thử lại hoặc liên hệ Admin.');
      return sendJson(req, res, up.status, j);
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401, { error: 'Chưa đăng nhập.', code: 'NO_SESSION' });

  if (p === '/api/auth/me' && req.method === 'GET') {
    try {
      const up = await upstream(req, 'GET', '/api/me', null, sess.rec.token);
      if (up.status !== 200) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 401,
          { error: cleanAuthError(up.json && up.json.error, 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.'), code: (up.json && up.json.code) || 'SESSION_EXPIRED' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      const user = mapUser(up.json.user);
      if (!user) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 403, { error: 'Bộ phận của tài khoản này chưa được mở trên giao diện mới. Liên hệ Admin.' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      sess.rec.user = user;
      touchPresence(sess, user, { dept: user.dept });
      return sendJson(req, res, 200, { ok: true, user });
    } catch (err) {
      /* Mạng/máy chủ chậm không xóa phiên. */
      return sendJson(req, res, 502, { error: err.message, code: 'UPSTREAM_DOWN' });
    }
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    presenceSessions.delete(presenceKey(sess));
    sessions.delete(sess.sid);
    /* Chờ backend xóa phiên + đăng ký push của máy trước khi trả
       đăng xuất xong; lỗi mạng không giữ người dùng ở màn cũ. */
    try { await upstream(req, 'POST', '/api/logout', {}, sess.rec.token); } catch {}
    return sendJson(req, res, 200, { ok: true },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
  }


  if (p === '/api/auth/presence' && req.method === 'POST') {
    const body = await readBody(req).catch(() => ({}));
    const user = await presenceUser(req, sess).catch(() => null);
    if (!user) return sendJson(req, res, 401,
      { error: 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code: 'SESSION_EXPIRED' },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
    touchPresence(sess, user, body || {});
    return sendJson(req, res, 200, { ok: true, ttlSeconds: PRESENCE_TTL_MS / 1000 });
  }

  if (p === '/api/auth/presence' && req.method === 'GET') {
    const user = await presenceUser(req, sess).catch(() => null);
    if (!user) return sendJson(req, res, 401,
      { error: 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code: 'SESSION_EXPIRED' },
      { 'Set-Cookie': sessionCookie(req, '', 0) });
    if (!isAdminLike(user) && user.dept !== 'hcns')
      return sendJson(req, res, 403, { error: 'Chỉ Admin/HCNS xem được nhân viên đang online.' });
    touchPresence(sess, user, { dept: user.dept, screen: 'nhan-vien-dang-lam', doing: 'Nhân sự online' });
    const users = mergePresenceUsers(onlinePresenceUsers(),
      await backendPresenceUsers(req));
    return sendJson(req, res, 200, {
      ok: true, users, count: users.length,
      ttlSeconds: PRESENCE_TTL_MS / 1000, serverTime: Date.now()
    });
  }

  if (p === '/api/auth/activity' && req.method === 'POST') {
    try {
      const up = await upstream(req, 'POST', '/api/session/activity', {}, sess.rec.token);
      if (up.status === 401) {
        sessions.delete(sess.sid);
        return sendJson(req, res, 401,
          { error: cleanAuthError(up.json && up.json.error, 'Đã tự đăng xuất do không sử dụng — vui lòng đăng nhập lại.'), code: (up.json && up.json.code) || 'SESSION_EXPIRED' },
          { 'Set-Cookie': sessionCookie(req, '', 0) });
      }
      if (up.status === 200 && sess.rec.user) touchPresence(sess, sess.rec.user, { dept: sess.rec.user.dept });
      return sendJson(req, res, up.status, up.json || { ok: true });
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message, code: 'UPSTREAM_DOWN' });
    }
  }

  if (p === '/api/auth/change-pin' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    const currentPin = String(body.currentPin || '').replace(/\D/g, '');
    const newPin = String(body.newPin || '').replace(/\D/g, '');
    if (!/^\d{4,6}$/.test(currentPin))
      return sendJson(req, res, 400, { error: 'Nhập PIN hiện tại.' });
    if (!/^\d{6}$/.test(newPin))
      return sendJson(req, res, 400, { error: 'PIN mới phải gồm đúng 6 chữ số.' });
    if (newPin === currentPin)
      return sendJson(req, res, 400, { error: 'PIN mới phải khác PIN hiện tại.' });
    try {
      const up = await upstream(req, 'POST', '/api/settings/pin',
        { currentPin, newPin }, sess.rec.token);
      if (up.status === 200 && sess.rec.user) sess.rec.user.mustChangePin = false;
      const j = Object.assign({}, up.json || {});
      if (j.error) j.error = cleanAuthError(j.error, 'Chưa đổi được PIN. Thử lại hoặc liên hệ Admin.');
      return sendJson(req, res, up.status, j);
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  if (p === '/api/auth/loc-verify' && req.method === 'POST') {
    const body = await readBody(req).catch(err => ({ __err: err.message }));
    if (body.__err) return sendJson(req, res, 400, { error: body.__err });
    /* Giao diện gửi {status:'ok',lat,lng,acc,ts} — phải chuyển đủ
       tọa độ lên app cũ; trước đây chỉ gửi status nên cổng vị trí
       không bao giờ xác minh được, user đăng nhập đúng vẫn kẹt. */
    const payload = String(body.status || 'ok') === 'ok'
      ? {
          status: 'ok',
          lat: Number(body.lat), lng: Number(body.lng),
          acc: Number(body.acc), ts: Number(body.ts)
        }
      : { status: String(body.status) };
    try {
      const up = await upstream(req, 'POST', '/api/loc-gate/verify', payload, sess.rec.token);
      const j = Object.assign({}, up.json || {});
      if (j.error) j.error = cleanAuthError(j.error, 'Chưa xác minh được vị trí. Bật định vị rồi thử lại.');
      return sendJson(req, res, up.status, j);
    } catch (err) {
      return sendJson(req, res, 502, { error: err.message });
    }
  }

  return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
}
/* Handler root handleSystemSettings chuyển vào module admin 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleSystemSettings(deps, req,res,url) {
  const { CONN_DURABLE, SYSTEM_SETTINGS_DEFAULTS, cleanSettingValue, clientIp, connAudit, connDurableError, connDurableReady, connLoad, connSaveAndWait, devicePolicyFromStore, isDirectorUser, isTrueAdmin, publicConn, publicShopeeSchedule, readBody, sendJson, syncDevicePolicy, syncSettingsPolicy, systemSettings, validateSettingExtras, wfAuth, wfLog, wfState } = deps;

  const user=await wfAuth(req,res); if(!user)return;
  /* v50: June dept quantri + vai trò Admin cờ admin=false là Admin
     hệ thống (isAdminLike) — trước đây bị 403 ở chính màn Cài đặt
     nên tắt công tắc thiết bị không bao giờ thành explicit. */
  const isAdminUser=isTrueAdmin(user);
  const isDirector=isDirectorUser(user);
  if(!isAdminUser&&!isDirector)
    return sendJson(req,res,403,{error:"Chỉ Admin/Giám đốc xem Cài đặt hệ thống."});
  let data; try{data=connLoad();}catch{return sendJson(req,res,500,{error:"Kho cấu hình chưa mở được."});}
  const settings=systemSettings(data);
  const w=wfState(data);
  const connectionsOverview=()=>data.connections.map(c=>{const p=publicConn(c);
      return {id:p.id,name:p.name,type:p.type,typeLabel:p.typeLabel,
        dept:p.dept,status:p.status,enabled:p.enabled,
        selectedScopeCount:p.selectedScopeCount,
        selectedScopes:(p.scopes||[]).filter(x=>x.selected)
          .map(x=>({id:x.id,name:x.name})),
        lastTest:p.lastTest,lastSync:p.lastSync};});
  const storageInfo=()=>({durable:CONN_DURABLE&&connDurableReady&&!connDurableError,
      mode:CONN_DURABLE?"neon":"file-tam"});
  /* v2.201226.14: Giám đốc chỉ nhận Vận hành (business) + tổng
     quan Kết nối + Shopee + storage. Cắt security, permissions,
     audit chi tiết và devicePolicy khỏi payload Giám đốc. */
  const directorPayload=()=>({ok:true,canEdit:false,isDirector:true,
    settings:{business:structuredClone(settings.business)},
    connections:connectionsOverview(),
    shopeeSchedule:publicShopeeSchedule(data),
    storage:storageInfo()});
  const payload=()=>({ok:true,canEdit:isAdminUser,isDirector,
    /* IP thật của máy Admin đang mở Cài đặt (sau proxy Render),
       để thêm IP nội bộ đúng máy văn phòng, không dùng IP mẫu. */
    myIp:clientIp(req),
    /* Công tắc thiết bị đã giải quyết mọi nguồn (explicit thắng,
       snapshot tắt tự chữa) — UI hiện đúng giá trị backend áp,
       không hiện mặc định true của defaults. */
    devicePolicy:devicePolicyFromStore(),
    settings:structuredClone(settings),
    connections:connectionsOverview(),
    shopeeSchedule:publicShopeeSchedule(data),
    audit:[...(data.audit||[]).map(a=>({at:a.at,actor:a.actor,
        action:a.action,detail:[a.name,a.detail].filter(Boolean).join(" · "),
        source:"Kết nối"})),
      ...(w.actions||[]).map(a=>({at:a.at,actor:a.actor,
        action:a.label||a.kind,detail:a.detail||"",source:"Thao tác"}))]
      .sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,200),
    storage:storageInfo()});
  if(req.method==="GET"){
    if(isDirector)return sendJson(req,res,200,directorPayload());
    /* Admin mở Cài đặt là tự chữa đồng bộ xuống backend ngay:
       công tắc thiết bị + toàn bộ security/business, June không
       phải gạt lại công tắc đang tắt mới hết chặn. Đồng bộ lỗi
       thì gắn syncError rõ ràng vào đáp, không giấu. */
    await syncDevicePolicy(req,false).catch(()=>null);
    let syncError="";
    try{await syncSettingsPolicy(req,settings);}
    catch(e){syncError=String(e&&e.message||e).slice(0,240);
      console.error('[settings-policy sync]',syncError);}
    return sendJson(req,res,200,{...payload(),
      ...(syncError?{syncError}:{})});
  }
  if(req.method!=="POST")return sendJson(req,res,405,{error:"Method not allowed"});
  if(!isAdminUser)return sendJson(req,res,403,{error:"Chỉ Admin sửa Cài đặt hệ thống. Giám đốc chỉ xem."});
  if(req.headers["x-vitot-request"]!=="1")
    return sendJson(req,res,403,{error:"Yêu cầu chưa đúng nguồn app."});
  let body; try{body=await readBody(req);}catch(e){return sendJson(req,res,400,{error:e.message});}
  const section=String(body.section||"");
  if(!SYSTEM_SETTINGS_DEFAULTS[section])
    return sendJson(req,res,400,{error:"Khối cấu hình chưa hỗ trợ: "+section});
  const rawValues=body.values&&typeof body.values==="object"
    &&!Array.isArray(body.values)?body.values:{};
  /* permLevels là tên phía giao diện; kho hệ thống giữ ở
     permissions.levels. Nhận cả hai tên, cùng một nguồn. */
  const values={...rawValues};
  if(section==="permissions"&&"permLevels" in values){
    if("levels" in values
        &&JSON.stringify(values.levels)!==JSON.stringify(values.permLevels))
      return sendJson(req,res,400,
        {error:"Phân quyền gửi hai bản khác nhau (levels/permLevels)."});
    values.levels=values.permLevels; delete values.permLevels;
  }
  const changed=[];
  try{
    /* Làm sạch + kiểm tra TOÀN BỘ vào pending trước, hợp lệ hết
       mới áp: một khóa sai không để lại nửa lượt lưu trong bộ nhớ
       rồi bị ghi bền ở thao tác kế tiếp. */
    const pending={};
    for(const key of Object.keys(values)){
      if(!(key in SYSTEM_SETTINGS_DEFAULTS[section]))
        throw new Error("Cài đặt chưa hỗ trợ: "+key);
      if(section==="permissions"&&key==="levels"
          &&values[key]&&typeof values[key]==="object"
          &&Object.keys(values[key]).length>300)
        throw new Error("Phân quyền từng người tối đa 300 người.");
      pending[key]=cleanSettingValue(section,key,values[key]);
    }
    validateSettingExtras(section,pending,settings);
    for(const key of Object.keys(pending)){
      if(JSON.stringify(pending[key])
          !==JSON.stringify(settings[section][key])){
        settings[section][key]=pending[key]; changed.push(key);
      }
    }
  }catch(e){return sendJson(req,res,400,{error:e.message});}
  if(changed.length){
    wfLog(w,user,"settings-save","Lưu cài đặt "+section,changed.join(", "));
    connAudit(user,"Lưu cài đặt hệ thống",null,section+": "+changed.join(", "));
  }
  if(section==="security")settings.security.devicePolicyUpdatedAt=Date.now();
  /* v84: chỉ trả thành công sau khi kho bền Neon ghi xong; lỗi ghi
     phải hiện rõ thay vì giao diện báo đã lưu rồi tải lại mất. */
  let storage;
  try{storage=await connSaveAndWait();}
  catch(e){return sendJson(req,res,503,{ok:false,error:"Chưa ghi bền được cài đặt vào Neon: "+e.message});}
  /* Đã lưu thật: phát delta kể cả khi đồng bộ backend lỗi 502 ở dưới. */
  req.__rt={kind:'settings',dept:user.dept,section,
    changed:changed.length,force:changed.length>0};
  if(section==="security")await syncDevicePolicy(req,true,{
    deviceRegister:settings.security.deviceRegister,
    shipDeviceExempt:settings.security.shipDeviceExempt}).catch(()=>null);
  /* v2.201226.14: lưu Bảo mật/Vận hành xong phải đồng bộ backend
     qua /api/internal/settings-policy. Đồng bộ lỗi thì 502 kèm
     settings ĐÃ LƯU + syncError — giao diện không được báo thành
     công trong khi backend vẫn áp chính sách cũ. */
  if(section==="security"||section==="business"){
    try{await syncSettingsPolicy(req,settings);}
    catch(e){
      const syncError=String(e&&e.message||e).slice(0,240);
      console.error('[settings-policy sync]',syncError);
      return sendJson(req,res,502,{...payload(),ok:false,changed,
        storage,syncError,
        error:"Đã lưu cài đặt nhưng chưa đồng bộ được xuống hệ thống: "
          +syncError});
    }
  }
  return sendJson(req,res,200,{...payload(),changed,storage});
}
/* Handler root handleData chuyển vào module admin 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleData(deps, req, res, url) {
  const { DATA_CACHE_MS, HR_DATA_KEYS, HR_READ_DEPTS, bangkokParts, collectDatasets, connLoad, dataForceAt, getSession, hrDatasetSummary, hrNormKey, isAdminLike, isTrueAdmin, mergeHrWorkflow, mergeLegacyStaff, opsToday, resolveSessionUser, sendJson, wfState, wfSummary } = deps;

  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401, { error:'Chưa đăng nhập.', code:'NO_SESSION' });
  let user = sess.rec.user;
  if (!user) {
    try { user = await resolveSessionUser(req, sess); } catch { user = null; }
    if (!user) return sendJson(req, res, 401, { error:'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code:'SESSION_EXPIRED' });
  }
  let data;
  try { data = connLoad(); } catch { return sendJson(req, res, 500, { error:'Kho cổng kết nối chưa mở được.' }); }
  let wanted = String(url.searchParams.get('keys') || '').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
  /* Phân quyền khóa dữ liệu theo bộ phận (v1.191226.16, khóa hr.*
     v20): mọi khóa hr.* chỉ hcns/admin/giamdoc — bộ phận khác kể cả
     quantri đều bị cắt, kể cả khi không truyền keys (mặc định mọi
     khóa). force kéo tươi chỉ Admin/Giám đốc/Quản trị để không đốt
     transfer Neon/POS; đệm 15 phút giữ nguyên. */
  /* v21: khóa chung mọi bộ phận (chấm công/lịch/thông báo/nhắc
     việc/lỗi của chính bộ phận) + nguồn phụ đã kết nối. Trước đây
     ACL cắt mọi hr.* của Sale/Kho/Ship/... trong khi SCREEN_KEYS
     client xin đúng các khóa đó -> dataset vắng, màn trắng oan.
     Khóa nhạy cảm hr.people/leave/contracts/payroll vẫn chỉ
     HCNS/Admin/Giám đốc (lọc ở hrFullAllowed dưới). */
  const HR_COMMON_KEYS = ['hr.attendance','hr.schedule','hr.notifications','hr.reminders','hr.errors'];
  const DATA_ACL = {
    sale:['db.sale','inbox.pages','sheets.tabs','hr.people',...HR_COMMON_KEYS],
    kho:['db.kho','sheets.tabs','drive.files','hr.people',...HR_COMMON_KEYS],
    vandon:['db.ship','hr.people',...HR_COMMON_KEYS],
    ship:['db.ship','hr.people',...HR_COMMON_KEYS],
    thungan:['pos.today','db.ship','sheets.tabs','hr.people',...HR_COMMON_KEYS],
    ketoan:['pos.today','db.tables','db.kho','db.ship','sheets.tabs','drive.files','hr.payroll','hr.people',...HR_COMMON_KEYS],
    'ketoan-th':['pos.today','pos.shopee','db.tables','db.kho','db.ship','sheets.tabs','drive.files','hr.payroll','hr.people',...HR_COMMON_KEYS],
    hcns:[...HR_DATA_KEYS,'db.nhanvien','sheets.tabs','drive.files'],
    mkt:['pos.today','inbox.pages','sheets.tabs','hr.people',...HR_COMMON_KEYS],
    shopee:['pos.shopee','pos.today','shopee.shop','sheets.tabs','hr.people',...HR_COMMON_KEYS],
    quantri:['pos.today','pos.shopee','db.tables','db.sale','db.kho','db.ship','db.nhanvien',
      'hr.people',...HR_COMMON_KEYS,'sheets.tabs','drive.files','inbox.pages','shopee.shop','generic.scopes','ops.today'],
    admin:null, giamdoc:null
  };
  const ALL_DATA_KEYS = ['pos.today','pos.byStatus','pos.byHour','pos.byShop',
    'pos.shopee','db.tables','db.sale','db.kho','db.ship','db.nhanvien',
    ...HR_DATA_KEYS,'sheets.tabs','drive.files','inbox.pages','shopee.shop',
    'generic.scopes'];
  /* v41 gốc lỗi Nhân sự 0: June dept=quantri + cờ admin. ACL theo
     dept cắt/giới hạn và mergeLegacyStaff chỉ chạy hrAllowed
     (hcns/admin/giamdoc) nên nhân sự cũ không bao giờ gộp cho
     Quản trị/Admin-flag. Cờ admin/director thắng ACL bộ phận. */
  const acl = isAdminLike(user) ? null : DATA_ACL[user.dept];
  const hrAllowed = HR_READ_DEPTS.includes(user.dept) || isAdminLike(user);
  const HR_SENSITIVE = ['hr.people','hr.leave','hr.contracts','hr.payroll'];
  /* v44: không truyền keys không còn nghĩa tải toàn bộ 4 Neon;
     Admin tổng hợp qua đệm/summary, vào màn bộ phận nào mới
     xin đúng khóa bộ phận đó. db.tables (đếm mọi bảng) bỏ. */
  if (!wanted.length) wanted = acl ? acl.slice()
    : ['hr.people','hr.attendance','hr.schedule','ops.today'];
  wanted = wanted.filter(k => k !== 'db.tables');
  if (acl) wanted = wanted.filter(k => acl.includes(k));
  if (!hrAllowed) wanted = wanted.filter(k => !HR_SENSITIVE.includes(k)
    || k === 'hr.people'
    || (['ketoan','ketoan-th'].includes(user.dept)
      && k === 'hr.payroll'));
  /* v73 pull-to-refresh: mọi bộ phận làm mới được, chống spam
     10 giây/người/cụm khóa; trong hạn dùng đệm dùng chung. */
  let force = url.searchParams.get('force') === '1';
  if (force) {
    const fk = String(user.id||user.name||'')+'|'+wanted.slice().sort().join(',');
    const last = dataForceAt.get(fk) || 0;
    if (Date.now()-last < 10000) force = false;
    else dataForceAt.set(fk, Date.now());
  }
  const wantOps = wanted.includes('ops.today')
    && ['admin','giamdoc','quantri'].includes(user.dept);
  const { datasets, sources, metrics } = await collectDatasets(data,
    wanted.filter(k => k !== 'ops.today'), force, user.dept);
  /* Gộp workflow/settings vào hr.* sau đệm Neon: sửa HCNS hiện ngay,
     không thêm lượt gọi Neon; chưa nối Neon vẫn có dataset workflow. */
  if (wanted.includes('hr.people'))
    await mergeLegacyStaff(req, sess, datasets);
  /* v2.201226.37: nhân viên thường cần roster tối thiểu để lịch
     tuần không trống; cắt mọi trường cá nhân/lương/PIN/key. */
  if (wanted.some(k => k.startsWith('hr.'))) mergeHrWorkflow(data, datasets, wanted);
  if (wanted.includes('hr.people') && !hrAllowed
      && datasets['hr.people']) {
    const ds = datasets['hr.people'];
    /* v89 June 27/12/2026: bộ phận thường nhận roster tối thiểu
       đúng bộ phận mình để lịch tuần hiện đủ nhân viên đã đăng kí;
       Admin/HCNS/Giám đốc (hrAllowed) giữ toàn công ty. */
    const deptAlias89 = v => {
      const k = hrNormKey(v);
      return ({sale:'sale',kho:'kho',ship:'ship',vandon:'vandon',
        thungan:'thungan',hcns:'hcns',admin:'admin',giamdoc:'giamdoc',
        quantri:'quantri',quantriopt:'quantri',ketoan:'ketoan',
        ketoanths:'ketoan-th',ketoantonghop:'ketoan-th',
        ketoanthis:'ketoan-th',ketoannb:'ketoan-nb',
        ketoannoibo:'ketoan-nb',mkt:'mkt',mktads:'mkt',
        shopee:'shopee'})[k] || k;
    };
    const ownDept89 = deptAlias89(user.dept);
    ds.rows = (ds.rows || [])
      .filter(r => deptAlias89(r.dept || r.boPhan) === ownDept89
        || hrNormKey(r.name) === hrNormKey(user.name))
      .map(r => ({
      id:r.id || '', sourceId:r.sourceId || '', legacyId:r.legacyId || '',
      name:r.name || '', dept:r.dept || r.boPhan || '',
      role:r.role || '', status:r.status || '',
      form:r.form || r.workForm || '', workForm:r.workForm || r.form || '',
      workTime:r.workTime || ''}));
    delete ds.legacyStaffError;
    hrDatasetSummary('hr.people', ds);
  }
  /* Bộ phận thường chỉ thấy dòng chung của chính bộ phận mình.
     June 27/12/2026: lịch chung cũng chỉ đúng bộ phận mình;
     Admin/HCNS/Giám đốc (hrAllowed) mới thấy toàn công ty. */
  /* June 27/12/2026: hr.attendance toàn công ty chỉ Admin.
     HCNS/Giám đốc vẫn xem lịch toàn công ty theo chốt trước,
     nhưng chấm công chỉ đúng bộ phận/cá nhân như non-admin. */
  if (!isTrueAdmin(user) && datasets['hr.attendance']
      && Array.isArray(datasets['hr.attendance'].rows)) {
    const attMine = new Set([user.dept, user.deptLabel, user.boPhan, user.name, user.id]
      .map(x => hrNormKey(x)).filter(Boolean));
    const ds = datasets['hr.attendance'];
    ds.rows = ds.rows.filter(r => {
      const tags = [r.dept, r.group, r.name, r.staffId]
        .map(x => hrNormKey(x)).filter(Boolean);
      return tags.some(t => attMine.has(t));
    });
    hrDatasetSummary('hr.attendance', ds);
  }
  if (!hrAllowed) {
    const mine = new Set([user.dept, user.deptLabel, user.boPhan, user.name, user.id]
      .map(x => hrNormKey(x)).filter(Boolean));
    const deptAlias = v => {
      const k = hrNormKey(v);
      return ({sale:'sale',kho:'kho',ship:'ship',vandon:'vandon',
        thungan:'thungan',hcns:'hcns',admin:'admin',giamdoc:'giamdoc',
        quantri:'quantri',ketoan:'ketoan',ketoantonghop:'ketoan-th',
        ketoannoibo:'ketoan-nb',mkt:'mkt',mktads:'mkt',
        shopee:'shopee'})[k] || k;
    };
    const ownDept = deptAlias(user.dept);
    const peopleRows = (datasets['hr.people'] && datasets['hr.people'].rows) || [];
    const deptByName = new Map(peopleRows.map(r => [hrNormKey(r.name),
      deptAlias(r.dept || r.boPhan)]));
    const inOwnDept = r => {
      const tags = [r.dept, r.boPhan, r.group].map(deptAlias).filter(Boolean);
      if (tags.length) return tags.some(t => t === ownDept);
      const byName = deptByName.get(hrNormKey(r.name));
      return byName === ownDept
        || hrNormKey(r.name) === hrNormKey(user.name);
    };
    const sched = datasets['hr.schedule'];
    if (sched && Array.isArray(sched.rows)) {
      sched.rows = sched.rows.filter(inOwnDept);
      if (Array.isArray(sched.defaultModes))
        sched.defaultModes = sched.defaultModes.filter(inOwnDept);
      hrDatasetSummary('hr.schedule', sched);
    }
    for (const k of HR_COMMON_KEYS) {
      if (k === 'hr.schedule') continue;
      const ds = datasets[k]; if (!ds || !Array.isArray(ds.rows)) continue;
      ds.rows = ds.rows.filter(r => {
        const tags = [r.dept, r.group, r.recipient, r.assignee, r.name, r.staffId]
          .map(x => hrNormKey(x)).filter(Boolean);
        return !tags.length || tags.some(t => mine.has(t));
      });
      hrDatasetSummary(k, ds);
    }
  }
  if (wantOps) datasets['ops.today'] = opsToday(data, datasets, sources);
  const sourceCounts = Object.fromEntries(['db.sale','db.kho','db.ship','db.nhanvien','hr.people']
    .map(k => [k, datasets[k]
      ? Math.max(Array.isArray(datasets[k].rows) ? datasets[k].rows.length : 0,
          Number(datasets[k].totalRows) || 0) : 0]));
  /* v44 delta dataset: client gửi have=key:sig của bản đang
     đệm; sig khớp thì không gửi lại dataset (unchanged), chỉ
     bản ghi/dataset đổi mới qua mạng. Sig tính trên rows thật. */
  const crypto44 = require('crypto');
  const sigOf44 = ds => crypto44.createHash('sha1')
    .update(JSON.stringify([ds.rows || null, ds.rowsByTable || null,
      ds.totalRows || 0])).digest('hex').slice(0, 16);
  const have44 = {};
  String(url.searchParams.get('have') || '').split(',').forEach(part => {
    const i = part.lastIndexOf(':');
    if (i > 0) have44[part.slice(0, i)] = part.slice(i + 1);
  });
  const unchanged44 = [];
  for (const k of Object.keys(datasets)) {
    if (!datasets[k] || datasets[k].missing) continue;
    datasets[k].sig = sigOf44(datasets[k]);
    if (have44[k] && have44[k] === datasets[k].sig) {
      unchanged44.push(k); delete datasets[k];
    }
  }
  /* v99 compact: db.* rows trùng hệt rowsByTable; client tự dựng
     rows từ rowsByTable, payload HTTP giảm khoảng một nửa phần db. */
  if (url.searchParams.get('compact') === '1')
    for (const k of Object.keys(datasets))
      if (k.startsWith('db.') && datasets[k].rowsByTable) datasets[k].rows = [];
  const parts = bangkokParts();
  return sendJson(req, res, 200, {
    ok:true, connected:sources.some(s=>s.ok), datasets, sources,
    unchanged:unchanged44,
    workflow: wfSummary(wfState(data)),
    sourceCounts,
    updatedAt:new Date().toISOString(),
    updatedLabel:String(parts.hour).padStart(2,'0')+':'+String(parts.minute).padStart(2,'0'),
    dateKey:parts.dateKey, cacheMs:DATA_CACHE_MS,
    metrics:{ ...metrics, payloadBytes:Buffer.byteLength(JSON.stringify({datasets,sources})) }
  });
}
/* Handler root handleConnections chuyển vào module admin 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleConnections(deps, req, res, url) {
  const { CONN_AUTH, CONN_DEPTS, CONN_DURABLE, CONN_TYPES, applyScopeScan, applyScopeSelection, autoSyncAttempted, bangkokParts, cleanConnInput, clearDataCache, connAudit, connDurableError, connDurableReady, connLoad, connSave, connSaveAndWait, crypto, dataCache, discoverScopes, envNeonConn, getSession, getShopeeSchedule, isDirectorUser, isNeonConn, isTrueAdmin, neonDeleteRow, neonHealthReport, neonInsertRow, neonListRows, neonTransferReport, neonUpdateRow, publicConn, publicShopeeSchedule, readBody, resolveConnInput, resolveSessionUser, runShopeeUpdate, scanAndApply, scopeKind, scopeLabel, sendJson, syncPancakeSelectedShops, testConnection, validScheduleTime } = deps;

  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401, { error: 'Chưa đăng nhập.', code: 'NO_SESSION' });
  let user = sess.rec.user;
  if (!user) {
    try { user = await resolveSessionUser(req, sess); } catch { user = null; }
    if (!user) return sendJson(req, res, 401, { error: 'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code: 'SESSION_EXPIRED' });
  }
  const isAdminUser = isTrueAdmin(user);
  const canRead = isAdminUser || isDirectorUser(user);
  if (!canRead) return sendJson(req, res, 403, { error: 'Chỉ Admin mới quản lí cổng kết nối.' });
  if (req.method !== 'GET') {
    if (!isAdminUser) return sendJson(req, res, 403, { error: 'Chỉ Admin mới thêm/sửa cổng kết nối. Giám đốc xem tổng quan.' });
    if (req.headers['x-vitot-request'] !== '1') {
      return sendJson(req, res, 403, { error: 'Yêu cầu chưa đúng nguồn app.' });
    }
  }
  const p = url.pathname;
  /* v35: mutation kết nối phát delta connections (Admin thật nhận)
     + runtime-policy khi lịch Shopee đổi; trước đây không delta. */
  if (req.method !== 'GET')
    req.__rt = { kind:'connections', dept:user.dept,
      action:p.replace('/api/connections', 'connections')
        .replace(/[^a-z0-9/_-]+/gi, '-').slice(0, 60) };
  let data;
  try { data = connLoad(); }
  catch {
    if (p === '/api/connections/neon-health' && req.method === 'GET')
      return sendJson(req, res, 200, await neonHealthReport({ connections: [] }));
    return sendJson(req, res, 500, {
      error: 'Kho cổng kết nối chưa mở được. Kiểm tra VITOT_CONNECTION_SECRET trên máy chủ.'
    });
  }
  const listPayload = () => ({
    ok: true, canEdit: isAdminUser,
    types: CONN_TYPES, departments: CONN_DEPTS, authTypes: CONN_AUTH,
    connections: data.connections.map(publicConn),
    shopeeSchedule: publicShopeeSchedule(data),
    audit: data.audit.slice(0, 60),
    storage: {
      durable: CONN_DURABLE && connDurableReady && !connDurableError,
      mode: CONN_DURABLE ? 'neon' : 'file-tam',
      message: CONN_DURABLE
        ? (connDurableReady
          ? (connDurableError
            ? 'Kho bền Neon đang lỗi ghi: ' + connDurableError
            : 'Cổng kết nối lưu bền trên Neon (mã hóa) — cập nhật máy chủ không mất cổng/shop đã chọn.')
          : 'Kho bền Neon chưa mở được: ' + (connDurableError || 'đang khởi tạo')
            + ' — cổng đang chạy tạm, kiểm tra chuỗi kết nối máy chủ.')
        : 'CẢNH BÁO: cổng đang lưu tạm trên máy chủ — mỗi lần cập nhật máy chủ cổng có thể mất, phải gắn lại API Key. Đặt biến môi trường DATABASE_URL_NHAN_VIEN (chuỗi Neon sẵn có) trên Render 1 lần để lưu bền.'
    }
  });
  if (p === '/api/connections/neon-transfer' && req.method === 'GET') {
    return sendJson(req, res, 200, await neonTransferReport(req));
  }
  if (p === '/api/connections/neon-health' && req.method === 'GET') {
    return sendJson(req, res, 200, await neonHealthReport(data));
  }
  if (p === '/api/connections' && req.method === 'GET') {
    /* v2.201226.14: Giám đốc GET chỉ xem tổng quan, KHÔNG kích
       hoạt quét Neon hay tự đồng bộ shop. Quét/tự chữa chỉ khi
       Admin thật mở màn Kết nối. */
    if (!isAdminUser) return sendJson(req, res, 200, listPayload());
    /* Mở màn Kết nối là quét lại Neon: bảng mới tự hiện, cổng cũ
       từng tick một phần tự chuyển sang kết nối tất cả bảng. */
    let neonChanged = false;
    for (const conn of data.connections) {
      if (!isNeonConn(conn) || conn.enabled === false || !conn.secret) continue;
      const before = (conn.availableScopes || []).map(x => String(x.id)).join(',')
        + '|' + (conn.selectedScopeIds || []).map(String).join(',');
      const scan = await scanAndApply(conn, 'Hệ thống quét bảng Neon');
      const after = (conn.availableScopes || []).map(x => String(x.id)).join(',')
        + '|' + (conn.selectedScopeIds || []).map(String).join(',');
      if (scan.ok && before !== after) {
        conn.updatedAt = new Date().toISOString();
        neonChanged = true;
      }
    }
    if (neonChanged) await connSaveAndWait().catch(() => {});
    if (neonChanged) clearDataCache(); /* v106: không đổi cổng thì giữ đệm */
    // Cổng cũ đã tick shop nhưng lỗi HTTP 400 do GET MCP: tự đồng bộ lại
    // đúng shop đã chọn một lần, Admin không phải tick lại.
    for (const conn of data.connections) {
      if (conn.type === 'pancake-pos' && conn.enabled !== false
          && (conn.selectedScopeIds || []).length && !conn.lastSync
          && !autoSyncAttempted.has(conn.id)) {
        autoSyncAttempted.add(conn.id);
        syncPancakeSelectedShops(conn, conn.selectedScopeIds)
          .then(r => {
            conn.lastSync = Object.assign({ at: new Date().toISOString() }, r);
            conn.lastTest = conn.lastSync;
            conn.updatedAt = conn.lastSync.at;
            connAudit(null, 'Đồng bộ shop đã chọn', conn, r.message);
            connSave();
            clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
          })
          .catch(err => {
            conn.lastSync = { at: new Date().toISOString(), ok: false, shops: [], message: err.message };
            conn.lastTest = conn.lastSync;
            connSave();
            clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
          });
      }
    }
    return sendJson(req, res, 200, listPayload());
  }
  const body = await readBody(req).catch(err => ({ __err: err.message }));
  if (body.__err) return sendJson(req, res, 400, { error: body.__err });
  try {
    if (p === '/api/connections/shopee-schedule' && req.method === 'POST') {
      return shopeeHandlers.shopeeSchedulePostHandler({ bangkokParts, clearDataCache, connAudit, connSaveAndWait, getShopeeSchedule, runShopeeUpdate, sendJson, validScheduleTime }, { req, res, body, data, user, listPayload });
    }
    if (p === '/api/connections/shopee-schedule/run-now' && req.method === 'POST') {
      return shopeeHandlers.shopeeScheduleRunNowPostHandler({ bangkokParts, clearDataCache, connAudit, connSaveAndWait, getShopeeSchedule, runShopeeUpdate, sendJson, validScheduleTime }, { req, res, body, data, user, listPayload });
    }
    if (p === '/api/connections/test-draft' && req.method === 'POST') {
      const resolved = await resolveConnInput(body, null);
      const draft = resolved.input;
      draft.availableScopes = (resolved.scan && resolved.scan.scopes) || [];
      const result = await testConnection(draft, body.selectedScopeIds);
      let scan = resolved.scan;
      if (!scan && scopeKind(draft)) {
        try { scan = await discoverScopes(draft); }
        catch (err) { scan = { supported: true, ok: false, scopes: [], message: err.message }; }
      }
      return sendJson(req, res, 200, { ok: result.ok, result, scan, detected: resolved.detected });
    }
    if (p === '/api/connections/scan-draft' && req.method === 'POST') {
      const resolved = await resolveConnInput(body, null);
      const draft = resolved.input;
      let scan = resolved.scan;
      if (!scan) {
        try { scan = await discoverScopes(draft); }
        catch (err) { scan = { supported: !!scopeKind(draft), ok: false, scopes: [], message: err.message }; }
      }
      return sendJson(req, res, 200, { ok: scan.ok, scan, detected: resolved.detected });
    }
    if (p === '/api/connections' && req.method === 'POST') {
      const resolved = await resolveConnInput(body, null);
      const input = resolved.input;
      const now = new Date().toISOString();
      const conn = Object.assign({ id: crypto.randomUUID() }, input, {
        lastTest: null, lastSync: null, availableScopes: [], selectedScopeIds: [],
        removedScopes: [], keepDataOnUnselect: body.keepDataOnUnselect !== false,
        scopeScan: null, createdAt: now, updatedAt: now,
        createdBy: user.name || 'Admin', updatedBy: user.name || 'Admin'
      });
      let scan = resolved.scan;
      if (scan && scan.supported) applyScopeScan(conn, scan, user.name || 'Admin');
      else if (scopeKind(conn)) scan = await scanAndApply(conn, user.name || 'Admin');
      let selection = { selected: [], removed: [], keepData: conn.keepDataOnUnselect };
      if (scan && scan.ok && (Array.isArray(body.selectedScopeIds) || isNeonConn(conn))) {
        selection = applyScopeSelection(conn, body, user.name || 'Admin');
      }
      if (body.test !== false) {
        try {
          const r = await testConnection(conn, selection.selected);
          conn.lastTest = Object.assign({ at: new Date().toISOString() }, r);
          if (conn.type === 'pancake-pos' && selection.selected.length) conn.lastSync = conn.lastTest;
        } catch (err) {
          conn.lastTest = { at: new Date().toISOString(), ok: false, message: err.message };
          if (conn.type === 'pancake-pos' && selection.selected.length) conn.lastSync = conn.lastTest;
        }
      }
      data.connections.unshift(conn);
      connAudit(user, 'Thêm cổng', conn,
        `${CONN_TYPES[conn.type]} · ${conn.dept} · ${conn.lastTest ? conn.lastTest.message : 'Chưa kiểm tra'}`
        + (scan ? ` · ${scan.message} · ${isNeonConn(conn)
            ? `Đã kết nối tất cả ${selection.selected.length} bảng`
            : `Đã chọn ${selection.selected.length} ${scopeLabel(conn)}`}` : ''));
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 201, Object.assign(listPayload(), { connection: publicConn(conn), scan, detected: resolved.detected }));
    }

    /* v43: CRUD đủ 4 Neon env (env-sale/kho/ship/nhanvien) + cổng
       Admin gắn (UUID), full theo quyền khóa; Giám đốc chỉ đọc. */
    const dbm = p.match(/^\/api\/connections\/(env-(?:sale|kho|ship|nhanvien)|[0-9a-f-]{36})\/db\/rows(?:\/(insert|update|delete))?$/i);
    if (dbm) {
      /* v35: Giám đốc không CRUD Neon thô (kể cả đọc rows) — chỉ
         xem tổng quan kết nối; Admin thật mới mở bảng thô. */
      if (!isAdminUser)
        return sendJson(req, res, 403, { error: 'Chỉ Admin mở dữ liệu bảng Neon thô. Giám đốc xem tổng quan kết nối.' });
      const conn = dbm[1].startsWith('env-')
        ? envNeonConn(dbm[1].slice(4))
        : data.connections.find(c => c.id === dbm[1]);
      if (!conn) return sendJson(req, res, 404, { error: 'Nguồn Neon này chưa gắn chuỗi kết nối trên máy chủ.' });
      if (conn.type !== 'neon' && conn.type !== 'postgres') {
        return sendJson(req, res, 400, { error: 'Cổng này không phải Neon/PostgreSQL.' });
      }
      const tableId = String((req.method === 'GET' ? url.searchParams.get('table') : body.table) || '');
      if (conn.enabled === false) {
        return sendJson(req, res, 403, { error: 'Cổng Neon đang tắt. Bật cổng rồi thao tác.' });
      }
      /* Không tick bảng: bảng chưa có trong danh sách (mới thêm sau
         khi kết nối) thì quét lại một lượt để tự nhận vào danh sách
         rồi thao tác luôn. Bảng không tồn tại/khóa không có quyền
         sẽ bị neonTableMeta báo đích danh. */
      const known = conn.envSource || (conn.availableScopes || []).some(x =>
        String(x.id) === tableId || String(x.id).endsWith('.' + tableId));
      if (!known && isAdminUser) {
        await scanAndApply(conn, 'Hệ thống quét bảng Neon');
        conn.updatedAt = new Date().toISOString();
        await connSaveAndWait();
        clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      }
      if (!dbm[2] && req.method === 'GET') {
        const out = await neonListRows(conn, tableId,
          url.searchParams.get('limit'), url.searchParams.get('offset'));
        return sendJson(req, res, 200, { ok: true, ...out });
      }
      /* Ghi: chỉ Admin (đã chặn ở đầu handleConnections). */
      let out, action;
      if (dbm[2] === 'insert' && req.method === 'POST') {
        out = await neonInsertRow(conn, tableId, body.values); action = 'Neon thêm dòng';
      } else if (dbm[2] === 'update' && req.method === 'POST') {
        out = await neonUpdateRow(conn, tableId, body.key, body.values); action = 'Neon sửa dòng';
      } else if (dbm[2] === 'delete' && req.method === 'POST') {
        if (/(^|\.)(staff|nhan_vien|employees?|personnel|people)$/i.test(tableId)) {
          return sendJson(req, res, 409, { error: 'Bảng nhân sự không xóa cứng. Vào Nhân sự bấm Xóa để xóa mềm, giữ lịch sử và nhật ký.' });
        }
        if (body.confirm !== true) {
          return sendJson(req, res, 400, { error: 'Cần xác nhận xóa dòng.' });
        }
        out = await neonDeleteRow(conn, tableId, body.key); action = 'Neon xóa dòng';
      } else {
        return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
      }
      /* v23: dòng Neon đã ghi xong — lỗi nhật ký/hộp không biến
         thành lỗi thao tác (bấm lại là ghi đôi). */
      try {
        connAudit(user, action, conn, `Bảng ${tableId}`);
        conn.updatedAt = new Date().toISOString();
        await connSaveAndWait();
      } catch (e) { console.error('[connections] nhật ký CRUD Neon lỗi:', e.message); }
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      dataCache.clear(); /* số màn liên quan lấy lại ngay */
      return sendJson(req, res, 200, Object.assign(listPayload(), { ok: true, ...out }));
    }
    const m = p.match(/^\/api\/connections\/([0-9a-f-]{36})(?:\/(test|toggle|scan|scopes))?$/i);
    if (!m) return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
    const conn = data.connections.find(c => c.id === m[1]);
    if (!conn) return sendJson(req, res, 404, { error: 'Không còn cổng kết nối này.' });
    if (m[2] === 'test' && req.method === 'POST') {
      if (isNeonConn(conn) && conn.enabled !== false && conn.secret) {
        await scanAndApply(conn, user.name || 'Admin');
      }
      let result;
      try { result = await testConnection(conn); }
      catch (err) { result = { ok: false, message: err.message }; }
      conn.lastTest = Object.assign({ at: new Date().toISOString() }, result);
      if (conn.type === 'pancake-pos' && (conn.selectedScopeIds || []).length) conn.lastSync = conn.lastTest;
      conn.updatedAt = conn.lastTest.at;
      connAudit(user, 'Kiểm tra đọc thử', conn, result.message);
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), result }));
    }
    if (m[2] === 'scan' && req.method === 'POST') {
      const scan = await scanAndApply(conn, user.name || 'Admin');
      conn.updatedAt = new Date().toISOString();
      conn.updatedBy = user.name || 'Admin';
      connAudit(user, isNeonConn(conn) ? 'Quét tất cả bảng Neon' : 'Quét quyền shop/tài khoản', conn, scan.message);
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), scan }));
    }
    if (m[2] === 'scopes' && req.method === 'POST') {
      if (!scopeKind(conn)) throw new Error('Loại kết nối này không có shop/tài khoản để chọn.');
      if (isNeonConn(conn)) await scanAndApply(conn, user.name || 'Admin');
      const selection = applyScopeSelection(conn, body, user.name || 'Admin');
      let sync = null;
      if (conn.type === 'pancake-pos') {
        try { sync = await syncPancakeSelectedShops(conn, selection.selected); }
        catch (err) { sync = { ok: false, shops: [], message: err.message }; }
        conn.lastSync = Object.assign({ at: new Date().toISOString() }, sync);
        conn.lastTest = conn.lastSync;
      }
      conn.updatedAt = new Date().toISOString();
      conn.updatedBy = user.name || 'Admin';
      const names = selection.selected.map(id => {
        const x = (conn.availableScopes || []).find(y => String(y.id) === id);
        return x ? x.name : id;
      });
      connAudit(user, isNeonConn(conn) ? 'Kết nối tất cả bảng Neon' : 'Chọn shop/tài khoản đồng bộ', conn,
        isNeonConn(conn)
          ? `Đã kết nối tất cả ${selection.selected.length} bảng, không tick chọn`
          : `Chỉ đồng bộ ${selection.selected.length} ${scopeLabel(conn)}${names.length ? ': ' + names.join(', ') : ''}`
        + (selection.removed.length
          ? ` · Bỏ chọn ${selection.removed.length}, ${selection.keepData ? 'giữ dữ liệu cũ' : 'yêu cầu xóa dữ liệu đã đồng bộ của mục bỏ chọn'}`
          : '')
        + (sync ? ' · ' + sync.message : ''));
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), selection, sync }));
    }
    if (m[2] === 'toggle' && req.method === 'POST') {
      conn.enabled = !!body.enabled;
      conn.updatedAt = new Date().toISOString();
      conn.updatedBy = user.name || 'Admin';
      connAudit(user, conn.enabled ? 'Bật cổng' : 'Tắt cổng', conn, conn.enabled ? 'Đã bật' : 'Đã tắt');
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn) }));
    }
    if (!m[2] && req.method === 'PUT') {
      const beforeIdentity = [conn.type, conn.address, conn.authType, conn.headerName, conn.secret].join('|');
      const resolved = (body.autoDetect && body.secret)
        ? await resolveConnInput(body, conn)
        : { input: cleanConnInput(Object.assign({}, body, {
            type: body.type || conn.type,
            name: body.name != null && String(body.name).trim() ? body.name : conn.name,
            purpose: body.purpose || conn.purpose,
            dept: body.dept || conn.dept,
            address: body.address || conn.address,
            authType: body.authType || conn.authType,
            headerName: body.headerName != null ? body.headerName : conn.headerName,
            note: body.note != null ? body.note : conn.note,
            enabled: body.enabled != null ? body.enabled : conn.enabled
          }), conn), detected: null, scan: null };
      const input = resolved.input;
      Object.assign(conn, input, {
        updatedAt: new Date().toISOString(), updatedBy: user.name || 'Admin'
      });
      const afterIdentity = [conn.type, conn.address, conn.authType, conn.headerName, conn.secret].join('|');
      let scan = resolved.scan;
      if (scan && scan.supported) applyScopeScan(conn, scan, user.name || 'Admin');
      else if (scopeKind(conn) && (beforeIdentity !== afterIdentity || body.scanScopes || isNeonConn(conn))) {
        scan = await scanAndApply(conn, user.name || 'Admin');
      }
      if (Array.isArray(body.selectedScopeIds) || isNeonConn(conn)) {
        if (scopeKind(conn) && !conn.scopeScan) scan = await scanAndApply(conn, user.name || 'Admin');
        applyScopeSelection(conn, body, user.name || 'Admin');
      }
      if (body.test) {
        try {
          const r = await testConnection(conn);
          conn.lastTest = Object.assign({ at: new Date().toISOString() }, r);
          if (conn.type === 'pancake-pos' && (conn.selectedScopeIds || []).length) conn.lastSync = conn.lastTest;
        } catch (err) {
          conn.lastTest = { at: new Date().toISOString(), ok: false, message: err.message };
          if (conn.type === 'pancake-pos' && (conn.selectedScopeIds || []).length) conn.lastSync = conn.lastTest;
        }
      }
      connAudit(user, 'Sửa cổng', conn,
        `${CONN_TYPES[conn.type]} · ${conn.dept}${body.secret ? ' · đã thay API Key' : ''}${body.clearSecret ? ' · đã xóa API Key' : ''}`);
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, Object.assign(listPayload(), { connection: publicConn(conn), scan, detected: resolved.detected }));
    }
    if (!m[2] && req.method === 'DELETE') {
      if (body.confirm !== true) return sendJson(req, res, 400, { error: 'Cần xác nhận xóa cổng kết nối.' });
      data.connections = data.connections.filter(c => c.id !== conn.id);
      connAudit(user, 'Xóa cổng', conn, `${CONN_TYPES[conn.type]} · ${conn.dept}`);
      await connSaveAndWait();
      clearDataCache(); /* v21: cổng đổi -> bỏ đệm dữ liệu cũ */
      return sendJson(req, res, 200, listPayload());
    }
    return sendJson(req, res, 404, { error: 'Không có chức năng này.' });
  } catch (err) {
    return sendJson(req, res, 400, { error: err.message || 'Chưa thực hiện được.' });
  }
}
function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => dbMigrationClosedHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => posMetricsHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[2], handle: ctx => adminApiInternalDbHealthPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[3], handle: ctx => adminApiInternalNeonFlushPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[4], handle: ctx => adminApiInternalPresenceSessionsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[5], handle: ctx => adminApiInternalDevicePolicyPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[6], handle: ctx => adminApiInternalSettingsPolicyPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[7], handle: ctx => adminApiInternalSchedulePolicyPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[8], handle: ctx => adminApiInternalShipPosStatusSnapshotPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[9], handle: ctx => adminApiLoginPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[10], handle: ctx => adminApiGoogleConnectGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[11], handle: ctx => adminApiGoogleCallbackGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[12], handle: ctx => adminApiLocGateVerifyPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[13], handle: ctx => adminApiLogoutPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[14], handle: ctx => adminApiSessionActivityPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[15], handle: ctx => adminApiMeHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[16], handle: ctx => adminApiAdminMigrateKhoPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[17], handle: ctx => adminApiDb4StatusGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[18], handle: ctx => adminApiDb4MigratePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[19], handle: ctx => adminApiDb4RollbackPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[20], handle: ctx => adminApiEmergencyStatusGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[21], handle: ctx => adminApiEmergencyMergePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[22], handle: ctx => adminEmergencyApiEmergencyAssignPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[23], handle: ctx => adminEmergencyApiVandonOverviewGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[24], handle: ctx => adminApiBootstrapHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[25], handle: ctx => adminApiBootstrapVersionGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[26], handle: ctx => adminApiRealtimeGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[27], handle: ctx => adminApiAdminOrdersGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[28], handle: ctx => adminApiAdminOnlineGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[29], handle: ctx => adminApiAdminCustomersGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[30], handle: ctx => adminApiSettingsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[31], handle: ctx => adminApiSettingsSecurityPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[32], handle: ctx => adminApiSettingsCustomDomainPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[33], handle: ctx => adminApiGoogleDisconnectPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[34], handle: ctx => adminApiStaffPosKeyPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[35], handle: ctx => adminApiStaffPosKeyCheckPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[36], handle: ctx => adminApiStaffPosKeyCheckShipsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[37], handle: ctx => adminApiStaffPosKeyRecoverPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[38], handle: ctx => adminApiShipPosMyKeyHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[39], handle: ctx => adminApiSettingsConnectionsStatusGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[40], handle: ctx => adminApiSettingsConnectionsTestPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[41], handle: ctx => adminApiSettingsConnectionsSavePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[42], handle: ctx => adminApiSettingsConnectionsRollbackPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[43], handle: ctx => adminApiSettingsConnectionsQuotaPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[44], handle: ctx => adminApiSettingsSaleSheetPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[45], handle: ctx => adminApiSettingsDomainCheckGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[46], handle: ctx => adminApiSettingsIpPolicyPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[47], handle: ctx => adminApiSettingsNavLabelsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[48], handle: ctx => adminApiSettingsDriveFolderPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[49], handle: ctx => adminApiSettingsKhoDriveFolderPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[50], handle: ctx => adminApiSettingsDriveTestPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[51], handle: ctx => adminApiSettingsPrefsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[52], handle: ctx => adminApiSettingsPinPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[53], handle: ctx => adminApiSettingsConnectionsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[54], handle: ctx => adminApiSettingsDbCheckPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[55], handle: ctx => adminApiSettingsDbImportKhoPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[56], handle: ctx => adminApiSettingsDbSourcePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[57], handle: ctx => adminApiSettingsDbImportSettingsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[58], handle: ctx => adminApiSettingsDbSourceSettingsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[59], handle: ctx => adminApiSettingsDbWriteLockPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[60], handle: ctx => adminApiSettingsDbVoidMirrorRetryPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[61], handle: ctx => adminApiSettingsDbImportShipPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[62], handle: ctx => adminApiSettingsDbSourceShipPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[63], handle: ctx => adminApiSettingsDbWriteLockShipPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[64], handle: ctx => adminApiSettingsDbImportSalePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[65], handle: ctx => adminApiSettingsDbSourceSalePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[66], handle: ctx => adminApiSettingsDbWriteLockSalePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[67], handle: ctx => adminApiSettingsSaleMirrorCleanupPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[68], handle: ctx => adminApiSettingsDbImportSystemPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[69], handle: ctx => adminApiSettingsDbSourceSystemPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[70], handle: ctx => adminApiSettingsDbWriteLockSystemPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[71], handle: ctx => adminApiSettingsExportSheetPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[72], handle: ctx => adminApiSettingsExportCsvPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[73], handle: ctx => adminApiSettingsArchiveConfigPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[74], handle: ctx => adminApiSettingsArchiveRunPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[75], handle: ctx => adminApiStaffProfileHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[76], handle: ctx => adminApiStaffForceLogoutPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[77], handle: ctx => adminApiStaffGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[78], handle: ctx => adminApiStaffPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[79], handle: ctx => adminApiStaffDeleteSoftPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[80], handle: ctx => adminApiStaffPinResetRequestsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[81], handle: ctx => adminApiStaffPinResetRequestsApprovePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[82], handle: ctx => adminApiStaffPinResetRequestsRejectPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[83], handle: ctx => adminApiStaffPinRevealPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[84], handle: ctx => adminApiStaffTempPinPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[85], handle: ctx => adminApiStaffResetPinPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[86], handle: ctx => adminApiStaffPinBulkResetGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[87], handle: ctx => adminApiStaffPinBulkResetPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[88], handle: ctx => adminApiDepartmentsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[89], handle: ctx => adminApiPermissionsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[90], handle: ctx => adminApiPermissionsPostHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, dbMigrationClosedHandler, posMetricsHandler, adminApiInternalDbHealthPostHandler, adminApiInternalNeonFlushPostHandler, adminApiInternalPresenceSessionsPostHandler, adminApiInternalDevicePolicyPostHandler, adminApiInternalSettingsPolicyPostHandler, adminApiInternalSchedulePolicyPostHandler, adminApiInternalShipPosStatusSnapshotPostHandler, adminApiLoginPostHandler, adminApiGoogleConnectGetHandler, adminApiGoogleCallbackGetHandler, adminApiLocGateVerifyPostHandler, adminApiLogoutPostHandler, adminApiSessionActivityPostHandler, adminApiMeHandler, adminApiAdminMigrateKhoPostHandler, adminApiDb4StatusGetHandler, adminApiDb4MigratePostHandler, adminApiDb4RollbackPostHandler, adminApiEmergencyStatusGetHandler, adminApiEmergencyMergePostHandler, adminEmergencyApiEmergencyAssignPostHandler, adminEmergencyApiVandonOverviewGetHandler, adminApiBootstrapHandler, adminApiBootstrapVersionGetHandler, adminApiRealtimeGetHandler, adminApiAdminOrdersGetHandler, adminApiAdminOnlineGetHandler, adminApiAdminCustomersGetHandler, adminApiSettingsGetHandler, adminApiSettingsSecurityPostHandler, adminApiSettingsCustomDomainPostHandler, adminApiGoogleDisconnectPostHandler, adminApiStaffPosKeyPostHandler, adminApiStaffPosKeyCheckPostHandler, adminApiStaffPosKeyCheckShipsPostHandler, adminApiStaffPosKeyRecoverPostHandler, adminApiShipPosMyKeyHandler, adminApiSettingsConnectionsStatusGetHandler, adminApiSettingsConnectionsTestPostHandler, adminApiSettingsConnectionsSavePostHandler, adminApiSettingsConnectionsRollbackPostHandler, adminApiSettingsConnectionsQuotaPostHandler, adminApiSettingsSaleSheetPostHandler, adminApiSettingsDomainCheckGetHandler, adminApiSettingsIpPolicyPostHandler, adminApiSettingsNavLabelsPostHandler, adminApiSettingsDriveFolderPostHandler, adminApiSettingsKhoDriveFolderPostHandler, adminApiSettingsDriveTestPostHandler, adminApiSettingsPrefsPostHandler, adminApiSettingsPinPostHandler, adminApiSettingsConnectionsPostHandler, adminApiSettingsDbCheckPostHandler, adminApiSettingsDbImportKhoPostHandler, adminApiSettingsDbSourcePostHandler, adminApiSettingsDbImportSettingsPostHandler, adminApiSettingsDbSourceSettingsPostHandler, adminApiSettingsDbWriteLockPostHandler, adminApiSettingsDbVoidMirrorRetryPostHandler, adminApiSettingsDbImportShipPostHandler, adminApiSettingsDbSourceShipPostHandler, adminApiSettingsDbWriteLockShipPostHandler, adminApiSettingsDbImportSalePostHandler, adminApiSettingsDbSourceSalePostHandler, adminApiSettingsDbWriteLockSalePostHandler, adminApiSettingsSaleMirrorCleanupPostHandler, adminApiSettingsDbImportSystemPostHandler, adminApiSettingsDbSourceSystemPostHandler, adminApiSettingsDbWriteLockSystemPostHandler, adminApiSettingsExportSheetPostHandler, adminApiSettingsExportCsvPostHandler, adminApiSettingsArchiveConfigPostHandler, adminApiSettingsArchiveRunPostHandler, adminApiStaffProfileHandler, adminApiStaffForceLogoutPostHandler, adminApiStaffGetHandler, adminApiStaffPostHandler, adminApiStaffDeleteSoftPostHandler, adminApiStaffPinResetRequestsGetHandler, adminApiStaffPinResetRequestsApprovePostHandler, adminApiStaffPinResetRequestsRejectPostHandler, adminApiStaffPinRevealPostHandler, adminApiStaffTempPinPostHandler, adminApiStaffResetPinPostHandler, adminApiStaffPinBulkResetGetHandler, adminApiStaffPinBulkResetPostHandler, adminApiDepartmentsPostHandler, adminApiPermissionsGetHandler, adminApiPermissionsPostHandler , handleAuth , handleAuth , handleSystemSettings , handleData , handleConnections };

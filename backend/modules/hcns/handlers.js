'use strict';
/* Handler HCNS trích từ legacy api() phase pre-auth: danh sách bộ phận cho
   màn quên PIN. Auth/PIN/chấm công/HRM/lương handler còn legacy. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/staff', '/api/att/board', '/api/att/report']);
const ROUTES = Object.freeze([
Object.freeze({ id: 'hcns.pin-reset-options', method: 'GET', path: '/api/pin-reset/options', phase: 'pre-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiPinResetRequestPostHandler', method: 'POST', path: '/api/pin-reset/request', phase: 'pre-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiHrmHandler', method: null, path: '/api/hrm', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiWorkScheduleGetHandler', method: 'GET', path: '/api/work-schedule', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiWorkSchedulePostHandler', method: 'POST', path: '/api/work-schedule', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttMineGetHandler', method: 'GET', path: '/api/att/mine', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttStaffShiftsGetHandler', method: 'GET', path: '/api/att/staff-shifts', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttStaffShiftsPostHandler', method: 'POST', path: '/api/att/staff-shifts', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttModePostHandler', method: 'POST', path: '/api/att/mode', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttModeDecidePostHandler', method: 'POST', path: '/api/att/mode/decide', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttModeCleanupPendingPostHandler', method: 'POST', path: '/api/att/mode/cleanup-pending', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttAdminModePostHandler', method: 'POST', path: '/api/att/admin/mode', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttAdminEditPunchPostHandler', method: 'POST', path: '/api/att/admin/edit-punch', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttAdminDeletePunchPostHandler', method: 'POST', path: '/api/att/admin/delete-punch', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttWorkingNowGetHandler', method: 'GET', path: '/api/att/working-now', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttLocStatusGetHandler', method: 'GET', path: '/api/att/loc-status', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttLocCheckNowPostHandler', method: 'POST', path: '/api/att/loc-check-now', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttLocPingPostHandler', method: 'POST', path: '/api/att/loc-ping', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttBoardGetHandler', method: 'GET', path: '/api/att/board', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttReportGetHandler', method: 'GET', path: '/api/att/report', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttFlagExplainPostHandler', method: 'POST', path: '/api/att/flag/explain', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttFlagSeenPostHandler', method: 'POST', path: '/api/att/flag/seen', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttFlagDecidePostHandler', method: 'POST', path: '/api/att/flag/decide', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttMakeupPostHandler', method: 'POST', path: '/api/att/makeup', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttMakeupDecidePostHandler', method: 'POST', path: '/api/att/makeup/decide', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttAttitudeGetHandler', method: 'GET', path: '/api/att/attitude', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttAttitudePostHandler', method: 'POST', path: '/api/att/attitude', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttDevicesRegisterPostHandler', method: 'POST', path: '/api/att/devices/register', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttDevicesGetHandler', method: 'GET', path: '/api/att/devices', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttDevicesDecidePostHandler', method: 'POST', path: '/api/att/devices/decide', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiSettingsAttendanceCapturePostHandler', method: 'POST', path: '/api/settings/attendance/capture', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiSettingsAttendanceConfirmIpPostHandler', method: 'POST', path: '/api/settings/attendance/confirm-ip', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiSettingsAttendancePostHandler', method: 'POST', path: '/api/settings/attendance', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttSweepPostHandler', method: 'POST', path: '/api/att/sweep', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttendanceGetHandler', method: 'GET', path: '/api/attendance', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttendancePostHandler', method: 'POST', path: '/api/attendance', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttendanceReconGetHandler', method: 'GET', path: '/api/attendance/recon', phase: 'post-auth' }),
  Object.freeze({ id: 'hcns.hcnsApiAttAdminHistoryGetHandler', method: 'GET', path: '/api/att/admin/history', phase: 'post-auth' })
]);
function pinResetOptionsHandler(deps, ctx) {
  return deps.send(ctx.res, 200, { ok: true, departments: deps.departmentNames() });
}
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function hcnsApiPinResetRequestPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attAdminNames, attNotify, clientIp, crypto, nowText, pinResetReqNoteIp, pinResetReqRateLimited, pinResetRequests, readBody, recordAudit, savePinResetRequests, send, state, vhLocNormText } = deps;

    const ip = clientIp(req);
    const b = await readBody(req);
    const name = String(b.name || '').trim().replace(/\s+/g, ' ');
    const boPhan = String(b.boPhan || '').trim();
    if (!name || !boPhan) return send(res, 400, { error: 'Hãy nhập họ tên và chọn bộ phận.' });
    if (pinResetReqRateLimited(ip)) return send(res, 429, { error: 'Bạn đã gửi yêu cầu nhiều lần. Vui lòng chờ ít phút hoặc liên hệ Admin.' });
    pinResetReqNoteIp(ip);
    const target = state.staff.find(s => s.active
      && vhLocNormText(s.name) === vhLocNormText(name)
      && vhLocNormText(s.boPhan) === vhLocNormText(boPhan));
    if (target) {
      const reqs = pinResetRequests();
      const pending = reqs.find(r => r.staffId === target.id && r.status === 'pending');
      const recent = reqs.some(r => r.staffId === target.id && Number(r.requestedAtMs) > Date.now() - 10 * 60000);
      if (!pending && !recent) {
        reqs.push({ id: 'prr-' + Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex'), staffId: target.id, name: target.name, boPhan: target.boPhan, requestedAt: nowText(), requestedAtMs: Date.now(), status: 'pending', decidedBy: '', decidedAt: '', reason: '' });
        await savePinResetRequests(reqs);
        recordAudit(target.name, 'Yêu cầu cấp lại PIN', `Nhân viên gửi yêu cầu quên PIN từ màn đăng nhập (${target.boPhan})`, ip);
        attNotify(attAdminNames(), 'Hệ thống', `Yêu cầu quên PIN: ${target.name} (${target.boPhan}) vừa gửi yêu cầu cấp PIN tạm. Vào Cài đặt → Nhân sự để duyệt cấp hoặc từ chối.`).catch(() => {});
      }
    }
    return send(res, 200, { ok: true, message: 'Đã gửi yêu cầu tới Admin. Nếu thông tin đúng, Admin sẽ cấp PIN tạm và chuyển cho bạn.' });
  }

async function hcnsApiHrmHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  return hrmHandle(deps, req, res, url, user, method);
  }

async function hcnsApiWorkScheduleGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WORK_SCHEDULE_DEPTS, attCfg, attModeActive, attModes, attStaffShift, canDo, canSeeAllWorkU, canSuperviseWorkDeptU, canViewWorkDeptU, defaultWorkDeptU, saleScheduleList, scheduleWindowState, send, workDeptLabel, workDeptOfU, workStaffList } = deps;

    if (!canDo(user, 'work-schedule') && !canDo(user, 'sale-schedule'))
      return send(res, 403, { error: 'Tài khoản của bạn chưa được cấp quyền xem lịch làm việc.' });
    const qDept = String(url.searchParams.get('dept') || '').trim();
    const dept = qDept || defaultWorkDeptU(user);
    if (dept !== 'all' && !WORK_SCHEDULE_DEPTS.includes(dept))
      return send(res, 400, { error: 'Bộ phận không hợp lệ.' });
    if (!canViewWorkDeptU(user, dept))
      return send(res, 403, { error: 'Chỉ xem được lịch của bộ phận mình. Admin/HCNS/Giám đốc mới xem được tất cả bộ phận.' });
    const cfg = attCfg();
    const staff = workStaffList(dept);
    const names = new Set(staff.map(x => x.name));
    const deptOfName = new Map(staff.map(x => [x.name, x.dept]));
    const inScope = (name, rowDept) => names.has(name)
      && (!rowDept || dept === 'all' || rowDept === dept || deptOfName.get(name) === dept);
    const schedule = saleScheduleList().filter(r => !r.deletedAt && inScope(r.name, r.dept));
    const modesMap = new Map();
    for (const r of attModes()) {
      if (!attModeActive(r) || (r.status !== 'approved' && r.status !== 'pending')) continue;
      if (!names.has(r.name)) continue;
      const k = r.name + '|' + r.date;
      const cur = modesMap.get(k);
      if (!cur || r.status === 'approved')
        modesMap.set(k, { name: r.name, date: r.date, mode: r.mode, prevMode: r.prevMode || '', status: r.status });
    }
    return send(res, 200, {
      dept, deptLabel: workDeptLabel(dept),
      depts: WORK_SCHEDULE_DEPTS.filter(d => canViewWorkDeptU(user, d))
        .map(d => ({ key: d, label: workDeptLabel(d), canSupervise: canSuperviseWorkDeptU(user, d) })),
      canSeeAll: canSeeAllWorkU(user),
      canSupervise: dept === 'all' ? canSeeAllWorkU(user) : canSuperviseWorkDeptU(user, dept),
      me: { name: user.name, dept: workDeptOfU(user), boPhan: user.boPhan || '' },
      staff: staff.map(x => {
        const sh = attStaffShift(cfg, x.name);
        return { name: x.name, dept: x.dept, boPhan: x.boPhan || '', role: x.role || '',
          workHours: sh.label, segments: sh.segments,
          defaultMode: sh.defaultMode, defaultModeLabel: sh.defaultModeLabel };
      }),
      schedule, modes: [...modesMap.values()],
      staffShifts: staff.map(x => attStaffShift(cfg, x.name)),
      scheduleWindow: scheduleWindowState()
    });
  }

async function hcnsApiWorkSchedulePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attDayLocked, attFmtD, attModeLabel, attModes, attNotify, attNotifyGroupedSchedule, attOnlineOverLimit, attSaveList, attScheduleMaxDate, attUid, attUpsertMode, audit, canAct, canSeeAllWorkU, canSuperviseWorkDeptU, isAdmin, nowFull, nowText, readBody, restSecondDayInWeek, saleScheduleList, saveSaleScheduleList, scheduleDayLocked, scheduleLockError, send, state, workDeptLabel } = deps;

    /* Admin/HCNS/Giám đốc sửa ca mọi bộ phận. Giám đốc không nằm
       trong DEPT_FEATURES nên canAct một mình sẽ chặn nhầm. */
    const privileged = canSeeAllWorkU(user);
    if (!privileged && !canAct(user, 'work-schedule') && !canAct(user, 'sale-schedule'))
      return send(res, 403, { error: 'Tài khoản của bạn chỉ được xem lịch làm việc, chưa được cấp quyền đăng ký.' });
    const b = await readBody(req);
    const date = String(b.date || '');
    const code = String(b.code || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { error: 'Ngày đăng ký không hợp lệ.' });
    if (!['', 'P', 'Đ', 'S', 'C'].includes(code)) return send(res, 400, { error: 'Mã ca không hợp lệ (để trống = ca chuẩn, hoặc P/Đ/S/C).' });
    if (b.mode != null && !['office', 'online', 'parttime', 'partner', 'off'].includes(b.mode))
      return send(res, 400, { error: 'Hình thức không hợp lệ (Online / Offline / Parttime / Partner / OFF).' });
    const forName = String(b.forName || '').trim();
    let target = user;
    if (forName && forName !== user.name) {
      target = state.staff.find(x => x.active && x.name === forName);
      if (!target || isAdmin(target)) return send(res, 400, { error: 'Không tìm thấy nhân viên để đăng ký hộ.' });
      if (!canSuperviseWorkDeptU(user, target.dept))
        return send(res, 403, { error: 'Chỉ quản lí/giám sát đúng bộ phận, Admin hoặc Giám đốc mới đăng ký hộ được.' });
    } else if (isAdmin(user)) {
      return send(res, 403, { error: 'Tài khoản Admin chỉ kiểm soát lịch, không đăng ký cho chính mình.' });
    }
    const byManager = target.id !== user.id;
    /* Auto khóa chỉ khóa nhân viên thường; Admin/HCNS/Giám đốc
       sửa hộ và sửa ca của chính mình vẫn được. */
    if (scheduleDayLocked(date) && !privileged
        && !(canSuperviseWorkDeptU(user, target.dept) && byManager))
      return send(res, 403, { error: scheduleLockError(date) });
    if (date > attScheduleMaxDate())
      return send(res, 403, { error: 'Chỉ đăng ký được tới hết tháng sau (' + attFmtD(attScheduleMaxDate()) + ').' });
    let modeReg = null;
    if (b.mode) {
      const lockErr = attDayLocked(target.name, date);
      /* Quản lí chỉnh ca cho người đã chấm vào phải đồng bộ ngay;
         nhân viên tự sửa sau khi đã chấm/có cờ vẫn bị chặn. */
      if (lockErr && !byManager && !privileged)
        return send(res, 403, { error: lockErr });
      const ml = attModes();
      const over = attOnlineOverLimit(target.name, date, b.mode, ml);
      const bypassLimit = byManager || privileged
        || canSuperviseWorkDeptU(user, target.dept);
      const restNeedsLeave = b.mode === 'off' && !byManager
        && !privileged && typeof restSecondDayInWeek === 'function'
        && restSecondDayInWeek(target.name, date);
      if (restNeedsLeave && !String(b.reason || '').trim())
        return send(res, 400, { error: 'Nghỉ ngày thứ 2 trong tuần cần viết đơn xin phép kèm lý do. Nghỉ 1 ngày/tuần tự ghi nhận, không cần duyệt.' });
      modeReg = attUpsertMode(ml, { id: attUid('m'), name: target.name, date, mode: b.mode,
        status: (over && !bypassLimit) || restNeedsLeave ? 'pending' : 'approved', source: byManager ? 'manager' : 'weekly',
        reason: String(b.reason || ''), by: user.name, at: nowFull(),
        decidedBy: byManager ? user.name : '', decidedAt: byManager ? nowFull() : '',
        requiresAdmin: over && !bypassLimit, restNeedsLeave });
      await attSaveList('att_modes', ml);
    }
    const cur = saleScheduleList();
    const kept = cur.filter(row => {
      if (row.deletedAt || row.name !== target.name) return true;
      const m = String(row.shift || '').trim().match(/^(\d{4}-\d{2}-\d{2}):/);
      return !(m && m[1] === date);
    });
    const row = { id: 's' + Date.now() + Math.random().toString(36).slice(2, 6),
      name: target.name, dept: target.dept, boPhan: target.boPhan || '',
      week: date, shift: `${date}: ${code || 'Xoá'}`, hours: /^\d{2}:\d{2}–\d{2}:\d{2}$/.test(String(b.hours || '')) ? String(b.hours) : '', note: String(b.note || ''),
      at: nowText(), by: user.name };
    await saveSaleScheduleList([...kept, row]);
    audit(req, user, byManager ? 'Lịch làm việc — Đăng ký hộ' : 'Lịch làm việc — Đăng ký',
      `${target.name} (${workDeptLabel(target.dept)}) · ${date} · ${code || 'Ca chuẩn'}${b.mode ? ' · ' + attModeLabel(b.mode) : ''}`);
    if (byManager) await attNotify([target.name], user.name,
      `Lịch làm việc ngày ${attFmtD(date)} của bạn đã được đăng ký: ${code ? code + ' · ' : 'ca chuẩn · '}${b.mode ? attModeLabel(b.mode) : ''} (bởi ${user.name}).`);
    else if (b.mode) await attNotifyGroupedSchedule(target.name, date.slice(0, 7));
    return send(res, 200, { ok: true, row, modeReg });
  }

async function hcnsApiAttMineGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { LEGACY_BACKGROUND, attAttitudeOf, attAttitudePubForStaff, attCfg, attCompanyReady, attEvidence, attEvidencePubForStaff, attFlagPubForStaff, attFlags, attIsManager, attLocStatusFor, attMakeups, attModeActive, attModeOf, attModes, attOnlineDaysInMonth, attStaffShift, attSweep, isSaleWorkerU, send, todayKey } = deps;

    if (LEGACY_BACKGROUND) await attSweep(false); /* v85 một nhà nền */
    const cfg = attCfg();
    const tk = todayKey();
    const month = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : tk.slice(0, 7);
    return send(res, 200, {
      today: tk, applyFrom: cfg.applyFrom, companyReady: attCompanyReady(cfg),
      modeToday: attModeOf(user.name, tk),
      modes: attModes().filter(r => r.name === user.name && String(r.date).startsWith(month) && attModeActive(r)),
      flags: attFlags().filter(f => f.name === user.name).slice(-60).reverse().map(f => attIsManager(user) ? f : attFlagPubForStaff(f)),
      makeups: attMakeups().filter(m => m.name === user.name).slice(-30).reverse(),
      evidence: attEvidence().filter(e => e.name === user.name && String(e.date).startsWith(month) && !e.deletedAt).map(e => attIsManager(user) ? e : attEvidencePubForStaff(e)),
      attitude: isSaleWorkerU(user) ? (attIsManager(user) ? attAttitudeOf(user.name, month) : attAttitudePubForStaff(attAttitudeOf(user.name, month))) : null,
      onlineDays: attOnlineDaysInMonth(user.name, month), onlineLimit: cfg.onlineLimit,
      myShift: attStaffShift(cfg, user.name), /* .98: Sale thấy ca chuẩn của mình */
      locStatus: attLocStatusFor(user) /* v3.23: Sale thấy rõ app ghi vị trí trong ca online + yêu cầu xác nhận */
    });
  }

async function hcnsApiAttStaffShiftsGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WORK_SCHEDULE_DEPTS, attCfg, attStaffShift, canSuperviseWorkDeptU, defaultWorkDeptU, isAdminLikeU, send, workStaffList } = deps;

    const cfg = attCfg();
    const qDept = String(url.searchParams.get('dept') || '').trim();
    const dept = qDept || defaultWorkDeptU(user);
    /* June 27/12/2026: ca chuẩn phục vụ lịch chung đúng bộ phận
       mình; Admin/HCNS/Giám đốc xem toàn công ty. Sửa ca chuẩn
       vẫn chỉ Admin (canEdit/POST giữ nguyên). */
    const ownDept = defaultWorkDeptU(user);
    if ((dept === 'all' || WORK_SCHEDULE_DEPTS.includes(dept))
        && (canSuperviseWorkDeptU(user, dept) || dept === ownDept)) {
      return send(res, 200, { canEdit: isAdminLikeU(user), dept,
        rows: workStaffList(dept).map(x => ({ ...attStaffShift(cfg, x.name), dept: x.dept, boPhan: x.boPhan || '', role: x.role || '' })) });
    }
    if (qDept) return send(res, 403, { error: 'Chỉ xem được ca chuẩn của bộ phận mình. Admin/HCNS/Giám đốc mới xem được tất cả bộ phận.' });
    return send(res, 200, { canEdit: false, dept: ownDept,
      rows: workStaffList(ownDept).map(x => ({ ...attStaffShift(cfg, x.name), dept: x.dept, boPhan: x.boPhan || '', role: x.role || '' })) });
  }

async function hcnsApiAttStaffShiftsPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attCfg, attDefaultMode, attList, attNormSegments, attNotify, attSaveCfg, attSaveList, attStaffShift, audit, isAdminLikeU, nowFull, readBody, send, state } = deps;

    if (!isAdminLikeU(user)) return send(res, 403, { error: 'Chỉ Admin mới sửa ca chuẩn từng nhân viên được.' });
    const b = await readBody(req);
    const name = String(b.name || '').trim();
    const target = state.staff.find(x => x.active && x.name === name);
    if (!target) return send(res, 400, { error: 'Không tìm thấy nhân viên.' });
    /* v2.201226.11 (June 20/12/2026): hình thức chung công ty
       Online / Offline / Parttime / Partner. Parttime đăng ký giờ
       từng ngày, Partner không lịch/chấm công nên không bắt giờ. */
    if (b.defaultMode != null && !['office', 'online', 'parttime', 'partner'].includes(b.defaultMode))
      return send(res, 400, { error: 'Hình thức mặc định không hợp lệ: Online / Offline / Parttime / Partner.' });
    const cfg = attCfg();
    const effMode = b.defaultMode || attDefaultMode(name, cfg);
    const segs = attNormSegments(b.segments);
    if (!segs && !['parttime', 'partner'].includes(effMode))
      return send(res, 400, { error: 'Ca chuẩn không hợp lệ: một hoặc hai đoạn, giờ vào phải trước giờ ra, đoạn hai bắt đầu sau khi đoạn một kết thúc.' });
    const before = attStaffShift(cfg, name);
    if (segs) cfg.staffShifts[name] = segs;
    if (b.defaultMode != null) cfg.staffDefaultModes[name] = b.defaultMode;
    await attSaveCfg(cfg);
    const after = attStaffShift(cfg, name);
    const change = `Ca chuẩn ${name}: ${before.label} → ${after.label} · hình thức mặc định ${before.defaultModeLabel} → ${after.defaultModeLabel}`;
    const log = attList('att_cfg_log');
    log.push({ at: nowFull(), by: user.name, change });
    await attSaveList('att_cfg_log', log.slice(-200));
    audit(req, user, 'Chấm công — sửa ca chuẩn + hình thức mặc định', change);
    await attNotify([name], user.name, `Ca làm việc chuẩn của bạn đã được cập nhật: ${after.label}. Hình thức mặc định: ${after.defaultModeLabel}. Đăng ký hình thức theo ngày vẫn thắng mặc định; ngày chưa đăng ký riêng app dùng hình thức mặc định này.`);
    return send(res, 200, { ok: true, row: { ...after, dept: target.dept, boPhan: target.boPhan || '', role: target.role || '' } });
  }

async function hcnsApiAttModePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attAdminNames, attAutoRecordRestModes, attDayLocked, attFmtD, attManagerNamesForDept, attModeLabel, attModes, attNotify, attNotifyGroupedSchedule, attOnlineOverLimit, attParseMode, attSaveList, attScheduleMaxDate, attUid, attUpsertMode, audit, canSeeAllWorkU, canSuperviseWorkDeptU, isAdmin, nowFull, readBody, restSecondDayInWeek, scheduleDayLocked, scheduleLockError, send, state } = deps;

    const b = await readBody(req);
    const date = String(b.date || '');
    const mode = attParseMode(b.mode);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { error: 'Ngày không hợp lệ.' });
    /* .89: ngày đã qua khóa hẳn (không hồi tố); đăng ký mở tới hết
       tháng sau, xa hơn không nhận để tránh lũ đăng ký nhiều tháng. */
    if (date > attScheduleMaxDate()) return send(res, 403, { error: 'Chỉ đăng ký được tới hết tháng sau (' + attFmtD(attScheduleMaxDate()) + ').' });
    const forName = String(b.forName || '').trim();
    let target = user;
    if (forName && forName !== user.name) {
      target = state.staff.find(x => x.active && x.name === forName);
      if (!target) return send(res, 400, { error: 'Không tìm thấy nhân viên.' });
      if (!canSuperviseWorkDeptU(user, target.dept))
        return send(res, 403, { error: 'Chỉ quản lí/giám sát đúng bộ phận, Admin hoặc Giám đốc mới đăng ký hình thức hộ được.' });
    }
    if (isAdmin(user) && target.id === user.id) return send(res, 403, { error: 'Tài khoản Admin không đăng ký hình thức cho chính mình.' });
    if (scheduleDayLocked(date) && !(canSeeAllWorkU(user) && target.id !== user.id)) return send(res, 403, { error: scheduleLockError(date) });
    const lockErr = attDayLocked(target.name, date);
    if (lockErr) return send(res, 403, { error: lockErr });
    const source = String(b.source || 'change');
    const byManager = target.id !== user.id && canSuperviseWorkDeptU(user, target.dept);
    const list = attModes();
    if (attAutoRecordRestModes(list)) await attSaveList('att_modes', list);
    const overLimit = attOnlineOverLimit(target.name, date, mode, list);
    const restNeedsLeave = mode === 'off' && !byManager && restSecondDayInWeek(target.name, date);
    /* .89 (June chốt 12/12/2026): đăng ký thường (weekly/open) hiệu
       lực NGAY, không chờ duyệt từng ngày; chỉ Online vượt ngưỡng
       tháng mới chờ Admin. Xin ĐỔI hình thức (change) giữ quy tắc
       cũ: lí do + chờ duyệt. Quản lí đăng ký hộ hiệu lực ngay. */
    const isChange = source === 'change' && !byManager;
    const reg = {
      id: attUid('m'), name: target.name, date, mode,
      status: byManager ? 'approved' : (isChange || overLimit || restNeedsLeave ? 'pending' : 'approved'),
      source, reason: String(b.reason || ''),
      by: user.name, at: nowFull(), decidedBy: byManager ? user.name : '', decidedAt: byManager ? nowFull() : '',
      requiresAdmin: overLimit && !byManager, restNeedsLeave
    };
    if ((isChange || restNeedsLeave) && !reg.reason) return send(res, 400, { error: restNeedsLeave ? 'Nghỉ ngày thứ 2 trong tuần cần viết đơn xin phép kèm lý do. Nghỉ 1 ngày/tuần tự ghi nhận, không cần duyệt.' : 'Xin đổi hình thức phải ghi lí do.' });
    const saved = attUpsertMode(list, reg);
    await attSaveList('att_modes', list);
    audit(req, user, 'Chấm công — đăng ký hình thức', `${target.name} · ${date} · ${attModeLabel(mode)} · ${saved.status}${saved.requiresAdmin ? ' · vượt ngưỡng online, chờ Admin' : ''}`);
    if ((isChange || restNeedsLeave) && saved.status === 'pending') {
      await attNotify(saved.requiresAdmin ? attAdminNames() : attManagerNamesForDept(target.dept), user.name,
        `Đăng ký hình thức chờ duyệt: ${target.name} xin làm ${attModeLabel(mode)} ngày ${attFmtD(date)}${saved.reason ? ' — ' + saved.reason : ''}${saved.requiresAdmin ? ' (đã vượt ngưỡng ngày online trong tháng, cần Admin duyệt)' : ''}.`);
    } else if (byManager) {
      await attNotify([target.name], user.name, `Hình thức làm việc ngày ${attFmtD(date)} của bạn đã được đăng ký: ${attModeLabel(mode)} (bởi ${user.name}).`);
    } else {
      /* Đăng ký thường: MỘT thông báo gộp của tháng cho quản lí. */
      await attNotifyGroupedSchedule(target.name, date.slice(0, 7));
    }
    return send(res, 200, { ok: true, reg: saved });
  }

async function hcnsApiAttModeDecidePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attAutoRecordRestModes, attFmtD, attModeActive, attModeLabel, attModes, attNotify, attSaveList, audit, canSuperviseWorkDeptU, isAdmin, nowFull, readBody, send, state } = deps;

    const b = await readBody(req);
    const list = attModes();
    if (attAutoRecordRestModes(list)) await attSaveList('att_modes', list);
    const reg = list.find(r => r.id === b.id);
    if (!reg) return send(res, 404, { error: 'Không tìm thấy đăng ký hình thức.' });
    if (reg.autoRecorded && reg.status === 'approved')
      return send(res, 200, { ok: true, reg, autoRecorded: true });
    const regTarget = state.staff.find(x => x.active && x.name === reg.name);
    if (!canSuperviseWorkDeptU(user, regTarget ? regTarget.dept : 'sale'))
      return send(res, 403, { error: 'Chỉ quản lí/giám sát đúng bộ phận, Admin hoặc Giám đốc mới duyệt hình thức được.' });
    if (reg.status !== 'pending') return send(res, 400, { error: 'Đăng ký này đã được xử lí.' });
    if (reg.requiresAdmin && !isAdmin(user)) return send(res, 403, { error: 'Đăng ký này vượt ngưỡng ngày online trong tháng — chỉ Admin duyệt được.' });
    if (reg.name === user.name && !isAdmin(user)) return send(res, 403, { error: 'Không tự duyệt đăng ký của chính mình.' });
    const decision = b.decision === 'approved' ? 'approved' : 'rejected';
    if (decision === 'rejected' && !String(b.reason || '').trim()) return send(res, 400, { error: 'Từ chối phải ghi lí do.' });
    reg.status = decision; reg.decidedBy = user.name; reg.decidedAt = nowFull(); reg.decideReason = String(b.reason || '');
    /* .89: duyệt bản mới thì các bản đang hiệu lực khác cùng
       (người, ngày) thành 'superseded' — một ngày một hình thức. */
    if (decision === 'approved') for (const r of list) if (r !== reg && r.name === reg.name && r.date === reg.date && attModeActive(r)) { r.status = 'superseded'; r.supersededAt = nowFull(); }
    await attSaveList('att_modes', list);
    audit(req, user, 'Chấm công — duyệt hình thức', `${reg.name} · ${reg.date} · ${reg.mode} · ${decision}`);
    await attNotify([reg.name], user.name,
      decision === 'approved'
        ? `Đăng ký hình thức ${attModeLabel(reg.mode)} ngày ${attFmtD(reg.date)} của bạn đã được DUYỆT bởi ${user.name}.`
        : `Đăng ký hình thức ${attModeLabel(reg.mode)} ngày ${attFmtD(reg.date)} của bạn bị TỪ CHỐI bởi ${user.name}. Lí do: ${reg.decideReason}. Hình thức hiệu lực giữ nguyên mặc định Tại công ty.`);
    return send(res, 200, { ok: true, reg });
  }

async function hcnsApiAttModeCleanupPendingPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attExpirePendingModes, attFmtD, attIsManager, attModeActive, attModes, attNotify, attOnlineOverLimit, attSaveList, attScheduleMaxDate, audit, nowFull, send, todayKey } = deps;

    if (!attIsManager(user)) return send(res, 403, { error: 'Chỉ Giám sát / Admin mới dọn hàng chờ duyệt được.' });
    const list = attModes();
    const tk = todayKey(), maxDate = attScheduleMaxDate();
    const stats = { expired: 0, cancelledFar: 0, superseded: 0, approved: 0, keptPending: 0 };
    const affected = new Map(); const bump = (n, k) => { const o = affected.get(n) || { approved: 0, cancelledFar: 0 }; o[k]++; affected.set(n, o); };
    stats.expired = attExpirePendingModes(list);
    const pend = list.filter(r => r.status === 'pending');
    const byKey = new Map();
    for (const r of pend) { const k = r.name + '|' + r.date; if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(r); }
    for (const rows of byKey.values()) {
      rows.sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
      const keep = rows[rows.length - 1];
      for (const r of rows) if (r !== keep) { r.status = 'superseded'; r.supersededAt = nowFull(); stats.superseded++; }
      if (String(keep.date) > maxDate) { keep.status = 'cancelled'; keep.decideReason = 'Dọn hàng chờ .89: đăng ký quá xa (sau ' + attFmtD(maxDate) + ')'; keep.decidedBy = user.name; keep.decidedAt = nowFull(); stats.cancelledFar++; bump(keep.name, 'cancelledFar'); continue; }
      if (keep.requiresAdmin || attOnlineOverLimit(keep.name, keep.date, keep.mode, list)) { keep.requiresAdmin = true; stats.keptPending++; continue; }
      keep.status = 'approved'; keep.decidedBy = user.name; keep.decidedAt = nowFull();
      for (const r of list) if (r !== keep && r.name === keep.name && r.date === keep.date && attModeActive(r) && r.status === 'approved') { r.status = 'superseded'; r.supersededAt = nowFull(); }
      stats.approved++; bump(keep.name, 'approved');
    }
    await attSaveList('att_modes', list);
    audit(req, user, 'Chấm công — Dọn hàng chờ duyệt hình thức', `Hết hiệu lực qua ngày ${stats.expired} · hủy quá xa ${stats.cancelledFar} · gộp trùng ${stats.superseded} · duyệt hiệu lực ngay ${stats.approved} · giữ chờ Admin ${stats.keptPending}`);
    for (const [name, o] of affected) {
      await attNotify([name], user.name, `Đăng ký hình thức của bạn đã được dọn theo luật đăng ký mở: ${o.approved} ngày hiệu lực ngay, ${o.cancelledFar} ngày quá xa đã hủy. Kiểm tra lại lịch của bạn trong app.`);
    }
    return send(res, 200, { ok: true, stats, pendingLeft: list.filter(r => r.status === 'pending' && String(r.date) >= tk).length });
  }

async function hcnsApiAttAdminModePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attFmtD, attModeLabel, attModeOf, attModes, attNotify, attRecalcDay, attSaveList, attUid, attUpsertMode, audit, isAdminLikeU, nowFull, readBody, send, state } = deps;

    if (!isAdminLikeU(user)) return send(res, 403, { error: 'Chỉ Admin mới sửa hình thức làm việc của nhân viên được.' });
    const b = await readBody(req);
    const date = String(b.date || '');
    const mode = ['office', 'online', 'parttime', 'partner', 'off'].includes(b.mode) ? b.mode : '';
    const target = state.staff.find(x => x.active && x.name === String(b.name || '').trim());
    if (!target) return send(res, 400, { error: 'Không tìm thấy nhân viên.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !mode) return send(res, 400, { error: 'Ngày hoặc hình thức không hợp lệ.' });
    const oldMode = attModeOf(target.name, date).mode;
    const list = attModes();
    const reg = attUpsertMode(list, { id: attUid('m'), name: target.name, date, mode, status: 'approved', source: 'admin-edit', by: user.name, at: nowFull(), reason: String(b.reason || '').trim() });
    await attSaveList('att_modes', list);
    const recalc = await attRecalcDay(target.name, date, user.name, `Admin sửa hình thức ngày ${attFmtD(date)} từ ${attModeLabel(oldMode)} thành ${attModeLabel(mode)} — cờ liên quan tính lại.`);
    audit(req, user, 'Chấm công — Admin sửa hình thức', `${target.name} · ${date} · ${oldMode} → ${mode} · hủy ${recalc.cancelledFlags} cờ, sinh ${recalc.createdFlags} cờ${b.reason ? ' · ' + String(b.reason).trim() : ''}`);
    await attNotify([target.name], user.name, `Hình thức làm việc ngày ${attFmtD(date)} của bạn đã được Admin sửa thành ${attModeLabel(mode)}. Chấm công và cờ liên quan đã tính lại theo hình thức mới.`);
    return send(res, 200, { ok: true, mode: attModeOf(target.name, date), oldMode, recalc });
  }

async function hcnsApiAttAdminEditPunchPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attEvidence, attFmtD, attNotify, attRecalcDay, attSaveList, attendanceList, attendanceSave, audit, hmToMin, isAdminLikeU, nowFull, nowParts, readBody, requireWritable, send, state, todayKey } = deps;

    if (!isAdminLikeU(user)) return send(res, 403, { error: 'Chỉ Admin mới sửa lượt chấm công được.' });
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const b = await readBody(req);
    const date = String(b.date || '').trim();
    const reason = String(b.reason || '').trim();
    const target = state.staff.find(x => x.active && x.name === String(b.name || '').trim());
    if (!target) return send(res, 400, { error: 'Không tìm thấy nhân viên.' });
    if (['admin', 'giamdoc', 'ship'].includes(target.dept)) return send(res, 400, { error: 'Tài khoản này không chấm công vào/ra ca.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + 'T00:00:00Z'))) return send(res, 400, { error: 'Ngày chấm công không hợp lệ.' });
    if (date > todayKey()) return send(res, 400, { error: 'Không sửa chấm công của ngày tương lai.' });
    if (b.confirm !== true) return send(res, 400, { error: 'Cần xác nhận trước khi lưu sửa chấm công.' });
    if (reason.length < 3) return send(res, 400, { error: 'Cần nhập lý do sửa chấm công để ghi nhật ký.' });
    const normHm = v => {
      const m = String(v == null ? '' : v).trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!m) return null;
      const h = Number(m[1]), min = Number(m[2]);
      return h <= 23 && min <= 59 ? String(h).padStart(2, '0') + ':' + m[2] : null;
    };
    const nextIn = normHm(b.in), nextOut = normHm(b.out);
    if (nextIn === null || nextOut === null) return send(res, 400, { error: 'Giờ vào/ra cần đúng dạng HH:MM.' });
    if (!nextIn && nextOut) return send(res, 400, { error: 'Có giờ ra ca thì cần có giờ vào ca.' });
    if (nextIn && nextOut && hmToMin(nextOut) <= hmToMin(nextIn)) return send(res, 400, { error: 'Giờ ra ca cần sau giờ vào ca.' });
    if (date === todayKey()) {
      const pNow = nowParts();
      const nowMin = Number(pNow.hour) * 60 + Number(pNow.minute);
      if ((nextIn && hmToMin(nextIn) > nowMin) || (nextOut && hmToMin(nextOut) > nowMin))
        return send(res, 400, { error: 'Không ghi giờ chấm công ở tương lai trong hôm nay.' });
    }
    const all = attendanceList();
    const rec = all.find(r => r.name === target.name && r.date === date);
    if (!rec) return send(res, 404, { error: 'Không có bản ghi chấm công của ' + target.name + ' ngày ' + attFmtD(date) + '.' });
    const oldIn = rec.in || '', oldOut = rec.out || '';
    if (oldIn && !nextIn) return send(res, 400, { error: 'Muốn bỏ giờ vào ca thì dùng Xóa lượt vào để ghi vết xóa.' });
    if (oldOut && !nextOut) return send(res, 400, { error: 'Muốn bỏ giờ ra ca thì dùng Xóa lượt ra để ghi vết xóa.' });
    if (oldIn === nextIn && oldOut === nextOut) return send(res, 400, { error: 'Giờ vào/ra chưa thay đổi.' });
    rec.editedPunches = Array.isArray(rec.editedPunches) ? rec.editedPunches : [];
    rec.editedPunches.push({ oldIn, oldOut, newIn: nextIn, newOut: nextOut, editedBy: user.name, editedAt: nowFull(), reason });
    rec.in = nextIn; rec.out = nextOut;
    if (oldIn !== nextIn) rec.inAt = nextIn ? date + ' ' + nextIn + ':00' : '';
    if (oldOut !== nextOut) rec.outAt = nextOut ? date + ' ' + nextOut + ':00' : '';
    if (nextIn && nextOut) delete rec.emergencyMissingIn;
    await attendanceSave(all);
    const evs = attEvidence();
    let evChanged = false;
    for (const e of evs) {
      if (e.name !== target.name || e.date !== date || e.deletedAt) continue;
      if (e.action === 'in' && oldIn !== nextIn) { e.hm = nextIn; e.adminEditedAt = nowFull(); e.adminEditedBy = user.name; evChanged = true; }
      if (e.action === 'out' && oldOut !== nextOut) { e.hm = nextOut; e.adminEditedAt = nowFull(); e.adminEditedBy = user.name; evChanged = true; }
    }
    if (evChanged) await attSaveList('att_evidence', evs);
    const recalc = await attRecalcDay(target.name, date, user.name, `Admin sửa chấm công ngày ${attFmtD(date)}: vào ${oldIn || '—'} → ${nextIn || '—'}, ra ${oldOut || '—'} → ${nextOut || '—'} — cờ liên quan tính lại.`);
    audit(req, user, 'Chấm công — Admin sửa lượt chấm', `${target.name} · ${date} · vào ${oldIn || '—'} → ${nextIn || '—'} · ra ${oldOut || '—'} → ${nextOut || '—'} · lý do: ${reason} · hủy ${recalc.cancelledFlags} cờ`);
    await attNotify([target.name], user.name, `Chấm công ngày ${attFmtD(date)} của bạn đã được Admin sửa: vào ${nextIn || '—'}, ra ${nextOut || '—'}. Lý do: ${reason}. Giờ làm và cờ liên quan đã tính lại.`);
    return send(res, 200, { ok: true, record: { name: target.name, dept: target.dept, date, in: rec.in, out: rec.out }, recalc });
  }

async function hcnsApiAttAdminDeletePunchPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attEvidence, attFmtD, attNotify, attRecalcDay, attSaveList, attendanceList, attendanceSave, audit, isAdminLikeU, nowFull, readBody, requireWritable, send, state, todayKey } = deps;

    if (!isAdminLikeU(user)) return send(res, 403, { error: 'Chỉ Admin mới xóa lượt chấm công được.' });
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const b = await readBody(req);
    const date = String(b.date || '').trim();
    const reason = String(b.reason || '').trim();
    const action = b.action === 'in' || b.action === 'out' ? b.action : '';
    const target = state.staff.find(x => x.active && x.name === String(b.name || '').trim());
    if (!target) return send(res, 400, { error: 'Không tìm thấy nhân viên.' });
    if (['admin', 'giamdoc', 'ship'].includes(target.dept)) return send(res, 400, { error: 'Tài khoản này không chấm công vào/ra ca.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + 'T00:00:00Z')) || date > todayKey() || !action) return send(res, 400, { error: 'Ngày hoặc lượt chấm không hợp lệ.' });
    if (b.confirm !== true) return send(res, 400, { error: 'Cần xác nhận trước khi xóa lượt chấm công.' });
    if (reason.length < 3) return send(res, 400, { error: 'Cần nhập lý do xóa lượt chấm công để ghi nhật ký.' });
    const all = attendanceList();
    const rec = all.find(r => r.name === target.name && r.date === date);
    const hm = rec ? (action === 'in' ? rec.in : rec.out) : '';
    if (!rec || !hm) return send(res, 404, { error: 'Không có lượt chấm ' + (action === 'in' ? 'vào' : 'ra') + ' của ' + target.name + ' ngày ' + attFmtD(date) + '.' });
    if (action === 'in' && rec.out) return send(res, 400, { error: 'Đang có giờ ra ca ' + rec.out + ' — xóa lượt ra trước, hoặc sửa giờ vào bằng bút.' });
    rec.deletedPunches = Array.isArray(rec.deletedPunches) ? rec.deletedPunches : [];
    rec.deletedPunches.push({ action, hm, at: action === 'in' ? (rec.inAt || '') : (rec.outAt || ''), deletedBy: user.name, deletedAt: nowFull(), reason });
    if (action === 'in') { rec.in = ''; rec.inAt = ''; } else { rec.out = ''; rec.outAt = ''; }
    await attendanceSave(all);
    const evs = attEvidence();
    let evChanged = false;
    for (const e of evs) if (e.name === target.name && e.date === date && e.action === action && !e.deletedAt) { e.deletedAt = nowFull(); e.deletedBy = user.name; evChanged = true; }
    if (evChanged) await attSaveList('att_evidence', evs);
    const recalc = await attRecalcDay(target.name, date, user.name, `Admin xóa lượt chấm ${action === 'in' ? 'vào' : 'ra'} lúc ${hm} ngày ${attFmtD(date)} — cờ liên quan tính lại.`);
    audit(req, user, 'Chấm công — Admin xóa lượt chấm', `${target.name} · ${date} · chấm ${action === 'in' ? 'vào' : 'ra'} ${hm} · lý do: ${reason} · hủy ${recalc.cancelledFlags} cờ`);
    await attNotify([target.name], user.name, `Lượt chấm ${action === 'in' ? 'vào' : 'ra'} lúc ${hm} ngày ${attFmtD(date)} của bạn đã được Admin xóa. Lý do: ${reason}. Giờ làm và cờ liên quan đã tính lại.`);
    return send(res, 200, { ok: true, deleted: { name: target.name, dept: target.dept, date, action, hm }, record: { name: target.name, dept: target.dept, date, in: rec.in || '', out: rec.out || '' }, recalc });
  }

async function hcnsApiAttWorkingNowGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WORK_SCHEDULE_DEPTS, attCfg, attEvidence, attFlags, attLocSummary, attModeOf, attPenaltyMin, attShiftFor, attendanceList, canSuperviseWorkDeptU, defaultWorkDeptU, hmToMin, isAdmin, isAdminLikeU, nowParts, parseDateKey, parseScheduleRegs, saleScheduleList, send, todayKey, workDeptOfU, workStaffList } = deps;

    const qDept = String(url.searchParams.get('dept') || '').trim();
    const dept = qDept || (isAdmin(user) ? 'all' : workDeptOfU(user));
    /* June 27/12/2026: chấm công toàn công ty (dept=all) chỉ Admin.
       Non-admin chỉ giám sát đúng bộ phận mình như cũ, không lấy
       từng bộ phận để ghép thành toàn công ty. */
    const canDept = isAdmin(user)
      || (dept !== 'all' && dept === workDeptOfU(user)
        && canSuperviseWorkDeptU(user, dept));
    if ((dept !== 'all' && !WORK_SCHEDULE_DEPTS.includes(dept)) || !canDept)
      return send(res, 403, { error: dept === 'all'
        ? 'Chấm công toàn công ty chỉ Admin xem được.'
        : 'Chỉ quản lí/giám sát đúng bộ phận mình mới xem bảng chấm công hôm nay được.' });
    const tk = todayKey();
    const pNow = nowParts();
    const nowMin = Number(pNow.hour) * 60 + Number(pNow.minute);
    const staffByName = new Map(workStaffList(dept).map(s => [s.name, s]));
    const hmOf = v => {
      const m = String(v || '').match(/(\d{1,2}):(\d{2})/);
      return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
    };
    const evByName = new Map();
    for (const e of attEvidence()) {
      if (!e || e.date !== tk || e.deletedAt || !staffByName.has(e.name)) continue;
      if (!evByName.has(e.name)) evByName.set(e.name, []);
      evByName.get(e.name).push(e);
    }
    const flagsByName = new Map();
    for (const f of attFlags()) {
      if (!f || f.date !== tk || f.status === 'cancelled' || !staffByName.has(f.name)) continue;
      if (!flagsByName.has(f.name)) flagsByName.set(f.name, []);
      flagsByName.get(f.name).push(f);
    }
    const scheduleRegs = parseScheduleRegs(saleScheduleList());
    const cfg = attCfg();
    const seen = new Set();
    const rows = attendanceList()
      .filter(r => r && parseDateKey(r.date) === tk && (hmOf(r.in) || hmOf(r.out))
        && staffByName.has(r.name) && !seen.has(r.name) && seen.add(r.name))
      .map(r => {
        const s = staffByName.get(r.name);
        const inHm = hmOf(r.in), outHm = hmOf(r.out);
        const modeInfo = attModeOf(r.name, tk);
        const reg = scheduleRegs.get(r.name + '|' + tk) || '';
        const shift = modeInfo.mode === 'off' ? null : attShiftFor(cfg, r.name, reg);
        const status = inHm && outHm ? 'completed' : inHm ? 'working' : 'missing_in';
        const rawMin = inHm && outHm ? Math.max(0, hmToMin(outHm) - hmToMin(inHm)) : 0;
        const workMin = rawMin ? Math.max(0, rawMin - attPenaltyMin(r.name, tk, rawMin)) : 0;
        const elapsedMin = inHm ? Math.max(0, (outHm ? hmToMin(outHm) : nowMin) - hmToMin(inHm)) : 0;
        const evs = (evByName.get(r.name) || []).slice()
          .sort((a, b) => String(a.hm || '').localeCompare(String(b.hm || '')));
        const flags = (flagsByName.get(r.name) || []).slice()
          .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
        const loc = attLocSummary(r.name, tk);
        const locLines = evs.map(e => {
          const action = e.action === 'in' ? 'Vào' : e.action === 'out' ? 'Ra' : 'Chấm';
          const bits = [e.detail || ''];
          if (e.deviceLabel) bits.push('Thiết bị: ' + e.deviceLabel);
          else if (e.deviceStatus) bits.push('Thiết bị: ' + e.deviceStatus);
          return `${action} ${e.hm || '—'}: ${bits.filter(Boolean).join(' · ')}`;
        });
        if (loc && loc.points) {
          const bits = [`${loc.points} điểm vị trí trong ca`];
          if (loc.lastHm) bits.push('điểm cuối ' + loc.lastHm);
          if (loc.maxDriftM != null) bits.push('lệch xa nhất ' + (loc.maxDriftM >= 1000 ? (loc.maxDriftM / 1000).toFixed(1) + ' km' : loc.maxDriftM + 'm'));
          if (loc.checksTotal) bits.push(`kiểm tra vị trí ${loc.checksDone}/${loc.checksTotal}` + (loc.checksMissed ? `, lỡ ${loc.checksMissed}` : '') + (loc.checksDue ? `, đang chờ ${loc.checksDue}` : ''));
          if (loc.gpsOffSince) bits.push('mất tín hiệu từ ' + loc.gpsOffSince);
          if (loc.ipChanged) bits.push('đổi mạng trong ca');
          locLines.push(bits.join(' · '));
        }
        const errLines = [];
        if (!inHm && outHm) errLines.push('Có giờ ra nhưng thiếu giờ vào ca.');
        for (const e of evs) if (e.verdict === 'fail')
          errLines.push(`Bằng chứng ${e.action === 'in' ? 'vào' : e.action === 'out' ? 'ra' : 'chấm'} ${e.hm || ''} không đạt: ${e.detail || ''}`.trim());
        for (const f of flags) {
          const st = f.status === 'open' ? 'Chờ xử lí' : f.status === 'approved' ? 'Đã duyệt' : f.status || '';
          errLines.push(`${f.label || f.type || 'Cờ chấm công'}${st ? ' (' + st + ')' : ''}: ${f.evidence || ''}`.trim());
        }
        for (const d of (Array.isArray(r.deletedPunches) ? r.deletedPunches : []))
          errLines.push(`Admin đã xóa lượt ${d.action === 'in' ? 'vào' : 'ra'} ${d.hm || ''}${d.reason ? ': ' + d.reason : ''}`);
        return {
          name: r.name, boPhan: s.boPhan || '', dept: s.dept || '', role: s.role || '',
          mode: modeInfo.mode, reg,
          shiftLabel: modeInfo.mode === 'off' ? 'OFF' : reg === 'P' ? 'Nghỉ phép' : reg === 'Đ' ? 'Nghỉ đột xuất' : (shift ? shift.label : ''),
          in: inHm, out: outHm, status, elapsedMin, workMin,
          location: locLines.join('\n'), locLines,
          error: errLines.join('\n'), errLines,
          openFlags: flags.filter(f => f.status === 'open').length,
          evidence: evs.map(e => ({ action: e.action, hm: e.hm || '', verdict: e.verdict || '', detail: e.detail || '', deviceLabel: e.deviceLabel || '', deviceStatus: e.deviceStatus || '' })),
          flags: flags.map(f => ({ type: f.type || '', label: f.label || '', status: f.status || '', evidence: f.evidence || '' })),
          locSummary: loc
        };
      })
      .sort((a, b) => {
        const rank = x => x.status === 'working' ? 0 : x.status === 'completed' ? 1 : 2;
        return rank(a) - rank(b)
          || (a.status === 'completed'
            ? String(b.out).localeCompare(String(a.out))
            : String(a.in || a.out).localeCompare(String(b.in || b.out)))
          || a.name.localeCompare(b.name, 'vi');
      });
    return send(res, 200, {
      date: tk, at: `${pNow.hour}:${pNow.minute}`, rows,
      counts: {
        total: rows.length,
        working: rows.filter(r => r.status === 'working').length,
        completed: rows.filter(r => r.status === 'completed').length,
        missingIn: rows.filter(r => r.status === 'missing_in').length,
        openFlags: rows.reduce((n, r) => n + (r.openFlags || 0), 0)
      }
    });
  }


async function hcnsApiAttAdminHistoryGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attEvidence, attFlags, attModeOf, attPenaltyMin, attendanceList, hmToMin, isAdmin, parseDateKey, send, state, todayKey } = deps;
    /* June 27/12/2026: lịch sử chấm công từng nhân viên toàn công
       ty chỉ Admin tra được. Một nhân viên + một tháng mỗi lượt,
       tối đa 31 dòng, không kéo toàn bộ lịch sử. */
    if (!isAdmin(user))
      return send(res, 403, { error: 'Lịch sử chấm công toàn công ty chỉ Admin xem được.' });
    const name = String(url.searchParams.get('name') || '').trim();
    const qDept = String(url.searchParams.get('dept') || '').trim();
    const tk = todayKey();
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(url.searchParams.get('month') || '')
      ? url.searchParams.get('month') : tk.slice(0, 7);
    if (!name) return send(res, 400, { error: 'Hãy chọn nhân viên để tra lịch sử chấm công.' });
    const target = (state.staff || []).find(s => s.name === name
      && (!qDept || s.dept === qDept));
    if (!target) return send(res, 404, { error: 'Không tìm thấy nhân viên này.' });
    if (['admin', 'giamdoc', 'ship'].includes(target.dept))
      return send(res, 400, { error: 'Tài khoản này không chấm công vào/ra ca.' });
    const hmOf = v => {
      const m = String(v || '').match(/(\d{1,2}):(\d{2})/);
      return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
    };
    const flagsByDate = new Map();
    for (const f of attFlags()) {
      if (!f || f.name !== name || f.status === 'cancelled'
          || !String(f.date || '').startsWith(month)) continue;
      if (!flagsByDate.has(f.date)) flagsByDate.set(f.date, []);
      flagsByDate.get(f.date).push(f);
    }
    const evByDate = new Map();
    for (const e of attEvidence()) {
      if (!e || e.name !== name || e.deletedAt
          || !String(e.date || '').startsWith(month)) continue;
      if (!evByDate.has(e.date)) evByDate.set(e.date, []);
      evByDate.get(e.date).push(e);
    }
    const rows = attendanceList()
      .filter(r => r && r.name === name && parseDateKey(r.date)
        && String(parseDateKey(r.date)).startsWith(month))
      .map(r => {
        const date = parseDateKey(r.date);
        const inHm = hmOf(r.in), outHm = hmOf(r.out);
        const rawMin = inHm && outHm ? Math.max(0, hmToMin(outHm) - hmToMin(inHm)) : 0;
        const workMin = rawMin ? Math.max(0, rawMin - attPenaltyMin(name, date, rawMin)) : 0;
        const modeInfo = attModeOf(name, date);
        const flags = flagsByDate.get(date) || [];
        const evs = (evByDate.get(date) || []).slice()
          .sort((a, b) => String(a.hm || '').localeCompare(String(b.hm || '')));
        const errLines = [];
        if (!inHm && outHm) errLines.push('Có giờ ra nhưng thiếu giờ vào ca.');
        if (inHm && !outHm && date < tk) errLines.push('Thiếu giờ ra ca.');
        for (const e of evs) if (e.verdict === 'fail')
          errLines.push(`Bằng chứng ${e.action === 'in' ? 'vào' : e.action === 'out' ? 'ra' : 'chấm'} ${e.hm || ''} không đạt: ${e.detail || ''}`.trim());
        for (const f of flags)
          errLines.push(`${f.label || f.type || 'Cờ chấm công'}${f.status === 'open' ? ' (Chờ xử lí)' : f.status === 'approved' ? ' (Đã duyệt)' : ''}: ${f.evidence || ''}`.trim());
        for (const d of (Array.isArray(r.deletedPunches) ? r.deletedPunches : []))
          errLines.push(`Admin đã xóa lượt ${d.action === 'in' ? 'vào' : 'ra'} ${d.hm || ''}${d.reason ? ': ' + d.reason : ''}`);
        return {
          date, mode: modeInfo.mode, in: inHm, out: outHm, workMin,
          status: inHm && outHm ? 'Đã ra ca' : inHm ? (date === tk ? 'Đang làm' : 'Thiếu giờ ra') : outHm ? 'Thiếu giờ vào' : 'Chưa vào ca',
          error: errLines.join('\n'), errLines,
          evidence: evs.map(e => ({ action: e.action, hm: e.hm || '', verdict: e.verdict || '', detail: e.detail || '', deviceLabel: e.deviceLabel || '', deviceStatus: e.deviceStatus || '' }))
        };
      })
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, 31);
    return send(res, 200, {
      employee: { name: target.name, dept: target.dept, boPhan: target.boPhan || '', role: target.role || '' },
      month, rows,
      totals: {
        days: rows.filter(r => r.in || r.out).length,
        completed: rows.filter(r => r.in && r.out).length,
        workMin: rows.reduce((n, r) => n + (r.workMin || 0), 0),
        errorDays: rows.filter(r => r.error).length
      }
    });
  }

async function hcnsApiAttLocStatusGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attLocStatusFor, attLocSweepChecks, send } = deps;

    await attLocSweepChecks().catch(() => {});
    return send(res, 200, attLocStatusFor(user));
  }

async function hcnsApiAttLocCheckNowPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attLocCfg, attLocChecks, attLocSession, attNotify, attSaveList, attUid, audit, canSuperviseWorkDeptU, isAdmin, nowFull, nowParts, readBody, send, state, todayKey } = deps;

    const b = await readBody(req);
    const name = String(b.name || '').trim();
    const tk = todayKey();
    const target = state.staff.find(x => x.active && x.name === name);
    if (!target || isAdmin(target)) return send(res, 400, { error: 'Không tìm thấy nhân viên ' + (name || '(trống)') + ' để hỏi vị trí.' });
    if (!canSuperviseWorkDeptU(user, target.dept))
      return send(res, 403, { error: 'Chỉ quản lí/giám sát đúng bộ phận, Admin hoặc Giám đốc mới hỏi vị trí được.' });
    const sess = attLocSession(name, tk);
    if (!sess.active) {
      const why = sess.mode === 'off' ? name + ' đang OFF hôm nay — không hỏi vị trí được.'
        : sess.mode !== 'online' ? name + ' đang làm tại công ty hôm nay — chỉ hỏi vị trí nhân viên online đang trong ca.'
        : (sess.rec && sess.rec.in && sess.rec.out) ? name + ' đã chấm ra ca — không hỏi vị trí được nữa.'
        : name + ' chưa chấm vào ca online — chưa hỏi vị trí được.';
      return send(res, 400, { error: why });
    }
    const cfg = attLocCfg();
    const list = attLocChecks();
    /* Đang có yêu cầu chờ phản hồi thì nhắc lại đúng yêu cầu đó, không
       tạo thêm để Sale bấm một lần là xong, không sinh cờ lỡ oan. */
    let chk = list.find(x => x.name === name && x.date === tk && x.status === 'due') || null;
    const alreadyWaiting = !!chk;
    if (!chk) {
      const pp = nowParts();
      chk = { id: attUid('lc'), name, date: tk, manual: true, askedBy: user.name,
        askedHm: `${pp.hour}:${pp.minute}`, status: 'due', dueMs: Date.now(),
        createdAt: nowFull(), notifiedAt: nowFull(), doneAt: '', doneHm: '', doneDriftM: null, missedAt: '' };
      list.push(chk);
      await attSaveList('att_loc_checks', list.slice(-2000));
    }
    await attNotify([name], user.name, `Quản trị hỏi vị trí ngay: bấm Xác nhận vị trí trong app trong ${cfg.checkTimeoutMin} phút.`);
    audit(req, user, 'Chấm công — hỏi vị trí ngay', name + (alreadyWaiting ? ' (nhắc lại yêu cầu đang chờ)' : ''));
    return send(res, 200, { ok: true, alreadyWaiting, check: { id: chk.id, status: chk.status, askedHm: chk.askedHm || '', askedBy: chk.askedBy || user.name, timeoutMin: cfg.checkTimeoutMin } });
  }

async function hcnsApiAttLocPingPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { addDaysKey, attCfg, attCreateFlag, attDeviceStatus, attHaversineM, attLocCfg, attLocChecks, attLocPoints, attLocSession, attLocStatusFor, attSaveList, attUid, enforceDevicePolicy, isSaleWorkerU, nowFull, nowParts, readBody, send, todayKey, trustedClientIp } = deps;

    if (!isSaleWorkerU(user)) return send(res, 403, { error: 'Chỉ Sale trong ca online mới ghi vị trí được.' });
    const b = await readBody(req);
    const tk = todayKey();
    const sess = attLocSession(user.name, tk);
    if (!sess.active) return send(res, 409, { error: 'Không trong ca online đã chấm vào — app không ghi vị trí.' });
    const cfg = attLocCfg();
    const geo = (b && b.geo) || {};
    const lat = Number(geo.lat), lng = Number(geo.lng);
    const hasGeo = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
    const geoStatus = hasGeo ? 'granted' : (['denied', 'unavailable', 'unsupported', 'timeout'].includes(geo.status) ? geo.status : 'unavailable');
    const ip = trustedClientIp(req);
    const deviceId = String((b && b.deviceId) || '');
    const deviceGate = await enforceDevicePolicy(user, deviceId, req.headers['user-agent'] || '', trustedClientIp(req));
    if (!deviceGate.ok) return send(res, 403, { error: deviceGate.error, code: deviceGate.code || 'DEVICE_BLOCKED', deviceKind: deviceGate.kind });
    const dev = attDeviceStatus(user, deviceId);
    const base = sess.baseEv && sess.baseEv.lat != null ? sess.baseEv : null;
    const driftM = hasGeo && base ? attHaversineM(lat, lng, base.lat, base.lng) : null;
    const pp = nowParts();
    const pt = {
      id: attUid('lp'), name: user.name, date: tk, at: nowFull(), ms: Date.now(),
      hm: `${pp.hour}:${pp.minute}`, lat: hasGeo ? lat : null, lng: hasGeo ? lng : null,
      acc: Number(geo.acc) || null, geoStatus, driftM, ip,
      deviceId, deviceStatus: dev.status, deviceLabel: dev.label,
      kind: b.kind === 'check' ? 'check' : 'auto'
    };
    let pts = attLocPoints();
    pts.push(pt);
    pts = pts.filter(x => String(x.date) >= addDaysKey(tk, -60)).slice(-20000);
    await attSaveList('att_loc_points', pts);
    /* Xác nhận kiểm tra ngẫu nhiên (một chạm). */
    let checkDone = false;
    if (b.checkId) {
      const list = attLocChecks();
      const chk = list.find(x => x.id === b.checkId && x.name === user.name && x.date === tk && x.status === 'due');
      if (chk) { chk.status = 'done'; chk.doneAt = nowFull(); chk.doneHm = pt.hm; chk.doneDriftM = driftM; chk.doneGeoStatus = geoStatus; checkDone = true; await attSaveList('att_loc_checks', list); }
    }
    /* Cờ bằng chứng — chờ duyệt, không phạt tự động. */
    if (driftM != null && driftM > cfg.driftM) {
      await attCreateFlag({ type: 'loc_drift', name: user.name, date: tk, mode: 'online',
        evidence: `Vị trí lúc ${pt.hm} lệch ${driftM >= 1000 ? (driftM / 1000).toFixed(1) + ' km' : driftM + 'm'} so với điểm chấm vào ${base.hm || ''} (ngưỡng ${cfg.driftM}m).`,
        uniq: 'loc_drift|' + user.name + '|' + tk });
    }
    if (!hasGeo) {
      await attCreateFlag({ type: 'loc_off', name: user.name, date: tk, mode: 'online',
        evidence: `Không lấy được vị trí lúc ${pt.hm} trong ca online (${geoStatus === 'denied' ? 'bị từ chối quyền vị trí' : geoStatus}).`,
        uniq: 'loc_off|' + user.name + '|' + tk });
    }
    if (sess.baseEv && sess.baseEv.ip && ip && ip !== sess.baseEv.ip) {
      await attCreateFlag({ type: 'net_change', name: user.name, date: tk, mode: 'online',
        evidence: `Địa chỉ mạng lúc chấm vào ${sess.baseEv.ip}, lúc ${pt.hm} đổi thành ${ip} trong ca online.`,
        uniq: 'net_change|' + user.name + '|' + tk });
    }
    /* v158: thiết bị thứ hai đã bị chặn ở cổng thiết bị, không sinh
       cờ chờ duyệt/thiết bị chưa duyệt nữa. */
    if (hasGeo) {
      const others = pts.filter(x => x.name !== user.name && x.date === tk && x.lat != null
        && Math.abs((x.ms || 0) - pt.ms) <= attCfg().sameLocMin * 60000
        && attHaversineM(lat, lng, x.lat, x.lng) <= attCfg().sameLocM);
      for (const o of others) {
        const pair = [user.name, o.name].sort().join('+');
        for (const nm of [user.name, o.name]) {
          await attCreateFlag({ type: 'same_location', name: nm, date: tk, mode: 'online',
            evidence: `${user.name} và ${o.name} cùng một vị trí trong ca online lúc ${pt.hm} (trong ${attCfg().sameLocM}m, sát thời gian), nghi chấm hộ/làm hộ.`,
            uniq: 'same_location|' + pair + '|' + tk + '|' + nm });
        }
      }
    }
    return send(res, 200, { ok: true, checkDone, locStatus: attLocStatusFor(user) });
  }

async function hcnsApiAttBoardGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { LEGACY_BACKGROUND, WORK_SCHEDULE_DEPTS, attAutoRecordRestModes, attCfg, attCompanyReady, attEvidence, attExpirePendingModes, attFlags, attLocSummary, attLocSweepChecks, attMakeups, attModeActive, attModeOf, attModes, attOnlineDaysInMonth, attPenaltyMin, attSaveList, attShiftFor, attSweep, attendanceList, canSeeAllWorkU, canSuperviseWorkDeptU, defaultWorkDeptU, deviceExemptDept, deviceExtras, ensureDevicePolicyMigration, hmToMin, isAdmin, parseScheduleRegs, saleScheduleList, send, state, todayKey, workDeptLabel, workDeptOfU, workStaffList } = deps;

    const qDept = String(url.searchParams.get('dept') || '').trim();
    const dept = qDept || (isAdmin(user) ? 'all' : workDeptOfU(user));
    if (dept !== 'all' && !WORK_SCHEDULE_DEPTS.includes(dept))
      return send(res, 400, { error: 'Bộ phận không hợp lệ.' });
    if (!(isAdmin(user) || (dept !== 'all' && dept === workDeptOfU(user) && canSuperviseWorkDeptU(user, dept))))
      return send(res, 403, { error: dept === 'all' ? 'Chấm công toàn công ty chỉ Admin xem được.' : 'Chỉ quản lí/giám sát đúng bộ phận mình mới xem bảng giám sát chấm công được.' });
    const boardStaff = workStaffList(dept);
    const boardNames = new Set(boardStaff.map(x => x.name));
    await ensureDevicePolicyMigration(true);
    if (LEGACY_BACKGROUND) await attSweep(false); /* v85 một nhà nền */
    await attLocSweepChecks(true).catch(() => {}); /* v3.25: quá hạn hỏi vị trí thành cờ ngay khi Admin mở bảng */
    const cfg = attCfg();
    const tk = todayKey();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('date') || '') ? url.searchParams.get('date') : tk;
    const month = date.slice(0, 7);
    const attMap = new Map(attendanceList().map(r => [r.name + '|' + r.date, r]));
    const evs = attEvidence().filter(e => e.date === date && !e.deletedAt);
    /* v3.09: cờ đọc MỘT lần rồi gom theo người (trước đây mỗi dòng Sale
       lại phân tích JSON toàn bộ att_flags). */
    const allFlags = attFlags();
    const openFlagCount = new Map(), openFlagOtherCount = new Map();
    for (const f of allFlags) if (f.status === 'open') {
      const m = f.date === date ? openFlagCount : openFlagOtherCount;
      m.set(f.name, (m.get(f.name) || 0) + 1);
    }
    const evByName = new Map();
    for (const e of evs) { if (!evByName.has(e.name)) evByName.set(e.name, []); evByName.get(e.name).push(e); }
    const scheduleRegs = parseScheduleRegs(saleScheduleList());
    const flagsByNameDate = new Map();
    for (const f of allFlags) {
      if (f.date !== date) continue;
      if (!flagsByNameDate.has(f.name)) flagsByNameDate.set(f.name, []);
      flagsByNameDate.get(f.name).push({
        id: f.id, name: f.name || '', date: f.date || '', type: f.type || '', label: f.label || '', status: f.status || '', evidence: f.evidence || '',
        errorCode: f.errorCode || '', fine: Number(f.fine) || 0, points: Number(f.points) || 0,
        deductFullDay: !!f.deductFullDay, deductMin: Number(f.deductMin) || 0,
        createdAt: f.createdAt || '', explainByMs: f.explainByMs || 0,
        explainText: f.explainText || '', explainAt: f.explainAt || '', decidedBy: f.decidedBy || '',
        decidedAt: f.decidedAt || '', decideReason: f.decideReason || '', seenAt: f.seenAt || ''
      });
    }
    /* v3.48 (June 14/12/2026): mọi Sale đều có hình thức mặc định
       (chưa Admin chỉnh thì Tại công ty), nên mặc định là đăng ký nền
       và người đó hiện trên Giám sát cả ngày chưa đăng ký riêng.
       Đăng ký ngày/OFF vẫn thắng mặc định; người đã chấm/bằng chứng/cờ
       vẫn luôn hiện như v3.47. */
    const visibleNames = new Set(boardStaff.map(s => s.name));
    for (const [k] of scheduleRegs) { const [nm, dt] = k.split('|'); if (dt === date) visibleNames.add(nm); }
    for (const r of attModes()) {
      if (!r || r.date !== date || !attModeActive(r)) continue;
      if (r.status === 'approved' || (r.status === 'pending' && date >= tk)) visibleNames.add(r.name);
    }
    for (const r of attMap.values()) if (r && r.date === date && (r.in || r.out)) visibleNames.add(r.name);
    for (const e of evs) if (e && e.name) visibleNames.add(e.name);
    for (const nm of flagsByNameDate.keys()) visibleNames.add(nm);
    const rows = boardStaff.filter(s => visibleNames.has(s.name)).map(s => { /* phạm vi bộ phận theo quyền giám sát; mặc định là đăng ký nền, đã chấm luôn hiện */
      const rec = attMap.get(s.name + '|' + date) || null;
      const myEv = evByName.get(s.name) || [];
      const mode = attModeOf(s.name, date);
      const reg = scheduleRegs.get(s.name + '|' + date) || '';
      const shift = mode.mode === 'off' ? null : attShiftFor(cfg, s.name, reg);
      const inHm = rec ? rec.in || '' : '', outHm = rec ? rec.out || '' : '';
      const rawMin = inHm && outHm ? Math.max(0, hmToMin(outHm) - hmToMin(inHm)) : 0;
      const workMin = rawMin ? Math.max(0, rawMin - attPenaltyMin(s.name, date, rawMin)) : 0;
      const myFlags = flagsByNameDate.get(s.name) || [];
      const openDateFlags = myFlags.filter(f => f.status === 'open').length;
      const evidenceFail = myEv.some(e => e.verdict === 'fail');
      const historyStatus = (openDateFlags || evidenceFail || (inHm && !outHm && date < tk) || (!inHm && mode.mode !== 'off' && reg !== 'P' && reg !== 'Đ' && date <= tk)) ? 'pending' : 'confirmed';
      return {
        name: s.name, dept: s.dept, boPhan: s.boPhan || '', staffCode: s.row ? String(s.row).padStart(4, '0') : '', mode, reg,
        shiftLabel: mode.mode === 'off' ? 'OFF' : reg === 'P' ? 'Nghỉ phép' : reg === 'Đ' ? 'Nghỉ đột xuất' : (shift ? shift.label : '—'),
        in: inHm, out: outHm, workMin,
        evidence: myEv.map(e => ({ id: e.id, action: e.action, hm: e.hm || '', verdict: e.verdict, detail: e.detail })),
        flags: myFlags, historyStatus,
        openFlags: openFlagCount.get(s.name) || 0, openFlagsOther: openFlagOtherCount.get(s.name) || 0,
        loc: attLocSummary(s.name, date), /* v3.23: lệch xa/tắt GPS/điểm cuối/kiểm tra ngẫu nhiên */
        onlineDays: attOnlineDaysInMonth(s.name, month)
      };
    });
    /* .89: chờ duyệt qua ngày tự hết hiệu lực, rời hàng chờ. */
    { const ml = attModes(); const ch = attExpirePendingModes(ml) + attAutoRecordRestModes(ml); if (ch) await attSaveList('att_modes', ml); }
    await attLocSweepChecks(); /* v3.23: kiểm tra vị trí ngẫu nhiên + mất tín hiệu */
    return send(res, 200, {
      date, dept, deptLabel: workDeptLabel(dept),
      depts: WORK_SCHEDULE_DEPTS.filter(d => canSuperviseWorkDeptU(user, d))
        .map(d => ({ key: d, label: workDeptLabel(d) })),
      canSeeAll: canSeeAllWorkU(user),
      applyFrom: cfg.applyFrom, companyReady: attCompanyReady(cfg), canAdminEdit: isAdmin(user),
      company: { lat: cfg.company.lat, lng: cfg.company.lng, radiusM: cfg.company.radiusM, ips: cfg.company.ips, candidates: cfg.company.candidates.filter(c => c.status === 'temp'), capturedAt: cfg.company.capturedAt, capturedBy: cfg.company.capturedBy },
      rows,
      pendingModes: attModes().filter(r => r.status === 'pending' && String(r.date) >= tk && boardNames.has(r.name)).sort((a, b) => String(a.date).localeCompare(String(b.date))),
      openFlags: allFlags.filter(f => f.status === 'open' && boardNames.has(f.name)).reverse(),
      pendingMakeups: attMakeups().filter(m => m.status === 'pending' && boardNames.has(m.name)),
      pendingDevices: [],
      blockedDevices: (deviceExtras().blocked || []).filter(d => { const st = state.staff.find(x => x.id === d.staffId); return st && boardNames.has(st.name) && !deviceExemptDept(st); })
    });
  }

async function hcnsApiAttReportGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WORK_SCHEDULE_DEPTS, attAttitudeOf, attFlags, attModes, canSuperviseWorkDeptU, defaultWorkDeptU, isAdmin, saleErrorsAll, saleOtList, saleWorkTotals, send, todayKey, workDeptLabel, workDeptOfU, workStaffList } = deps;

    const qDept = String(url.searchParams.get('dept') || '').trim();
    const dept = qDept || (isAdmin(user) ? 'all' : workDeptOfU(user));
    if ((dept !== 'all' && !WORK_SCHEDULE_DEPTS.includes(dept))
        || !(isAdmin(user) || (dept !== 'all' && dept === workDeptOfU(user) && canSuperviseWorkDeptU(user, dept))))
      return send(res, 403, { error: dept === 'all' ? 'Chấm công toàn công ty chỉ Admin xem được.' : 'Chỉ quản lí/giám sát đúng bộ phận mình mới xuất báo cáo chấm công được.' });
    const month = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : todayKey().slice(0, 7);
    const totals = saleWorkTotals(month);
    const rows = workStaffList(dept).map(s => {
      const t = totals.get(s.name) || { workDays: 0, actualMin: 0 };
      const flags = attFlags().filter(f => f.name === s.name && String(f.date).startsWith(month));
      const approved = flags.filter(f => f.status === 'approved');
      const fines = saleErrorsAll().filter(e => e.name === s.name && String(e.date || '').startsWith(month)).reduce((a, e) => a + (Number(e.fine) || 0), 0);
      const otApproved = saleOtList().filter(o => o.name === s.name && o.status === 'approved' && String(o.date).startsWith(month)).reduce((a, o) => a + (Number(o.hours) || 0), 0);
      const modes = attModes().filter(r => r.name === s.name && r.status === 'approved' && String(r.date).startsWith(month));
      return {
        name: s.name, dept: s.dept, boPhan: s.boPhan || '', workDays: t.workDays, hours: Math.round(t.actualMin / 6) / 10,
        onlineDays: new Set(modes.filter(r => r.mode === 'online').map(r => r.date)).size,
        officeDays: new Set(modes.filter(r => r.mode === 'office').map(r => r.date)).size,
        offDays: new Set(modes.filter(r => r.mode === 'off').map(r => r.date)).size,
        flagsOpen: flags.filter(f => f.status === 'open').length, flagsApproved: approved.length,
        fines, otApproved, attitude: attAttitudeOf(s.name, month).total
      };
    });
    if (url.searchParams.get('format') === 'csv') {
      const head = 'Nhân viên,Ngày công,Giờ tính công,Ngày online,Ngày tại công ty,Ngày OFF,Cờ đang mở,Cờ đã duyệt,Tổng phạt (đ),OT đã duyệt (giờ),Điểm thái độ';
      const body = [head, ...rows.map(r => [r.name, r.workDays, r.hours, r.onlineDays, r.officeDays, r.offDays, r.flagsOpen, r.flagsApproved, r.fines, r.otApproved, r.attitude].join(','))].join('\n');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="cham-cong-${month}.csv"` });
      return res.end('﻿' + body);
    }
    return send(res, 200, { month, dept, deptLabel: workDeptLabel(dept), rows });
  }

async function hcnsApiAttFlagExplainPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attFlagPubForStaff, attFlags, attFmtD, attIsManager, attManagerNames, attNotify, attSaveList, audit, nowFull, readBody, send } = deps;

    const b = await readBody(req);
    const list = attFlags();
    const f = list.find(x => x.id === b.id);
    if (!f) return send(res, 404, { error: 'Không tìm thấy cờ.' });
    if (f.name !== user.name) return send(res, 403, { error: 'Chỉ giải trình cờ của chính mình.' });
    if (f.status !== 'open') return send(res, 400, { error: 'Cờ này đã được duyệt, không giải trình thêm được.' });
    if (!String(b.text || '').trim()) return send(res, 400, { error: 'Chưa nhập nội dung giải trình.' });
    f.explainText = String(b.text).trim(); f.explainAt = nowFull();
    await attSaveList('att_flags', list);
    audit(req, user, 'Chấm công — giải trình cờ', `${f.label} · ${f.date}`);
    await attNotify(attManagerNames(), user.name, `${user.name} đã giải trình cờ "${f.label}" ngày ${attFmtD(f.date)}: ${f.explainText}`);
    return send(res, 200, { ok: true, flag: attIsManager(user) ? f : attFlagPubForStaff(f) });
  }

async function hcnsApiAttFlagSeenPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attFlagPubForStaff, attFlags, attIsManager, attSaveList, nowFull, readBody, send } = deps;

    const b = await readBody(req);
    const list = attFlags();
    const f = list.find(x => x.id === b.id);
    if (!f) return send(res, 404, { error: 'Không tìm thấy cờ.' });
    if (f.name !== user.name) return send(res, 403, { error: 'Chỉ xác nhận cờ của chính mình.' });
    if (!f.seenAt) { f.seenAt = nowFull(); await attSaveList('att_flags', list); }
    return send(res, 200, { ok: true, flag: attIsManager(user) ? f : attFlagPubForStaff(f) });
  }

async function hcnsApiAttFlagDecidePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attFlagLabelForStaff, attFlags, attFmtD, attMoney, attNotify, attReconcileDeductions, attSaveList, audit, canSuperviseWorkDeptU, nowFull, nowText, readBody, saleErrorsAll, saveSaleErrorsAll, send, state } = deps;

    const b = await readBody(req);
    const list = attFlags();
    const f = list.find(x => x.id === b.id);
    if (!f) return send(res, 404, { error: 'Không tìm thấy cờ.' });
    const flagTarget = state.staff.find(x => x.active && x.name === f.name);
    if (!canSuperviseWorkDeptU(user, flagTarget ? flagTarget.dept : 'sale'))
      return send(res, 403, { error: 'Chỉ quản lí/giám sát đúng bộ phận, Admin hoặc Giám đốc mới duyệt cờ được.' });
    if (f.name === user.name) return send(res, 403, { error: 'Không tự duyệt cờ của chính mình.' });
    if (!String(b.reason || '').trim()) return send(res, 400, { error: 'Duyệt cờ bắt buộc ghi lí do.' });
    const decision = ['keep', 'reduce', 'cancel'].includes(b.decision) ? b.decision : '';
    if (!decision) return send(res, 400, { error: 'Quyết định không hợp lệ (keep / reduce / cancel).' });
    const wasApproved = f.status === 'approved';
    f.decision = decision; f.decidedBy = user.name; f.decidedAt = nowFull(); f.decidedMs = Date.now(); f.decideReason = String(b.reason).trim(); f.seenAt = '';
    if (decision === 'cancel') {
      f.status = 'cancelled'; f.finalFine = 0; f.finalPoints = 0;
      if (f.errorId) {
        const errs = saleErrorsAll().filter(e => String(e.id) !== String(f.errorId));
        try { await saveSaleErrorsAll(errs, { allowShrink: 1, allowEmpty: errs.length === 0, allowDropKeys: [String(f.errorId)] }); } catch (e) { console.error('Hủy dòng lỗi của cờ lỗi:', e.message); }
        f.errorId = '';
      }
    } else {
      f.status = 'approved';
      f.finalFine = decision === 'reduce' && b.fine != null ? Math.max(0, Number(b.fine) || 0) : (Number(f.fine) || 0);
      f.finalPoints = decision === 'reduce' && b.points != null ? Math.max(0, Number(b.points) || 0) : (Number(f.points) || 0);
      if (decision === 'reduce' && b.deductFullDay != null) f.deductFullDay = !!b.deductFullDay;
      if (!f.errorId && (f.finalFine > 0 || f.errorCode)) {
        const target = state.staff.find(x => x.active && x.name === f.name);
        const rec = {
          id: 'e' + Date.now(), date: f.date, name: f.name, dept: target ? target.boPhan : 'Sale',
          code: f.errorCode, reason: `Cờ chấm công đã duyệt: ${f.label}. Bằng chứng: ${f.evidence} Hồ sơ cờ: ${f.id}. Lí do duyệt: ${f.decideReason}`,
          checker: user.name, fine: f.finalFine, at: nowText(), paid: false, flagId: f.id
        };
        await saveSaleErrorsAll([...saleErrorsAll(), rec]);
        f.errorId = rec.id;
        await attNotify([f.name], user.name, `Bạn bị ghi lỗi ${rec.code} (${attFlagLabelForStaff(f)}) ngày ${attFmtD(f.date)}. Tiền phạt: ${attMoney(rec.fine)}. Người kiểm: ${user.name}.`);
      }
    }
    await attSaveList('att_flags', list);
    audit(req, user, 'Chấm công — duyệt cờ', `${f.name} · ${f.label} · ${f.date} · ${decision} · ${f.decideReason}`);
    await attNotify([f.name], user.name,
      decision === 'cancel'
        ? `Việc chấm công ngày ${attFmtD(f.date)} của bạn đã được HỦY xử lí bởi ${user.name}. Lí do: ${f.decideReason}. Không phạt, giờ công giữ nguyên${wasApproved ? ', khoản phạt/điểm đã ghi sẽ được hoàn' : ''}. Vào màn Lịch làm việc → Cờ của tôi để xác nhận đã xem.`
        : `Việc chấm công ngày ${attFmtD(f.date)} của bạn đã được duyệt ${decision === 'reduce' ? 'GIẢM MỨC' : 'GIỮ NGUYÊN PHẠT'} bởi ${user.name}. Phạt cuối cùng: ${[f.deductFullDay ? 'không tính giờ ngày đó' : '', f.finalFine ? attMoney(f.finalFine) : '', f.finalPoints ? `trừ ${f.finalPoints} điểm thái độ mục 1` : ''].filter(Boolean).join(', ') || 'chỉ cảnh báo'}. Lí do duyệt: ${f.decideReason}. Vào màn Lịch làm việc → Cờ của tôi để xác nhận đã xem.`);
    await attReconcileDeductions(f.name, f.date.slice(0, 7));
    return send(res, 200, { ok: true, flag: f });
  }

async function hcnsApiAttMakeupPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { send } = deps;

    /* v3.141226.51 (June chốt bỏ Xin chấm bù): không nhận yêu cầu mới
       nữa, kể cả gọi thẳng API. Dữ liệu/hàng chờ cũ giữ nguyên để
       Admin/Giám sát đối soát và duyệt/từ chối qua /decide như cũ. */
    return send(res, 403, { error: 'Tính năng xin chấm bù đã bỏ. Liên hệ quản lí nếu cần đối soát giờ công.' });
  }

async function hcnsApiAttMakeupDecidePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attEvidence, attFlags, attFmtD, attMakeups, attModeOf, attNotify, attSaveList, attUid, attendanceList, attendanceSave, audit, canSuperviseWorkDeptU, nowFull, readBody, send, state } = deps;

    const b = await readBody(req);
    const list = attMakeups();
    const m = list.find(x => x.id === b.id);
    if (!m) return send(res, 404, { error: 'Không tìm thấy xin chấm bù.' });
    const makeupTarget = state.staff.find(x => x.active && x.name === m.name);
    if (!canSuperviseWorkDeptU(user, makeupTarget ? makeupTarget.dept : 'sale'))
      return send(res, 403, { error: 'Chỉ quản lí/giám sát đúng bộ phận, Admin hoặc Giám đốc mới duyệt chấm bù được.' });
    if (m.status !== 'pending') return send(res, 400, { error: 'Xin chấm bù này đã được xử lí.' });
    if (m.name === user.name) return send(res, 403, { error: 'Không tự duyệt chấm bù của chính mình.' });
    const decision = b.decision === 'approved' ? 'approved' : 'rejected';
    m.status = decision; m.decidedBy = user.name; m.decidedAt = nowFull(); m.decideReason = String(b.reason || '');
    await attSaveList('att_makeups', list);
    if (decision === 'approved') {
      const all = attendanceList();
      let rec = all.find(r => r.name === m.name && r.date === m.date);
      const target = state.staff.find(x => x.active && x.name === m.name);
      if (!rec) { rec = { id: 'a' + Date.now(), name: m.name, boPhan: target ? target.boPhan : 'Sale', dept: target ? target.dept : 'sale', date: m.date, in: '', out: '', inAt: '', outAt: '' }; all.push(rec); }
      if (m.in && !rec.in) { rec.in = m.in; rec.inAt = m.date + ' ' + m.in + ':00'; }
      if (m.out && !rec.out) { rec.out = m.out; rec.outAt = m.date + ' ' + m.out + ':00'; }
      rec.makeup = true;
      await attendanceSave(all);
      const evs = attEvidence();
      evs.push({ id: attUid('ev'), name: m.name, date: m.date, action: 'makeup', at: nowFull(), mode: attModeOf(m.name, m.date).mode, verdict: 'makeup', detail: `Chấm bù đã duyệt bởi ${user.name} (vào ${m.in || '—'}, ra ${m.out || '—'}). Không có bằng chứng vị trí/mạng/thiết bị tại thời điểm thật. Lí do: ${m.reason}` });
      await attSaveList('att_evidence', evs);
      /* Cờ quên chấm của ngày đó được hủy theo chấm bù đã duyệt */
      const flags = attFlags();
      let flagChanged = false;
      for (const f of flags) {
        if (f.name === m.name && f.date === m.date && f.type === 'missing_punch' && f.status === 'open') {
          f.status = 'cancelled'; f.decision = 'cancel'; f.decidedBy = user.name; f.decidedAt = nowFull(); f.decideReason = 'Đã chấm bù được duyệt'; flagChanged = true;
        }
      }
      if (flagChanged) await attSaveList('att_flags', flags);
    }
    audit(req, user, 'Chấm công — duyệt chấm bù', `${m.name} · ${m.date} · ${decision}`);
    await attNotify([m.name], user.name,
      decision === 'approved'
        ? `Xin chấm bù ngày ${attFmtD(m.date)} của bạn đã được DUYỆT bởi ${user.name}. Giờ công ngày đó được ghi nhận theo giờ đã khai.`
        : `Xin chấm bù ngày ${attFmtD(m.date)} của bạn bị TỪ CHỐI bởi ${user.name}.${m.decideReason ? ' Lí do: ' + m.decideReason : ''} Ngày đó giữ luật thiếu nhấn = 0 giờ.`);
    return send(res, 200, { ok: true, makeup: m });
  }

async function hcnsApiAttAttitudeGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { LEGACY_BACKGROUND, attAttitudeOf, attAttitudePubForStaff, attCfg, attIsManager, attSweep, saleAttitudeList, send, state, todayKey } = deps;

    const month = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : todayKey().slice(0, 7);
    if (LEGACY_BACKGROUND) await attSweep(false); /* v85 một nhà nền */
    const sales = state.staff.filter(s => s.active && s.dept === 'sale');
    const rows = attIsManager(user) ? sales.map(s => attAttitudeOf(s.name, month)) : [attAttitudePubForStaff(attAttitudeOf(user.name, month))];
    const old = {};
    for (const a of saleAttitudeList()) if (a.month === month) old[a.name] = a;
    return send(res, 200, { month, applyFrom: attCfg().applyFrom, rows, oldScores: old, canScore: attIsManager(user) });
  }

async function hcnsApiAttAttitudePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attAttitudeOf, attDeductions, attIsManager, attNotify, attSaveList, attUid, attitude4All, audit, isAdmin, nowFull, readBody, saveAttitude4All, send, state, todayKey } = deps;

    if (!attIsManager(user)) return send(res, 403, { error: 'Chỉ Admin / Giám sát mới chấm thái độ được.' });
    const b = await readBody(req);
    const target = state.staff.find(x => x.active && x.name === String(b.name || '').trim());
    if (!target) return send(res, 400, { error: 'Chưa chọn nhân viên hợp lệ.' });
    const month = /^\d{4}-\d{2}$/.test(String(b.month || '')) ? String(b.month) : todayKey().slice(0, 7);
    const all = attitude4All();
    const key = target.name + '|' + month;
    const rec = all[key] || {};
    if (rec.locked && b.action !== 'unlock') return send(res, 400, { error: 'Điểm thái độ tháng này đã chốt khóa.' });
    if (b.action === 'unlock') {
      if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới mở khóa điểm thái độ được.' });
      rec.locked = false; rec.lockedBy = ''; rec.lockedAt = '';
      all[key] = rec; await saveAttitude4All(all);
      audit(req, user, 'Thái độ — mở khóa tháng', `${target.name} · ${month} · ${String(b.reason || '')}`);
      return send(res, 200, { ok: true, attitude: attAttitudeOf(target.name, month) });
    }
    if (b.action === 'manual-deduct') {
      const item = b.item === 2 ? 2 : 1;
      const points = Math.abs(Number(b.points) || 0);
      if (!points || !String(b.reason || '').trim()) return send(res, 400, { error: 'Khoản trừ ghi nhận tay phải có điểm trừ và bằng chứng/lí do.' });
      const ledger = attDeductions();
      ledger.push({ id: attUid('d'), key: 'manual|' + attUid(''), name: target.name, month, item, points, date: /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || '')) ? String(b.date) : todayKey(), reason: String(b.reason).trim(), source: 'manual', manual: true, void: false, at: nowFull(), voidAt: '' });
      await attSaveList('att_deductions', ledger);
      const att = attAttitudeOf(target.name, month);
      await attNotify([target.name], user.name, `Điểm thái độ mục ${item} bị trừ ${points} điểm do quản lí ghi nhận: ${String(b.reason).trim()}. Điểm mục ${item} hiện tại: ${item === 1 ? att.m1 : att.m2}/5 · Tổng hiện tại: ${att.total}/20.`);
      audit(req, user, 'Thái độ — trừ điểm ghi nhận tay', `${target.name} · ${month} · mục ${item} · -${points} · ${String(b.reason).trim()}`);
      return send(res, 200, { ok: true, attitude: att });
    }
    if (b.action === 'adjust') {
      if (!String(b.reason || '').trim()) return send(res, 400, { error: 'Điều chỉnh ngoại lệ điểm tự động bắt buộc ghi lí do.' });
      if (b.adj1 != null) rec.adj1 = Number(b.adj1) || 0;
      if (b.adj2 != null) rec.adj2 = Number(b.adj2) || 0;
      rec.adjReason = String(b.reason).trim(); rec.by = user.name; rec.at = nowFull();
      all[key] = rec; await saveAttitude4All(all);
      audit(req, user, 'Thái độ — điều chỉnh ngoại lệ', `${target.name} · ${month} · adj1 ${rec.adj1 || 0} adj2 ${rec.adj2 || 0} · ${rec.adjReason}`);
      return send(res, 200, { ok: true, attitude: attAttitudeOf(target.name, month) });
    }
    /* Chấm tay mục 3–4 (+ chốt khóa khi action=lock) */
    const score = v => v == null || v === '' ? null : Math.max(0, Math.min(5, Math.round((Number(v) || 0) * 2) / 2));
    const m3 = score(b.m3), m4 = score(b.m4);
    if (m3 != null) rec.m3 = m3;
    if (m4 != null) rec.m4 = m4;
    if (b.note3 != null) rec.note3 = String(b.note3);
    if (b.note4 != null) rec.note4 = String(b.note4);
    if (rec.m3 != null && rec.m3 < 3 && !String(rec.note3 || '').trim()) return send(res, 400, { error: 'Mục 3 dưới 3 điểm bắt buộc ghi nhận xét lí do.' });
    if (rec.m4 != null && rec.m4 < 3 && !String(rec.note4 || '').trim()) return send(res, 400, { error: 'Mục 4 dưới 3 điểm bắt buộc ghi nhận xét lí do.' });
    rec.by = user.name; rec.at = nowFull();
    if (b.action === 'lock') {
      if (rec.m3 == null || rec.m4 == null) return send(res, 400, { error: 'Chưa chấm đủ mục 3–4, chưa chốt khóa được.' });
      rec.locked = true; rec.lockedBy = user.name; rec.lockedAt = nowFull();
    }
    all[key] = rec; await saveAttitude4All(all);
    const att = attAttitudeOf(target.name, month);
    audit(req, user, b.action === 'lock' ? 'Thái độ — chốt khóa tháng' : 'Thái độ — chấm mục 3–4', `${target.name} · ${month} · tổng ${att.total}/20`);
    if (b.action === 'lock') {
      await attNotify([target.name], user.name,
        `Điểm thái độ tháng ${month.slice(5)}/${month.slice(0, 4)} của bạn đã CHỐT: Mục 1 Tuân thủ quy trình ${att.m1}/5 · Mục 2 Báo cáo ${att.m2}/5 · Mục 3 Thái độ với khách hàng ${att.m3}/5 · Mục 4 Đồng đội, học hỏi & tích cực ${att.m4}/5 · TỔNG ${att.total}/20.${att.note3 ? ' Nhận xét mục 3: ' + att.note3 : ''}${att.note4 ? ' Nhận xét mục 4: ' + att.note4 : ''} Người chốt: ${user.name}.`);
    }
    return send(res, 200, { ok: true, attitude: att });
  }

async function hcnsApiAttDevicesRegisterPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { deviceKindLabel, enforceDevicePolicy, readBody, send, trustedClientIp } = deps;

    const b = await readBody(req);
    const deviceId = String(b.deviceId || '');
    const gate = await enforceDevicePolicy(user, deviceId, req.headers['user-agent'] || '', trustedClientIp(req));
    if (!gate.ok) return send(res, 403, { error: gate.error, code: gate.code || 'DEVICE_BLOCKED', status: 'blocked', kind: gate.kind });
    return send(res, 200, { ok: true, status: gate.status, kind: gate.kind,
      message: gate.status === 'exempt' ? 'Ship nhà được miễn thiết bị chính.'
        : gate.status === 'shared' ? 'Máy dùng chung được phép sử dụng.'
        : gate.status === 'bound' ? `Thiết bị ${deviceKindLabel(gate.kind)} này đã tự gắn làm thiết bị chính.`
        : `Thiết bị ${deviceKindLabel(gate.kind)} này là thiết bị chính của tài khoản.` });
  }

async function hcnsApiAttDevicesGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { accountDevices, attIsManager, canDo, deviceExemptDept, deviceExtras, ensureDevicePolicyMigration, send, state } = deps;

    if (!attIsManager(user) && !canDo(user, 'settings-attendance')) return send(res, 403, { error: 'Chỉ Giám sát / Admin mới xem bảng thiết bị.' });
    await ensureDevicePolicyMigration(true);
    const book = accountDevices();
    const ex = deviceExtras();
    const rows = state.staff.filter(s => s.active).map(s => {
      const rec = book[s.id] || {};
      const devices = [];
      if (!deviceExemptDept(s)) {
        for (const kind of ['pc', 'mobile']) {
          const slot = rec[kind];
          if (slot && slot.deviceId) devices.push({ deviceId: slot.deviceId, kind, status: 'primary', primary: true, firstSeen: slot.firstSeen || '', lastSeen: slot.lastSeen || '', lastIp: slot.lastIp || '', ua: slot.ua || '' });
        }
      }
      return { staffId: s.id, name: s.name, dept: s.boPhan, deptKey: s.dept, deviceExempt: deviceExemptDept(s), devices };
    });
    return send(res, 200, { rows, shared: ex.shared, blockedDevices: [], pendingDevices: [], deviceMax: { pc: 1, mobile: 1 }, deviceExemptDepts: ['ship'] });
  }

async function hcnsApiAttDevicesDecidePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEVICE_ID_RE, accountDevices, attNotify, audit, deviceExemptDept, deviceExtras, deviceKindLabel, devicePrimaryOwner, deviceTypeFromUa, ensureDevicePolicyMigrationInner, invalidateStaffSessions, isAdmin, nowFull, nowVi, queueDeviceBook, readBody, saveAccountDevices, saveDeviceExtras, send, state, upsertBlockedDevice } = deps;

    if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới gỡ hoặc đổi thiết bị chính được.' });
    const b = await readBody(req);
    const action = String(b.action || '');
    const deviceId = String(b.deviceId || '');
    if (!DEVICE_ID_RE.test(deviceId)) return send(res, 400, { error: 'Mã thiết bị không hợp lệ.' });
    const result = await queueDeviceBook(async () => {
      await ensureDevicePolicyMigrationInner(true);
      const ex = deviceExtras();
      const book = accountDevices();
      if (action === 'shared') {
        if (!(ex.shared || []).some(s => s.deviceId === deviceId)) ex.shared.push({ deviceId, label: String(b.label || ''), by: user.name, at: nowFull(), lastSeen: nowVi() });
        ex.pending = [];
        ex.blocked = (ex.blocked || []).filter(x => x.deviceId !== deviceId);
        ex.revoked = (ex.revoked || []).filter(x => x !== deviceId);
        await saveDeviceExtras(ex);
        audit(req, user, 'Thiết bị — đăng ký máy dùng chung', `${deviceId} · ${String(b.label || '')}`);
        return { status: 200, body: { ok: true, action } };
      }
      if (action === 'unshared') {
        ex.shared = (ex.shared || []).filter(s => s.deviceId !== deviceId);
        await saveDeviceExtras(ex);
        audit(req, user, 'Thiết bị — gỡ máy dùng chung', deviceId);
        return { status: 200, body: { ok: true, action } };
      }
      const target = state.staff.find(x => x.id === String(b.staffId || ''));
      if (!target) return { status: 400, body: { error: 'Chưa chọn nhân viên.' } };
      if (deviceExemptDept(target)) return { status: 400, body: { error: `${target.name} thuộc bộ phận được miễn thiết bị chính.` } };
      const rec = (book[target.id] && typeof book[target.id] === 'object') ? book[target.id] : {};
      const blockedRow = (ex.blocked || []).find(x => x.staffId === target.id && x.deviceId === deviceId);
      const kind = blockedRow && blockedRow.kind ? blockedRow.kind
        : (rec.pc && rec.pc.deviceId === deviceId ? 'pc'
          : rec.mobile && rec.mobile.deviceId === deviceId ? 'mobile'
            : deviceTypeFromUa(b.ua || req.headers['user-agent'] || ''));
      const label = deviceKindLabel(kind);
      if (action === 'remove' || action === 'revoke') {
        const slot = rec[kind];
        if (!slot || slot.deviceId !== deviceId) return { status: 409, body: { error: `Thiết bị này không còn là thiết bị ${label} chính của ${target.name}. Hãy tải lại danh sách.` } };
        delete rec[kind];
        book[target.id] = rec;
        await saveAccountDevices(book);
        upsertBlockedDevice(ex, target, deviceId, kind, slot.lastIp || '', slot.ua || '', 'removed');
        if (!(ex.revoked || []).includes(deviceId)) ex.revoked.push(deviceId);
        ex.pending = [];
        await saveDeviceExtras(ex);
        const killed = await invalidateStaffSessions(target.id);
        audit(req, user, 'Thiết bị — gỡ thiết bị chính', `${target.name} · ${label} · ${deviceId} · đăng xuất ${killed} phiên`);
        await attNotify([target.name], user.name, `Admin đã gỡ thiết bị ${label} chính của bạn. Thiết bị ${label} đầu tiên đăng nhập tiếp theo sẽ tự thành thiết bị chính; thiết bị vừa gỡ không tự gắn lại được.`);
        return { status: 200, body: { ok: true, action: 'remove', kind, sessionsKilled: killed } };
      }
      if (action === 'replace' || action === 'approve' || action === 'reject') {
        return { status: 400, body: { error: 'Đã bỏ duyệt/đổi thiết bị. Hệ thống chỉ ghi nhận thiết bị đang dùng sau khi đăng nhập đúng PIN; Admin chỉ thu hồi khi cần bảo mật.' } };
      }
      if (false) {
        /* approve là tên cũ của giao diện trước v158: nay hiểu là Admin
           chủ động đổi sang thiết bị đang bị chặn, không còn duyệt. */
        const otherOwner = devicePrimaryOwner(book, deviceId, target.id);
        if (otherOwner) {
          const owner = state.staff.find(x => x.id === otherOwner.staffId);
          return { status: 409, body: { error: `Thiết bị này đang là thiết bị chính của ${owner ? owner.name : 'tài khoản khác'}. Hãy gỡ thiết bị khỏi tài khoản đó trước, hoặc đăng ký máy dùng chung nếu nhiều người cùng dùng.` } };
        }
        if (!blockedRow && !(ex.revoked || []).includes(deviceId)) {
          return { status: 409, body: { error: `Chưa ghi nhận lượt đăng nhập bị chặn của thiết bị này cho ${target.name}. Hãy để nhân viên đăng nhập một lần trên máy mới để hệ thống ghi nhận, rồi Admin bấm Đổi sang thiết bị này.` } };
        }
        const old = rec[kind];
        if (old && old.deviceId && old.deviceId !== deviceId) {
          upsertBlockedDevice(ex, target, old.deviceId, kind, old.lastIp || '', old.ua || '', 'replaced');
          if (!(ex.revoked || []).includes(old.deviceId)) ex.revoked.push(old.deviceId);
        }
        rec[kind] = {
          deviceId, primary: true,
          firstSeen: blockedRow ? (blockedRow.firstSeen || nowVi()) : nowVi(),
          lastSeen: blockedRow ? (blockedRow.lastSeen || nowVi()) : nowVi(),
          lastIp: blockedRow ? (blockedRow.lastIp || '') : '',
          lastGeo: '', cc: '', ua: blockedRow ? String(blockedRow.ua || '').slice(0, 200) : String(b.ua || '').slice(0, 200),
          boundBy: 'admin-replace', boundByName: user.name, boundAt: nowFull()
        };
        book[target.id] = rec;
        await saveAccountDevices(book);
        ex.blocked = (ex.blocked || []).filter(x => !(x.staffId === target.id && x.deviceId === deviceId));
        ex.revoked = (ex.revoked || []).filter(x => x !== deviceId);
        ex.pending = [];
        await saveDeviceExtras(ex);
        const killed = await invalidateStaffSessions(target.id);
        audit(req, user, 'Thiết bị — đổi thiết bị chính', `${target.name} · ${label} · ${deviceId} · đăng xuất ${killed} phiên`);
        await attNotify([target.name], user.name, `Admin đã đổi thiết bị ${label} chính của bạn sang máy mới. Hãy đăng nhập lại trên máy mới; máy cũ đã bị chặn.`);
        return { status: 200, body: { ok: true, action: 'replace', kind, sessionsKilled: killed } };
      }
      return { status: 400, body: { error: 'Thao tác không hợp lệ. Admin chỉ thu hồi thiết bị đang dùng khi cần bảo mật.' } };
    });
    return send(res, result.status, result.body);
  }

async function hcnsApiSettingsAttendanceCapturePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attCfg, attList, attSaveCfg, attSaveList, audit, isPublicIp, needAct, nowFull, readBody, send, trustedClientIp, trustedClientIpInfo } = deps;

    if (!needAct(req, res, 'settings-attendance')) return;
    const b = await readBody(req);
    const cfg = attCfg();
    const ip = trustedClientIp(req);
    const ipPublic = isPublicIp(ip);
    const lat = Number(b.lat), lng = Number(b.lng);
    const hasGps = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
    if (hasGps) { cfg.company.lat = lat; cfg.company.lng = lng; }
    /* .91: chỉ lưu IP CÔNG CỘNG vào chuẩn; địa chỉ nội bộ của chuỗi
       proxy không bao giờ vào danh sách công nhận nữa. */
    if (ipPublic && !cfg.company.ips.includes(ip)) cfg.company.ips.push(ip);
    /* .91: bấm Lấy chuẩn đồng thời lưu ngày áp chính thức + bán kính
       đang sửa dở trong cùng khối — trước đây hai ô này chỉ lưu khi bấm
       nút Lưu ở khối khác nên June sửa 12/12 tối 11/12 mà sáng hôm sau
       hiện lại 14/12. */
    if (b.applyFrom && /^\d{4}-\d{2}-\d{2}$/.test(b.applyFrom)) cfg.applyFrom = b.applyFrom;
    if (b.radiusM != null && b.radiusM !== '') cfg.company.radiusM = Math.max(10, Number(b.radiusM) || cfg.company.radiusM);
    cfg.company.capturedAt = nowFull(); cfg.company.capturedBy = user.name;
    await attSaveCfg(cfg);
    const log = attList('att_cfg_log');
    log.push({ at: nowFull(), by: user.name, change: `Lấy chuẩn công ty một chạm: IP ${ip || '—'}${ipPublic ? '' : ' (không phải IP công cộng — không lưu vào chuẩn)'}${cfg.company.lat != null ? ` · tọa độ ${cfg.company.lat}, ${cfg.company.lng}` : ' · chưa có tọa độ GPS'} · ngày áp chính thức ${cfg.applyFrom}` });
    await attSaveList('att_cfg_log', log.slice(-200));
    audit(req, user, 'Chấm công — lấy chuẩn công ty', `IP ${ip} · tọa độ ${cfg.company.lat}, ${cfg.company.lng}`);
    return send(res, 200, { ok: true, company: cfg.company, ip, ipPublic, ipSource: trustedClientIpInfo(req).source, hasGps, applyFrom: cfg.applyFrom });
  }

async function hcnsApiSettingsAttendanceConfirmIpPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attCfg, attSaveCfg, audit, isPrivateIp, isValidIpEntry, needAct, readBody, send } = deps;

    if (!needAct(req, res, 'settings-attendance')) return;
    const b = await readBody(req);
    const ip = String(b.ip || '').trim();
    if (!isValidIpEntry(ip)) return send(res, 400, { error: 'IP không hợp lệ.' });
    if (isPrivateIp(ip)) return send(res, 400, { error: 'Đây là địa chỉ nội bộ, không phải IP công cộng của mạng công ty — không đưa vào chuẩn được.' });
    const cfg = attCfg();
    if (!cfg.company.ips.includes(ip)) cfg.company.ips.push(ip);
    for (const c of cfg.company.candidates) if (c.ip === ip) c.status = 'official';
    await attSaveCfg(cfg);
    audit(req, user, 'Chấm công — xác nhận IP mạng công ty', ip);
    return send(res, 200, { ok: true, company: cfg.company });
  }

async function hcnsApiSettingsAttendancePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEPTS, attCfg, attList, attSaveCfg, attSaveList, audit, isAdmin, isPrivateIp, isValidIpEntry, needAct, normTimeSetting, nowFull, path, readBody, scheduleWindowState, send } = deps;

    if (!needAct(req, res, 'settings-attendance')) return;
    const b = await readBody(req);
    const before = attCfg();
    const next = attCfg();
    const num = (v, dflt) => v == null || v === '' ? dflt : Number(v);
    if (b.locGateEnabled != null) {
      if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới bật/tắt cổng vị trí được.' });
      next.locGateEnabled = b.locGateEnabled === true;
    }
    if (b.scheduleLockMode != null) {
      if (!isAdmin(user)) return send(res, 403, { error: 'Chỉ Admin mới đổi chế độ khóa lịch Sale được.' });
      if (!['auto','manual','off'].includes(b.scheduleLockMode)) return send(res, 400, { error: 'Chế độ khóa lịch không hợp lệ.' });
      next.scheduleLockMode = b.scheduleLockMode;
    }
    if (b.applyFrom && /^\d{4}-\d{2}-\d{2}$/.test(b.applyFrom)) next.applyFrom = b.applyFrom;
    if (b.company && typeof b.company === 'object') {
      /* v154: tọa độ cửa hàng (chuẩn công ty) cấu hình trong Cài đặt
         → Vận hành để tính km vị trí nhận/giao của ship. Nhập đủ cặp
         hợp lệ hoặc để trống cả hai để xóa; một ô lẻ / ngoài phạm vi
         / 0,0 bị chặn, không lưu tọa độ nửa vời làm sai km. */
      if ('lat' in b.company || 'lng' in b.company) {
        const rawLat = b.company.lat, rawLng = b.company.lng;
        const emptyLat = rawLat == null || String(rawLat).trim() === '';
        const emptyLng = rawLng == null || String(rawLng).trim() === '';
        if (emptyLat !== emptyLng)
          return send(res, 400, { error: 'Nhập đủ cả vĩ độ và kinh độ cửa hàng, hoặc để trống cả hai để xóa tọa độ.' });
        if (emptyLat) { next.company.lat = null; next.company.lng = null; }
        else {
          const la = Number(String(rawLat).trim().replace(',', '.')), ln = Number(String(rawLng).trim().replace(',', '.'));
          if (!Number.isFinite(la) || !Number.isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180 || (la === 0 && ln === 0))
            return send(res, 400, { error: 'Tọa độ cửa hàng không hợp lệ — vĩ độ −90…90, kinh độ −180…180.' });
          next.company.lat = la; next.company.lng = ln;
        }
      }
      next.company.radiusM = Math.max(10, num(b.company.radiusM, next.company.radiusM));
      if (Array.isArray(b.company.ips)) {
        const ips = b.company.ips.map(x => String(x).trim()).filter(Boolean);
        for (const ip of ips) if (!isValidIpEntry(ip)) return send(res, 400, { error: `IP mạng công ty không hợp lệ: ${ip}` });
        /* .91: địa chỉ nội bộ tự loại khỏi chuẩn (nhật ký diff bên dưới
           ghi rõ phần bị loại), IP công cộng nhập tay giữ nguyên. */
        next.company.ips = ips.filter(ip => !isPrivateIp(ip));
      }
    }
    for (const k of ['graceMin', 'actFirstMin', 'actLastMin', 'actGapMin', 'sameLocM', 'sameLocMin', 'onlineLimit', 'remindMin', 'makeupDays', 'explainHours', 'attitudeLockDay', 'locTrackMin', 'locDriftM', 'locCheckCount', 'locCheckTimeoutMin']) {
      if (b[k] != null && b[k] !== '') next[k] = Math.max(0, Number(b[k]) || 0);
    }
    if (b.reportDeadline != null && b.reportDeadline !== '') { const rd = normTimeSetting(b.reportDeadline); if (!rd) return send(res, 400, { error: 'Hạn nộp báo cáo không hợp lệ: ' + b.reportDeadline + ' — nhập giờ dạng 10:00.' }); next.reportDeadline = rd; }
    if (b.shiftTimes && typeof b.shiftTimes === 'object') {
      for (const k of ['std', 'S', 'C']) if (b.shiftTimes[k]) { const ti = normTimeSetting(b.shiftTimes[k].in || next.shiftTimes[k].in), to = normTimeSetting(b.shiftTimes[k].out || next.shiftTimes[k].out); if (!ti || !to) return send(res, 400, { error: 'Giờ ca ' + k + ' không hợp lệ — nhập giờ dạng 08:00.' }); next.shiftTimes[k] = { in: ti, out: to }; }
    }
    if (Array.isArray(b.deviceExemptDepts)) {
      const valid = new Set(DEPTS.map(d => d.key));
      next.deviceExemptDepts = [...new Set(b.deviceExemptDepts.map(x => String(x)).filter(x => valid.has(x)))];
    }
    if (b.deviceMax && typeof b.deviceMax === 'object') {
      next.deviceMax = { pc: Math.max(1, Number(b.deviceMax.pc) || 1), mobile: Math.max(1, Number(b.deviceMax.mobile) || 1) };
    }
    if (b.flags && typeof b.flags === 'object') {
      for (const k of Object.keys(next.flags)) {
        const f = b.flags[k]; if (!f) continue;
        if (f.enabled != null) next.flags[k].enabled = !!f.enabled;
        if (['warn', 'review', 'nohours'].includes(f.level)) next.flags[k].level = f.level;
        if (f.fine != null) next.flags[k].fine = Math.max(0, Number(f.fine) || 0);
        if (f.points != null) next.flags[k].points = Math.max(0, Number(f.points) || 0);
        if (f.errorCode) next.flags[k].errorCode = String(f.errorCode).slice(0, 12);
      }
    }
    if (b.deductions && typeof b.deductions === 'object') {
      for (const k of Object.keys(next.deductions)) if (b.deductions[k] != null) next.deductions[k] = Math.max(0, Number(b.deductions[k]) || 0);
    }
    await attSaveCfg(next);
    const diffs = [];
    const walk = (a, c, path) => {
      if (a && c && typeof a === 'object' && typeof c === 'object') { for (const k of Object.keys(c)) walk(a[k], c[k], path ? path + '.' + k : k); return; }
      if (JSON.stringify(a) !== JSON.stringify(c)) diffs.push(`${path}: ${JSON.stringify(a)} → ${JSON.stringify(c)}`);
    };
    walk(before, next, '');
    const log = attList('att_cfg_log');
    log.push({ at: nowFull(), by: user.name, change: diffs.join(' · ') || '(không đổi giá trị)' });
    await attSaveList('att_cfg_log', log.slice(-200));
    audit(req, user, 'Cài đặt chấm công', diffs.join(' · ').slice(0, 500) || 'Lưu (không đổi)');
    return send(res, 200, { ok: true, attCfg: next, scheduleWindow: scheduleWindowState(), diffs });
  }

async function hcnsApiAttSweepPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attIsManager, attSweep, send } = deps;

    if (!attIsManager(user)) return send(res, 403, { error: 'Chỉ Giám sát / Admin mới chạy quét chấm công được.' });
    await attSweep(true);
    return send(res, 200, { ok: true });
  }

async function hcnsApiAttendanceGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attCfg, attCompanyReady, attFlags, attModeOf, attendanceAll, send, todayKey } = deps;

    const tk = todayKey();
    const month = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : tk.slice(0, 7);
    const all = attendanceAll();
    const today = all.find(r => r.name === user.name && r.date === tk) || null;
    const mine = all.filter(r => r.name === user.name && String(r.date || '').startsWith(month)).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return send(res, 200, { today, mine, month, serverToday: tk, modeToday: attModeOf(user.name, tk), companyReady: attCompanyReady(attCfg()), applyFrom: attCfg().applyFrom, openFlags: attFlags().filter(f => f.name === user.name && f.status === 'open').length });
  }

async function hcnsApiAttendancePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { addDaysKey, attFmtD, attModeOf, attendanceAll, attendanceSaveOne, audit, emergencyActive, enforceDevicePolicy, hmToMin, isAdmin, nowFull, nowParts, queuePunchEvidence, readBody, send, todayKey, trustedClientIp } = deps;

    /* Admin KHÔNG báo danh (June chốt thiết kế Sale 30/11, v1.291126.32):
       tài khoản Admin chỉ kiểm soát — chặn cứng ở server, phía client cũng
       ẩn hẳn khối báo danh khỏi Admin. */
    if (isAdmin(user)) return send(res, 403, { error: 'Tài khoản Admin không báo danh.' });
    const b = await readBody(req);
    const action = String(b.action || '');
    if (action !== 'in' && action !== 'out') return send(res, 400, { error: 'Thao tác báo danh không hợp lệ.' });
    const deviceGate = await enforceDevicePolicy(user, String(b.deviceId || ''), req.headers['user-agent'] || '', trustedClientIp(req));
    if (!deviceGate.ok) return send(res, 403, { error: deviceGate.error, code: deviceGate.code || 'DEVICE_BLOCKED', deviceKind: deviceGate.kind });
    /* v2.201226.34: hàng chờ bền trên máy gửi lại đúng giờ bấm gốc
       (hôm nay/hôm qua, không ở tương lai quá 5 phút). */
    const serverTk = todayKey();
    const p2 = nowParts();
    let tk = serverTk, hm = `${p2.hour}:${p2.minute}`;
    const cDate = String(b.clientDate || ''), cHm = String(b.clientHm || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(cDate) && /^([01]\d|2[0-3]):[0-5]\d$/.test(cHm)
        && cDate <= serverTk && cDate >= addDaysKey(serverTk, -1)
        && !(cDate === serverTk && hmToMin(cHm) > hmToMin(hm) + 5)) {
      tk = cDate; hm = cHm;
    }
    if (attModeOf(user.name, tk).mode === 'partner') return send(res, 403, { error: 'Hình thức Partner không chấm công.' });
    const all = attendanceAll();
    let rec = all.find(r => r.name === user.name && r.date === tk);
    if (action === 'in') {
      if (rec && rec.in) return send(res, 200, { ok: true, already: true, today: rec, workMinutes: rec.out ? Math.max(0, hmToMin(rec.out) - hmToMin(rec.in)) : null });
      if (!rec) { rec = { id: 'a' + Date.now(), name: user.name, boPhan: user.boPhan, dept: user.dept, date: tk, in: '', out: '', inAt: '', outAt: '' }; all.push(rec); }
      rec.in = hm; rec.inAt = nowFull(); if (rec.out) delete rec.emergencyMissingIn;
      await attendanceSaveOne(rec, all);
      if (req._kc) req._kc.payload = { attendance: { action, date: tk, hm, in: rec.in, out: rec.out || '', geoStatus: (b.geo && b.geo.status) || '' } };
      audit(req, user, 'Báo danh — Vào ca', `${tk} · ${hm}`);
      queuePunchEvidence(req, user, 'in', tk, hm, b, null);
      return send(res, 200, { ok: true, today: rec, workMinutes: rec.in && rec.out ? Math.max(0, hmToMin(rec.out) - hmToMin(rec.in)) : null });
    }
    /* action === 'out': thường phải đã vào ca trước. Khẩn cấp Sheets:
       giờ vào có thể nằm trên Neon không đọc được → vẫn ghi Ra ca bình
       thường, đánh dấu thiếu giờ vào để hợp nhất sau, không bịa giờ. */
    if ((!rec || !rec.in) && !emergencyActive('nhan_vien')) return send(res, 400, { error: 'Chưa vào ca — bấm "Vào ca" trước khi ra ca.' });
    if (!rec) { rec = { id: 'a' + Date.now(), name: user.name, boPhan: user.boPhan, dept: user.dept, date: tk, in: '', out: '', inAt: '', outAt: '' }; all.push(rec); }
    if (!rec.in) rec.emergencyMissingIn = true;
    if (rec.out) return send(res, 200, { ok: true, already: true, today: rec, workMinutes: rec.in ? Math.max(0, hmToMin(rec.out) - hmToMin(rec.in)) : null });
    rec.out = hm; rec.outAt = nowFull();
    await attendanceSaveOne(rec, all);
    if (req._kc) req._kc.payload = { attendance: { action, date: tk, hm, in: rec.in || '', out: rec.out, emergencyMissingIn: !!rec.emergencyMissingIn, geoStatus: (b.geo && b.geo.status) || '' } };
    audit(req, user, 'Báo danh — Ra ca', `${tk} · ${hm}`);
    const locStopped = attModeOf(user.name, tk).mode === 'online';
    queuePunchEvidence(req, user, 'out', tk, hm, b,
      locStopped ? `Đã dừng định vị vị trí — ca online của bạn đã kết thúc lúc ${hm} ngày ${attFmtD(tk)}. App không còn ghi vị trí của bạn nữa.` : null);
    return send(res, 200, { ok: true, today: rec, workMinutes: rec.in && rec.out ? Math.max(0, hmToMin(rec.out) - hmToMin(rec.in)) : null, locStopped, locNotice: locStopped ? 'Đã dừng định vị vị trí' : '' });
  }

async function hcnsApiAttendanceReconGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { WORK_SCHEDULE_DEPTS, attendanceAll, canSuperviseWorkDeptU, daysInMonthOf, defaultWorkDeptU, hmToMin, isAdmin, parseScheduleRegs, saleScheduleList, send, todayKey, workDeptLabel, workDeptOfU, workStaffList } = deps;

    const qDept = String(url.searchParams.get('dept') || '').trim();
    const dept = qDept || (isAdmin(user) ? 'all' : workDeptOfU(user));
    if ((dept !== 'all' && !WORK_SCHEDULE_DEPTS.includes(dept))
        || !(isAdmin(user) || (dept !== 'all' && dept === workDeptOfU(user) && canSuperviseWorkDeptU(user, dept))))
      return send(res, 403, { error: dept === 'all' ? 'Chấm công toàn công ty chỉ Admin xem được.' : 'Chỉ quản lí/giám sát đúng bộ phận mình mới xem được đối chiếu báo danh.' });
    const tk = todayKey();
    const month = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : tk.slice(0, 7);
    const regs = parseScheduleRegs(saleScheduleList());
    const attMap = new Map();
    for (const r of attendanceAll()) attMap.set(r.name + '|' + r.date, r);
    const saleStaff = workStaffList(dept);
    const nd = daysInMonthOf(month);
    const rows = [];
    const summary = { 'Đúng': 0, 'Nghỉ nhưng có vào ca': 0, 'Chưa báo danh': 0, 'Thiếu ra ca': 0 };
    for (let d = 1; d <= nd; d++) {
      const date = `${month}-${String(d).padStart(2, '0')}`;
      if (date > tk) continue;
      for (const s of saleStaff) {
        const reg = regs.get(s.name + '|' + date) || '';
        const rec = attMap.get(s.name + '|' + date) || null;
        let flag;
        if (reg === 'P' || reg === 'Đ') flag = (rec && rec.in) ? 'Nghỉ nhưng có vào ca' : 'Đúng';
        else if (!rec || !rec.in) flag = 'Chưa báo danh';
        else if (!rec.out) flag = 'Thiếu ra ca';
        else flag = 'Đúng';
        summary[flag] = (summary[flag] || 0) + 1;
        let hours = '';
        if (rec && rec.in && rec.out) {
          const diff = hmToMin(rec.out) - hmToMin(rec.in);
          if (diff >= 0) hours = `${Math.floor(diff / 60)}g${String(diff % 60).padStart(2, '0')}`;
        }
        rows.push({ name: s.name, dept: s.dept, boPhan: s.boPhan || '', date, reg: reg || 'Ca chuẩn', in: rec ? (rec.in || '') : '', out: rec ? (rec.out || '') : '', hours, flag });
      }
    }
    return send(res, 200, { month, dept, deptLabel: workDeptLabel(dept), rows, summary });
  }

/* HRM handler thật chuyển vào module HCNS 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ legacy. */
async function hrmHandle(deps, req, res, url, user, method) {
  const { HRM4_CANDIDATE_STAGES, HRM4_RECOGNITION_KINDS, HRM_ASSET_STATUSES, HRM_CONTRACT_KINDS, HRM_INSURANCE_KINDS, HRM_LEAVE_TYPES, HRM_OFFBOARDING_ITEMS, HRM_PAYROLL_ITEM_KINDS, HRM_PAYROLL_STATUSES, HRM_REQUEST_TYPES, attAdminNames, attNotify, canSuperviseWorkDeptU, dbQuery, departmentNames, deptOfBoPhan, grants, hrmApplyApproved, hrmApprovalFlow, hrmAudit, hrmBootstrapCache106, hrmBootstrapCached106, hrmCanCompleteOffboarding, hrmCanDecide, hrmCanManage, hrmCandidateStageOk, hrmClean, hrmDate, hrmDays, hrmEnsureSchema, hrmInsuranceConfig, hrmIsTestStaff, hrmKpiScore, hrmLeaveBalances, hrmNum, hrmPayrollAutoAttendance, hrmPayrollCalcLine, hrmPayrollCanDetail, hrmPayrollConfig, hrmPayrollEvent, hrmPayrollFlowOk, hrmPayrollGrants, hrmPayrollLinePublic, hrmPayrollPeriodPublic, hrmPayrollPeriodRow, hrmPayrollReconcile, hrmPayrollTotals, hrmReportExport, hrmRoleOf, hrmStaffRows, hrmTestScope, hrmTrainingResult, hrmUpsertSchedule, isDirector, nowFull, pgLoadStaff, readBody, send, sessions, state, todayKey } = deps;
  try { return await hrmHandleInner106(deps, req, res, url, user, method); }
  finally { if (method !== 'GET') hrmBootstrapCache106.clear(); }
}
async function hrmHandleInner106(deps, req, res, url, user, method) {
  const { HRM4_CANDIDATE_STAGES, HRM4_RECOGNITION_KINDS, HRM_ASSET_STATUSES, HRM_CONTRACT_KINDS, HRM_INSURANCE_KINDS, HRM_LEAVE_TYPES, HRM_OFFBOARDING_ITEMS, HRM_PAYROLL_ITEM_KINDS, HRM_PAYROLL_STATUSES, HRM_REQUEST_TYPES, attAdminNames, attNotify, canSuperviseWorkDeptU, dbQuery, departmentNames, deptOfBoPhan, grants, hrmApplyApproved, hrmApprovalFlow, hrmAudit, hrmBootstrapCache106, hrmBootstrapCached106, hrmCanCompleteOffboarding, hrmCanDecide, hrmCanManage, hrmCandidateStageOk, hrmClean, hrmDate, hrmDays, hrmEnsureSchema, hrmInsuranceConfig, hrmIsTestStaff, hrmKpiScore, hrmLeaveBalances, hrmNum, hrmPayrollAutoAttendance, hrmPayrollCalcLine, hrmPayrollCanDetail, hrmPayrollConfig, hrmPayrollEvent, hrmPayrollFlowOk, hrmPayrollGrants, hrmPayrollLinePublic, hrmPayrollPeriodPublic, hrmPayrollPeriodRow, hrmPayrollReconcile, hrmPayrollTotals, hrmReportExport, hrmRoleOf, hrmStaffRows, hrmTestScope, hrmTrainingResult, hrmUpsertSchedule, isDirector, nowFull, pgLoadStaff, readBody, send, sessions, state, todayKey } = deps;
  try {
    await hrmEnsureSchema();
    if (method === 'GET') {
      return send(res, 200, await hrmBootstrapCached106(user, url.searchParams.get('test') === '1'));
    }
    const b = await readBody(req);
    const action = hrmClean(b.action, 60);
    const isTest = hrmTestScope(user, b.test === true);
    const role = hrmRoleOf(user);
    const people = await hrmStaffRows(isTest);
    const findStaff = id => people.find(x => String(x.id) === String(id || ''))
      || people.find(x => x.employeeCode && x.employeeCode === String(id || ''));
    if (action === 'seed-test') {
      if (!['system_admin','hr_admin'].includes(role)) return send(res,403,{error:'Chỉ Admin/HCNS quản trị tạo dữ liệu TEST.'});
      const existing = await hrmStaffRows(true);
      if (!existing.some(x => x.name === 'TEST Nguyễn Anh Thư')) {
        const mx = await dbQuery('SELECT COALESCE(MAX(row_no),1) AS m FROM staff', null, 'nhan_vien');
        const rowNo = (Number(mx.rows[0].m) || 1) + 1;
        await dbQuery(`INSERT INTO staff (row_no,legacy_id,full_name,dept,role,pin,status,employee_code,attendance_code,is_test)
          VALUES ($1,$2,'TEST Nguyễn Anh Thư','HCNS','TEST','','Đã nghỉ','TEST-NAT','TEST-NAT',true)
          ON CONFLICT (legacy_id) DO NOTHING`, [rowNo,'test-nguyen-anh-thu'], 'nhan_vien');
      }
      await hrmAudit(req,user,'Tạo dữ liệu TEST','staff','TEST-NAT','test-nguyen-anh-thu',{},{name:'TEST Nguyễn Anh Thư'},'TEST tách dữ liệu thật, không cấp PIN đăng nhập',true);
      return send(res,200,{ok:true,test:true,message:'Đã có hồ sơ TEST Nguyễn Anh Thư tách dữ liệu thật.'});
    }
    if (action === 'profile-update') {
      const target = findStaff(b.staffId || user.id);
      if (!target) return send(res,404,{error:'Không tìm thấy hồ sơ nhân viên.'});
      const direct = hrmCanManage(user);
      if (!direct && String(target.id) !== String(user.id))
        return send(res,403,{error:'Nhân viên chỉ đề xuất sửa hồ sơ của mình.'});
      const payload = {};
      for (const k of ['phone','dob','address','gmail','emergencyName','emergencyPhone','emergencyRelation','bankName','bankAccount','bankHolder','photoUrl','documentUrl'])
        if (b[k] != null) payload[k] = hrmClean(b[k], k === 'address' ? 300 : 160);
      if (direct) {
        const fake = { type:'profile_change', staff_id:target.id, payload, is_test:isTest, code:'HRM-PROFILE', reason:hrmClean(b.reason,300) };
        await hrmApplyApproved(req,user,fake);
        await hrmAudit(req,user,'Sửa hồ sơ gốc','staff',target.employeeCode,target.id,{},Object.keys(payload),b.reason,isTest);
        return send(res,200,{ok:true,applied:['Cập nhật hồ sơ gốc']});
      }
      b.type = 'profile_change'; b.payload = payload; b.staffId = target.id;
      b.reason = b.reason || 'Đề xuất cập nhật hồ sơ cá nhân';
    }
    if (action === 'request-create' || action === 'profile-update') {
      const target = findStaff(b.staffId || user.id);
      if (!target) return send(res,404,{error:'Không tìm thấy nhân viên gửi đơn.'});
      if (String(target.id) !== String(user.id) && !hrmCanManage(user)
          && !(role === 'manager' && target.dept === user.dept))
        return send(res,403,{error:'Chỉ gửi đơn cho mình; quản lí gửi hộ đúng bộ phận, HCNS/Admin gửi hộ toàn công ty.'});
      const type = hrmClean(b.type,40);
      if (!HRM_REQUEST_TYPES[type]) return send(res,400,{error:'Loại đơn chưa hỗ trợ.'});
      const from = hrmDate(b.from || b.date || todayKey());
      const to = hrmDate(b.to || b.from || b.date || from);
      if (!from || !to || to < from) return send(res,400,{error:'Thời gian đơn chưa đúng.'});
      const days = HRM_LEAVE_TYPES.includes(type) ? (Number(b.days) || hrmDays(from,to)) : 0;
      if (type === 'leave_paid') {
        const bal = (await hrmLeaveBalances(isTest,target.id,Number(from.slice(0,4))))[0];
        if (bal && bal.available < days)
          return send(res,409,{error:`Phép còn khả dụng ${bal.available} ngày, đơn xin ${days} ngày. HCNS cấp/điều chỉnh phép trước.`});
      }
      const flow = hrmApprovalFlow(type,days);
      const code = 'HRM-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2,5).toUpperCase();
      const idem = hrmClean(b.idempotencyKey,120);
      const ins = await dbQuery(`INSERT INTO hrm_requests
          (code,type,staff_id,employee_code,staff_name,dept,bo_phan,target_staff_id,target_name,
           from_date,to_date,days,hours,reason,payload,status,current_step,approver_role,
           idempotency_key,is_test,created_by,created_at,updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,'pending',0,$16,$17,$18,$19,$20,$20)
        ON CONFLICT (idempotency_key) WHERE idempotency_key <> '' DO UPDATE SET updated_at=hrm_requests.updated_at
        RETURNING *`,
        [code,type,target.id,target.employeeCode,target.name,target.dept,target.boPhan,
         hrmClean(b.targetStaffId,80),hrmClean(b.targetName,120),from,to,days,Number(b.hours)||0,
         hrmClean(b.reason,500),JSON.stringify(b.payload || {}),flow[0],idem,isTest,user.name,nowFull()], 'nhan_vien');
      const row = ins.rows[0];
      await dbQuery(`INSERT INTO hrm_request_events (request_id,actor,actor_role,action,detail,after,at_text)
        VALUES ($1,$2,$3,'created',$4,$5::jsonb,$6)`,
        [row.id,user.name,role,HRM_REQUEST_TYPES[type],JSON.stringify({flow}),nowFull()], 'nhan_vien');
      await hrmAudit(req,user,'Tạo đơn','request',row.code,target.id,{},{type,from,to,days,flow},b.reason,isTest);
      if (!isTest) {
        const approvers = state.staff.filter(s => s.active && !hrmIsTestStaff(s) && (
          flow[0] === 'manager' ? canSuperviseWorkDeptU(s,target.dept)
          : flow[0] === 'hr' ? s.dept === 'hcns' : isDirector(s))).map(s => s.name);
        await attNotify(approvers,user.name,`Đơn ${HRM_REQUEST_TYPES[type]} ${row.code} của ${target.name} chờ duyệt.`);
      }
      return send(res,200,{ok:true,request:{id:Number(row.id),code:row.code,status:row.status,approverRole:row.approver_role}});
    }
    if (action === 'request-decide') {
      const r = await dbQuery('SELECT * FROM hrm_requests WHERE id=$1 AND is_test=$2', [Number(b.id)||0,isTest], 'nhan_vien');
      const row = r.rows[0];
      if (!row) return send(res,404,{error:'Không tìm thấy đơn.'});
      if (!hrmCanDecide(user,row)) return send(res,403,{error:'Đơn đang chờ đúng vai trò duyệt; người gửi không tự duyệt.'});
      const approve = b.approve === true;
      const reason = hrmClean(b.reason,500);
      if (!approve && !reason) return send(res,400,{error:'Từ chối đơn cần ghi lý do.'});
      const flow = hrmApprovalFlow(row.type,Number(row.days)||0);
      const step = Number(row.current_step) || 0;
      let status = approve ? 'pending' : 'rejected', nextStep = step, nextRole = row.approver_role, applied = [];
      if (approve && step >= flow.length - 1) status = 'approved';
      else if (approve) { nextStep = step + 1; nextRole = flow[nextStep]; }
      const upd = await dbQuery(`UPDATE hrm_requests SET status=$1,current_step=$2,approver_role=$3,
          decided_by=$4,decided_at=$5,decision_reason=$6,updated_at=$5
        WHERE id=$7 AND status='pending' AND current_step=$8 RETURNING *`,
        [status,nextStep,nextRole,user.name,nowFull(),reason,row.id,step], 'nhan_vien');
      if (!upd.rows.length) return send(res,409,{error:'Đơn vừa được xử lí ở lượt khác, tải lại để xem trạng thái mới.'});
      const saved = upd.rows[0];
      if (status === 'approved') {
        applied = await hrmApplyApproved(req,user,saved);
        await dbQuery('UPDATE hrm_requests SET applied=$1::jsonb,updated_at=$2 WHERE id=$3',
          [JSON.stringify(applied),nowFull(),row.id], 'nhan_vien');
      } else if (!isTest) {
        await attNotify([row.staff_name],user.name,approve
          ? `Đơn ${row.code} đã qua bước duyệt, đang chờ ${nextRole === 'director' ? 'Giám đốc' : nextRole === 'hr' ? 'HCNS' : 'quản lí'} duyệt.`
          : `Đơn ${row.code} đã bị từ chối: ${reason}`);
      }
      await dbQuery(`INSERT INTO hrm_request_events (request_id,actor,actor_role,action,detail,before,after,at_text)
        VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8)`,
        [row.id,user.name,role,approve?'approved-step':'rejected',reason,
         JSON.stringify({step,role:row.approver_role}),JSON.stringify({status,nextStep,nextRole,applied}),nowFull()], 'nhan_vien');
      await hrmAudit(req,user,approve?'Duyệt đơn':'Từ chối đơn','request',row.code,row.staff_id,
        {status:row.status,step},{status,nextStep,applied},reason,isTest);
      return send(res,200,{ok:true,status,applied,nextApproverRole:nextRole});
    }
    if (action === 'request-cancel') {
      const r = await dbQuery('SELECT * FROM hrm_requests WHERE id=$1 AND is_test=$2', [Number(b.id)||0,isTest], 'nhan_vien');
      const row = r.rows[0];
      if (!row || row.status !== 'pending') return send(res,409,{error:'Chỉ hủy đơn đang chờ duyệt.'});
      if (String(row.staff_id) !== String(user.id) && !hrmCanManage(user))
        return send(res,403,{error:'Chỉ người gửi hoặc HCNS hủy đơn chờ duyệt.'});
      await dbQuery(`UPDATE hrm_requests SET status='cancelled',decided_by=$1,decided_at=$2,decision_reason=$3,updated_at=$2 WHERE id=$4`,
        [user.name,nowFull(),hrmClean(b.reason,300),row.id], 'nhan_vien');
      await hrmAudit(req,user,'Hủy đơn chờ duyệt','request',row.code,row.staff_id,{status:'pending'},{status:'cancelled'},b.reason,isTest);
      return send(res,200,{ok:true,status:'cancelled'});
    }
    if (action === 'leave-grant') {
      if (!hrmCanManage(user)) return send(res,403,{error:'Chỉ HCNS/Admin cấp hoặc điều chỉnh phép.'});
      const target = findStaff(b.staffId);
      const days = Number(b.days);
      if (!target || !Number.isFinite(days) || days === 0) return send(res,400,{error:'Chọn nhân viên và số ngày phép khác 0.'});
      const kind = days < 0 || b.kind === 'adjust' ? 'adjust' : 'grant';
      await dbQuery(`INSERT INTO hrm_leave_ledger (staff_id,employee_code,staff_name,year,kind,days,reason,is_test,created_by,created_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [target.id,target.employeeCode,target.name,Number(b.year)||Number(todayKey().slice(0,4)),kind,days,
         hrmClean(b.reason,300),isTest,user.name,nowFull()], 'nhan_vien');
      await hrmAudit(req,user,kind==='grant'?'Cấp phép':'Điều chỉnh phép','leave',target.employeeCode,target.id,{},{days,kind},b.reason,isTest);
      return send(res,200,{ok:true,balance:(await hrmLeaveBalances(isTest,target.id,Number(b.year)||Number(todayKey().slice(0,4))))[0] || null});
    }
    if (action === 'shift-save') {
      if (!hrmCanManage(user)) return send(res,403,{error:'Chỉ HCNS/Admin cấu hình ca.'});
      const code = hrmClean(b.code,20).toUpperCase();
      if (!code) return send(res,400,{error:'Chưa nhập mã ca.'});
      await dbQuery(`INSERT INTO hrm_shifts (code,name,segments,work_form,active,is_test,created_by,created_at,updated_by,updated_at)
        VALUES ($1,$2,$3::jsonb,$4,true,$5,$6,$7,$6,$7)
        ON CONFLICT (code,is_test) DO UPDATE SET name=EXCLUDED.name,segments=EXCLUDED.segments,
          work_form=EXCLUDED.work_form,active=true,updated_by=EXCLUDED.updated_by,updated_at=EXCLUDED.updated_at`,
        [code,hrmClean(b.name,80)||code,JSON.stringify(Array.isArray(b.segments)?b.segments:[]),
         hrmClean(b.workForm,20)||'office',isTest,user.name,nowFull()], 'nhan_vien');
      await hrmAudit(req,user,'Cấu hình ca','shift',code,'',{},{code,segments:b.segments},b.reason,isTest);
      return send(res,200,{ok:true});
    }
    if (action === 'schedule-assign') {
      const target = findStaff(b.staffId);
      const date = hrmDate(b.date);
      if (!target || !date) return send(res,400,{error:'Chọn nhân viên và ngày xếp lịch.'});
      if (!hrmCanManage(user) && !(role === 'manager' && target.dept === user.dept))
        return send(res,403,{error:'Chỉ HCNS/Admin hoặc quản lí đúng bộ phận xếp lịch.'});
      const locked = await dbQuery(`SELECT id FROM hrm_schedule_locks WHERE is_test=$1 AND active=true
          AND (dept='all' OR dept=$2) AND from_date<=$3 AND to_date>=$3 LIMIT 1`,
        [isTest,target.dept,date], 'nhan_vien');
      if (locked.rows.length && !hrmCanManage(user))
        return send(res,409,{error:'Lịch khoảng này đã khóa, liên hệ HCNS.'});
      const before = (await dbQuery('SELECT * FROM hrm_schedule WHERE staff_id=$1 AND work_date=$2 AND is_test=$3',
        [target.id,date,isTest], 'nhan_vien')).rows[0] || {};
      const saved = await hrmUpsertSchedule(user,target,date,hrmClean(b.shiftCode,20)||'STD',
        hrmClean(b.mode,20)||'office','hrm-assign',null,b.note,isTest);
      await hrmAudit(req,user,'Xếp lịch/ca','schedule',target.employeeCode + '|' + date,target.id,
        before,{shiftCode:saved.shift_code,mode:saved.mode},b.note,isTest);
      return send(res,200,{ok:true,schedule:saved});
    }
    if (action === 'schedule-lock' || action === 'schedule-unlock') {
      if (!hrmCanManage(user)) return send(res,403,{error:'Chỉ HCNS/Admin khóa/mở lịch.'});
      if (action === 'schedule-unlock') {
        await dbQuery(`UPDATE hrm_schedule_locks SET active=false,unlocked_by=$1,unlocked_at=$2 WHERE id=$3 AND is_test=$4`,
          [user.name,nowFull(),Number(b.id)||0,isTest], 'nhan_vien');
      } else {
        const from = hrmDate(b.from), to = hrmDate(b.to || b.from);
        if (!from || !to || to < from) return send(res,400,{error:'Khoảng khóa lịch chưa đúng.'});
        await dbQuery(`INSERT INTO hrm_schedule_locks (dept,from_date,to_date,reason,is_test,created_by,created_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [hrmClean(b.dept,30)||'all',from,to,hrmClean(b.reason,300),isTest,user.name,nowFull()], 'nhan_vien');
      }
      await hrmAudit(req,user,action==='schedule-lock'?'Khóa lịch':'Mở khóa lịch','schedule-lock',b.id||'', '',{},{from:b.from,to:b.to,dept:b.dept},b.reason,isTest);
      return send(res,200,{ok:true});
    }
    if (action === 'announcement-create') {
      if (!hrmCanManage(user) && role !== 'director')
        return send(res,403,{error:'Chỉ HCNS/Admin/Giám đốc ban hành thông báo/quy định.'});
      const title = hrmClean(b.title,160);
      if (!title) return send(res,400,{error:'Chưa nhập tiêu đề.'});
      const r = await dbQuery(`INSERT INTO hrm_announcements
          (title,body,kind,audience,version,status,effective_from,effective_to,require_ack,is_test,created_by,created_at,updated_by,updated_at)
        VALUES ($1,$2,$3,$4::jsonb,$5,'published',$6,$7,$8,$9,$10,$11,$10,$11) RETURNING id`,
        [title,hrmClean(b.body,2000),b.kind==='regulation'?'regulation':'announcement',
         JSON.stringify({dept:hrmClean(b.dept,30)||'all'}),Math.max(1,Number(b.version)||1),
         hrmDate(b.effectiveFrom),hrmDate(b.effectiveTo),b.requireAck!==false,isTest,user.name,nowFull()], 'nhan_vien');
      await hrmAudit(req,user,'Ban hành thông báo/quy định','announcement',r.rows[0].id,'',{},{title,kind:b.kind,dept:b.dept},'',isTest);
      return send(res,200,{ok:true,id:Number(r.rows[0].id)});
    }
    if (action === 'announcement-ack') {
      await dbQuery(`INSERT INTO hrm_announcement_reads (announcement_id,staff_id,read_at)
        VALUES ($1,$2,$3) ON CONFLICT (announcement_id,staff_id) DO UPDATE SET read_at=EXCLUDED.read_at`,
        [Number(b.id)||0,String(user.id),nowFull()], 'nhan_vien');
      return send(res,200,{ok:true,read:true});
    }
    /* ===== HRM đợt 2 v49 actions ===== */
    if (action === 'contract-save') {
      if (!hrmCanManage(user)) return send(res,403,{error:'Chỉ HCNS/Admin lập/sửa hợp đồng.'});
      const target = findStaff(b.staffId);
      if (!target) return send(res,404,{error:'Không tìm thấy nhân viên.'});
      const kind = HRM_CONTRACT_KINDS[b.kind] ? b.kind : 'fixed';
      const start = hrmDate(b.startDate), end = hrmDate(b.endDate), prob = hrmDate(b.probationEnd);
      if (!start) return send(res,400,{error:'Chưa nhập ngày bắt đầu hợp đồng.'});
      if (end && end < start) return send(res,400,{error:'Ngày hết hạn trước ngày bắt đầu.'});
      const missing = Array.isArray(b.missingDocs) ? b.missingDocs.map(x => hrmClean(x,120)).filter(Boolean)
        : hrmClean(b.missingDocs,500).split(/[,;]/).map(x => x.trim()).filter(Boolean);
      /* Lập/sửa không tự thành chính thức: luôn chờ duyệt, trừ bản
         đã active được sửa thông tin phụ (giữ nguyên trạng thái). */
      if (b.id) {
        const cur = (await dbQuery('SELECT * FROM hrm_contracts WHERE id=$1 AND is_test=$2',
          [Number(b.id)||0,isTest], 'nhan_vien')).rows[0];
        if (!cur) return send(res,404,{error:'Không tìm thấy hợp đồng.'});
        const nextStatus = cur.status === 'active' && kind === cur.kind ? 'active' : 'pending_approval';
        await dbQuery(`UPDATE hrm_contracts SET kind=$1,code=$2,start_date=$3,end_date=$4,
            probation_end=$5,status=$6,doc_url=$7,missing_docs=$8::jsonb,note=$9,
            updated_by=$10,updated_at=$11 WHERE id=$12`,
          [kind,hrmClean(b.code,80),start,end,prob,nextStatus,hrmClean(b.docUrl,500),
           JSON.stringify(missing),hrmClean(b.note,500),user.name,nowFull(),cur.id], 'nhan_vien');
        await hrmAudit(req,user,'Sửa hợp đồng/hồ sơ pháp lý','contract',cur.id,target.id,
          {kind:cur.kind,status:cur.status,endDate:cur.end_date},
          {kind,status:nextStatus,endDate:end},b.reason,isTest);
        return send(res,200,{ok:true,id:Number(cur.id),status:nextStatus});
      }
      const r = await dbQuery(`INSERT INTO hrm_contracts
          (staff_id,employee_code,staff_name,dept,bo_phan,kind,code,start_date,end_date,
           probation_end,status,doc_url,missing_docs,note,is_test,created_by,created_at,updated_by,updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending_approval',$11,$12::jsonb,$13,$14,$15,$16,$15,$16)
        RETURNING id`,
        [target.id,target.employeeCode,target.name,target.dept,target.boPhan,kind,
         hrmClean(b.code,80),start,end,prob,hrmClean(b.docUrl,500),JSON.stringify(missing),
         hrmClean(b.note,500),isTest,user.name,nowFull()], 'nhan_vien');
      await hrmAudit(req,user,'Lập hợp đồng chờ duyệt','contract',r.rows[0].id,target.id,{},
        {kind,start,end,probationEnd:prob},b.reason,isTest);
      return send(res,200,{ok:true,id:Number(r.rows[0].id),status:'pending_approval'});
    }
    if (action === 'contract-decide') {
      /* Duyệt chuyển chính thức/hiệu lực: Giám đốc hoặc HCNS quản
         trị/Admin. Người lập không tự duyệt bản của mình. */
      if (!['system_admin','director','hr_admin'].includes(role))
        return send(res,403,{error:'Chỉ Giám đốc/HCNS quản trị/Admin duyệt hợp đồng.'});
      const cur = (await dbQuery('SELECT * FROM hrm_contracts WHERE id=$1 AND is_test=$2',
        [Number(b.id)||0,isTest], 'nhan_vien')).rows[0];
      if (!cur) return send(res,404,{error:'Không tìm thấy hợp đồng.'});
      if (cur.status !== 'pending_approval')
        return send(res,409,{error:'Hợp đồng không ở trạng thái chờ duyệt.'});
      if (String(cur.staff_id) === String(user.id))
        return send(res,403,{error:'Không tự duyệt hợp đồng của chính mình.'});
      const approve = b.approve !== false;
      if (!approve && !hrmClean(b.reason,300))
        return send(res,400,{error:'Từ chối hợp đồng phải ghi lý do.'});
      const next = approve ? 'active' : 'draft';
      await dbQuery(`UPDATE hrm_contracts SET status=$1,approved_by=$2,approved_at=$3,
          updated_by=$2,updated_at=$3 WHERE id=$4`,
        [next,user.name,nowFull(),cur.id], 'nhan_vien');
      if (approve) {
        await dbQuery(`UPDATE hrm_contracts SET status='superseded',updated_by=$1,updated_at=$2
          WHERE staff_id=$3 AND is_test=$4 AND status='active' AND id<>$5`,
          [user.name,nowFull(),cur.staff_id,isTest,cur.id], 'nhan_vien');
        await dbQuery(`UPDATE staff SET contract_type=$1,contract_end=$2 WHERE legacy_id=$3`,
          [HRM_CONTRACT_KINDS[cur.kind] || cur.kind, cur.end_date || '', cur.staff_id], 'nhan_vien')
          .catch(() => {});
        await pgLoadStaff().catch(() => {});
      }
      await hrmAudit(req,user,approve?'Duyệt hợp đồng/chuyển chính thức':'Từ chối duyệt hợp đồng',
        'contract',cur.id,cur.staff_id,{status:cur.status,kind:cur.kind},
        {status:next},b.reason,isTest);
      return send(res,200,{ok:true,status:next});
    }
    if (action === 'offboarding-create') {
      const target = findStaff(b.staffId);
      if (!target) return send(res,404,{error:'Không tìm thấy nhân viên.'});
      const self = String(target.id) === String(user.id);
      if (!self && !hrmCanManage(user) && role !== 'director'
          && !(role === 'manager' && target.dept === user.dept))
        return send(res,403,{error:'Không có quyền tạo bàn giao nghỉ việc cho người này.'});
      const open = (await dbQuery(`SELECT id FROM hrm_offboarding WHERE staff_id=$1 AND is_test=$2
          AND status NOT IN ('completed','cancelled') LIMIT 1`, [target.id,isTest], 'nhan_vien')).rows[0];
      if (open) return send(res,409,{error:'Nhân viên đã có checklist bàn giao đang mở.'});
      const checklist = HRM_OFFBOARDING_ITEMS.map(([key,label,owner]) =>
        ({ key,label,ownerRole:owner,status:'pending',doneBy:'',doneAt:'',note:'' }));
      const r = await dbQuery(`INSERT INTO hrm_offboarding
          (staff_id,employee_code,staff_name,dept,bo_phan,reason,last_working_day,status,
           checklist,is_test,created_by,created_at,updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,'open',$8::jsonb,$9,$10,$11,$11) RETURNING id`,
        [target.id,target.employeeCode,target.name,target.dept,target.boPhan,
         hrmClean(b.reason,500),hrmDate(b.lastWorkingDay),JSON.stringify(checklist),
         isTest,user.name,nowFull()], 'nhan_vien');
      await hrmAudit(req,user,'Tạo checklist bàn giao nghỉ việc','offboarding',r.rows[0].id,
        target.id,{},{lastWorkingDay:hrmDate(b.lastWorkingDay),items:checklist.length},b.reason,isTest);
      if (!isTest) await attNotify(attAdminNames(), user.name,
        `Bàn giao nghỉ việc: ${target.name} (${target.boPhan}), ngày cuối ${hrmDate(b.lastWorkingDay) || 'chưa chốt'}. Checklist quản lí/HCNS/Kế toán/IT/tài sản/BGĐ đã mở.`).catch(() => {});
      return send(res,200,{ok:true,id:Number(r.rows[0].id),checklist});
    }
    if (action === 'offboarding-item') {
      const cur = (await dbQuery('SELECT * FROM hrm_offboarding WHERE id=$1 AND is_test=$2',
        [Number(b.id)||0,isTest], 'nhan_vien')).rows[0];
      if (!cur) return send(res,404,{error:'Không tìm thấy checklist bàn giao.'});
      if (['completed','cancelled'].includes(cur.status))
        return send(res,409,{error:'Checklist đã đóng.'});
      const key = hrmClean(b.key,30);
      if (!HRM_OFFBOARDING_ITEMS.some(x => x[0] === key))
        return send(res,400,{error:'Mục bàn giao không hợp lệ.'});
      if (!hrmCanCompleteOffboarding(user, key, cur))
        return send(res,403,{error:'Mục này do vai trò phụ trách xác nhận.'});
      const items = Array.isArray(cur.checklist) ? cur.checklist : [];
      const item = items.find(x => x.key === key);
      if (!item) return send(res,400,{error:'Checklist thiếu mục này.'});
      const done = b.done !== false;
      if (key === 'assets' && done) {
        const held = (await dbQuery(`SELECT code,name FROM hrm_assets WHERE is_test=$1
            AND assigned_staff_id=$2 AND status='assigned' LIMIT 5`,
          [isTest,cur.staff_id], 'nhan_vien')).rows;
        if (held.length) return send(res,409,{error:'Chưa thu hồi tài sản: '
          + held.map(x => x.code + ' ' + x.name).join('; ')});
      }
      item.status = done ? 'done' : 'pending';
      item.doneBy = done ? user.name : ''; item.doneAt = done ? nowFull() : '';
      item.note = hrmClean(b.note,300);
      const allDone = items.every(x => x.status === 'done');
      const nextStatus = allDone ? 'completed' : 'in_progress';
      await dbQuery(`UPDATE hrm_offboarding SET checklist=$1::jsonb,status=$2,
          completed_at=$3,updated_at=$4 WHERE id=$5`,
        [JSON.stringify(items),nextStatus,allDone ? nowFull() : '',nowFull(),cur.id], 'nhan_vien');
      if (allDone && !isTest) {
        /* Đủ 6 mục mới chuyển Đã nghỉ (giữ hồ sơ) + khóa phiên. */
        await dbQuery(`UPDATE staff SET status='Đã nghỉ' WHERE legacy_id=$1`,
          [cur.staff_id], 'nhan_vien').catch(() => {});
        await dbQuery(`DELETE FROM sessions WHERE staff_id=$1`, [cur.staff_id], 'nhan_vien')
          .catch(() => {});
        await pgLoadStaff().catch(() => {});
      }
      await hrmAudit(req,user,(done?'Xác nhận bàn giao: ':'Mở lại bàn giao: ') + item.label,
        'offboarding',cur.id,cur.staff_id,{status:cur.status},
        {key,status:nextStatus,allDone},b.note,isTest);
      return send(res,200,{ok:true,status:nextStatus,allDone,checklist:items});
    }
    if (action === 'asset-save') {
      if (!hrmCanManage(user) && role !== 'accountant')
        return send(res,403,{error:'Chỉ HCNS/Admin/Kế toán quản lí tài sản.'});
      const code = hrmClean(b.code,60).toUpperCase(), name = hrmClean(b.name,160);
      if (!code || !name) return send(res,400,{error:'Chưa nhập mã/tên tài sản.'});
      if (b.id) {
        const cur = (await dbQuery('SELECT * FROM hrm_assets WHERE id=$1 AND is_test=$2',
          [Number(b.id)||0,isTest], 'nhan_vien')).rows[0];
        if (!cur) return send(res,404,{error:'Không tìm thấy tài sản.'});
        await dbQuery(`UPDATE hrm_assets SET code=$1,name=$2,category=$3,serial=$4,
            purchase_value=$5,note=$6,updated_by=$7,updated_at=$8 WHERE id=$9`,
          [code,name,hrmClean(b.category,80),hrmClean(b.serial,120),hrmNum(b.purchaseValue),
           hrmClean(b.note,500),user.name,nowFull(),cur.id], 'nhan_vien')
          .catch(e => { if (/unique|duplicate/i.test(e.message)) { e.status = 409; e.message = 'Mã tài sản đã tồn tại.'; } throw e; });
        await hrmAudit(req,user,'Sửa tài sản','asset',code,cur.assigned_staff_id || '',
          {name:cur.name},{name},b.reason,isTest);
        return send(res,200,{ok:true,id:Number(cur.id)});
      }
      const r = await dbQuery(`INSERT INTO hrm_assets
          (code,name,category,serial,status,purchase_value,note,is_test,created_by,created_at,updated_by,updated_at)
        VALUES ($1,$2,$3,$4,'in_stock',$5,$6,$7,$8,$9,$8,$9) RETURNING id`,
        [code,name,hrmClean(b.category,80),hrmClean(b.serial,120),hrmNum(b.purchaseValue),
         hrmClean(b.note,500),isTest,user.name,nowFull()], 'nhan_vien')
        .catch(e => { if (/unique|duplicate/i.test(e.message)) { e.status = 409; e.message = 'Mã tài sản đã tồn tại.'; } throw e; });
      await dbQuery(`INSERT INTO hrm_asset_events (asset_id,asset_code,action,note,actor,is_test,at_text)
        VALUES ($1,$2,'create',$3,$4,$5,$6)`,
        [r.rows[0].id,code,hrmClean(b.note,300),user.name,isTest,nowFull()], 'nhan_vien');
      await hrmAudit(req,user,'Thêm tài sản','asset',code,'',{},{name},b.reason,isTest);
      return send(res,200,{ok:true,id:Number(r.rows[0].id)});
    }
    if (action === 'asset-move') {
      if (!hrmCanManage(user) && role !== 'accountant')
        return send(res,403,{error:'Chỉ HCNS/Admin/Kế toán cấp phát/thu hồi tài sản.'});
      const cur = (await dbQuery('SELECT * FROM hrm_assets WHERE id=$1 AND is_test=$2',
        [Number(b.id)||0,isTest], 'nhan_vien')).rows[0];
      if (!cur) return send(res,404,{error:'Không tìm thấy tài sản.'});
      const move = hrmClean(b.move,20);
      let next = cur.status, staffId = cur.assigned_staff_id || '', staffName = cur.assigned_name || '';
      let assignedAt = cur.assigned_at || '', returnedAt = cur.returned_at || '';
      if (move === 'assign') {
        const target = findStaff(b.staffId);
        if (!target) return send(res,404,{error:'Không tìm thấy nhân viên nhận tài sản.'});
        if (!['in_stock','returned'].includes(cur.status))
          return send(res,409,{error:'Tài sản đang ' + (HRM_ASSET_STATUSES[cur.status] || cur.status) + ', chưa cấp phát được.'});
        next = 'assigned'; staffId = target.id; staffName = target.name;
        assignedAt = nowFull(); returnedAt = '';
      } else if (move === 'return') {
        if (cur.status !== 'assigned') return send(res,409,{error:'Tài sản không ở trạng thái đang cấp phát.'});
        next = 'returned'; returnedAt = nowFull();
      } else if (['damaged','lost','maintenance','retired','in_stock'].includes(move)) {
        next = move; if (move === 'in_stock') { staffId = ''; staffName = ''; }
      } else return send(res,400,{error:'Thao tác tài sản không hợp lệ.'});
      if ((move === 'damaged' || move === 'lost') && !hrmClean(b.note,300))
        return send(res,400,{error:'Hỏng/mất tài sản phải ghi tình trạng/lý do.'});
      await dbQuery(`UPDATE hrm_assets SET status=$1,assigned_staff_id=$2,assigned_name=$3,
          assigned_at=$4,returned_at=$5,condition_note=$6,updated_by=$7,updated_at=$8 WHERE id=$9`,
        [next,staffId,staffName,assignedAt,returnedAt,
         hrmClean(b.note,500) || cur.condition_note || '',user.name,nowFull(),cur.id], 'nhan_vien');
      await dbQuery(`INSERT INTO hrm_asset_events
          (asset_id,asset_code,staff_id,staff_name,action,note,actor,is_test,at_text)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [cur.id,cur.code,staffId,staffName,move,hrmClean(b.note,500),user.name,isTest,nowFull()],
        'nhan_vien');
      await hrmAudit(req,user,'Tài sản: ' + (HRM_ASSET_STATUSES[next] || next),'asset',cur.code,
        staffId,{status:cur.status},{status:next,staffName},b.note,isTest);
      return send(res,200,{ok:true,status:next});
    }
    if (action === 'insurance-config') {
      if (!['system_admin','hr_admin'].includes(role))
        return send(res,403,{error:'Chỉ Admin/HCNS quản trị cấu hình tỷ lệ BHXH.'});
      const rate = k => (b[k] == null || b[k] === '' ? null : Number(b[k]));
      const value = { employeeRate:rate('employeeRate'), employerRate:rate('employerRate'),
        bhytEmployeeRate:rate('bhytEmployeeRate'), bhytEmployerRate:rate('bhytEmployerRate'),
        bhtnEmployeeRate:rate('bhtnEmployeeRate'), bhtnEmployerRate:rate('bhtnEmployerRate'),
        effectiveFrom:hrmDate(b.effectiveFrom), note:hrmClean(b.note,300) };
      for (const [k,v] of Object.entries(value))
        if (k.endsWith('Rate') && v != null && (!Number.isFinite(v) || v < 0 || v > 100))
          return send(res,400,{error:'Tỷ lệ BHXH phải từ 0 đến 100%.'});
      const before = await hrmInsuranceConfig();
      await dbQuery(`INSERT INTO hrm_config (key,value,version,updated_by,updated_at)
        VALUES ('bhxh_rates',$1::jsonb,1,$2,$3)
        ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value,
          version=hrm_config.version+1,updated_by=EXCLUDED.updated_by,updated_at=EXCLUDED.updated_at`,
        [JSON.stringify(value),user.name,nowFull()], 'nhan_vien');
      await hrmAudit(req,user,'Cấu hình tỷ lệ BHXH','insurance-config','bhxh_rates','',
        before,value,b.reason,isTest);
      return send(res,200,{ok:true,config:await hrmInsuranceConfig()});
    }
    if (action === 'insurance-save' || action === 'insurance-event') {
      if (!hrmCanManage(user) && role !== 'accountant')
        return send(res,403,{error:'Chỉ HCNS/Admin/Kế toán quản lí BHXH.'});
      const target = findStaff(b.staffId);
      if (!target) return send(res,404,{error:'Không tìm thấy nhân viên.'});
      const cur = (await dbQuery('SELECT * FROM hrm_insurance WHERE staff_id=$1 AND is_test=$2',
        [target.id,isTest], 'nhan_vien')).rows[0];
      const kind = action === 'insurance-event'
        ? (HRM_INSURANCE_KINDS[b.kind] ? b.kind : '') : (cur ? 'adjust_base' : 'enroll');
      if (!kind) return send(res,400,{error:'Loại tăng/giảm BHXH không hợp lệ.'});
      const oldBase = cur ? hrmNum(cur.salary_base) : 0;
      const newBase = b.salaryBase == null || b.salaryBase === '' ? oldBase : hrmNum(b.salaryBase);
      if (newBase < 0) return send(res,400,{error:'Mức đóng BHXH không hợp lệ.'});
      let status = cur ? cur.status : 'not_enrolled';
      if (['enroll','increase','resume'].includes(kind)) status = 'enrolled';
      else if (kind === 'decrease' || kind === 'stop') status = 'stopped';
      else if (kind === 'suspend') status = 'suspended';
      if (b.status && ['not_enrolled','enrolled','suspended','stopped'].includes(b.status)
          && action === 'insurance-save') status = b.status;
      const eff = hrmDate(b.effectiveDate) || todayKey();
      await dbQuery(`INSERT INTO hrm_insurance
          (staff_id,employee_code,staff_name,dept,bo_phan,insurance_no,status,enrolled_from,
           salary_base,note,is_test,created_by,created_at,updated_by,updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$12,$13)
        ON CONFLICT (staff_id,is_test) DO UPDATE SET employee_code=EXCLUDED.employee_code,
          staff_name=EXCLUDED.staff_name,dept=EXCLUDED.dept,bo_phan=EXCLUDED.bo_phan,
          insurance_no=CASE WHEN EXCLUDED.insurance_no<>'' THEN EXCLUDED.insurance_no ELSE hrm_insurance.insurance_no END,
          status=EXCLUDED.status,
          enrolled_from=CASE WHEN EXCLUDED.enrolled_from<>'' THEN EXCLUDED.enrolled_from ELSE hrm_insurance.enrolled_from END,
          salary_base=EXCLUDED.salary_base,note=EXCLUDED.note,
          updated_by=EXCLUDED.updated_by,updated_at=EXCLUDED.updated_at`,
        [target.id,target.employeeCode,target.name,target.dept,target.boPhan,
         hrmClean(b.insuranceNo,40),status,hrmDate(b.enrolledFrom) || (status === 'enrolled' ? eff : ''),
         newBase,hrmClean(b.note,500),isTest,user.name,nowFull()], 'nhan_vien');
      await dbQuery(`INSERT INTO hrm_insurance_events
          (staff_id,employee_code,staff_name,kind,effective_date,old_base,new_base,reason,actor,is_test,at_text)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [target.id,target.employeeCode,target.name,kind,eff,oldBase,newBase,
         hrmClean(b.reason,500),user.name,isTest,nowFull()], 'nhan_vien');
      await hrmAudit(req,user,'BHXH: ' + HRM_INSURANCE_KINDS[kind],'insurance',
        target.employeeCode,target.id,{status:cur?cur.status:'',base:oldBase},
        {status,base:newBase,effectiveDate:eff},b.reason,isTest);
      return send(res,200,{ok:true,status,salaryBase:newBase});
    }
    /* ===== HRM đợt 3 v50 actions: lương tách tạo/duyệt/thanh toán ===== */
    if (String(action).startsWith('payroll-') || String(action).startsWith('salary-')
        || action === 'payslip-query-create') {
      const grants = await hrmPayrollGrants(isTest);
      const canDetail = hrmPayrollCanDetail(user, grants);
      const err = (status, message) => send(res, status, { error:message });
      const periodOf = async () => hrmPayrollPeriodRow(b.periodId || b.id, isTest);
      const editable = p => p && !['approved','paid','locked'].includes(p.status);
      if (action === 'salary-access-grant' || action === 'salary-access-revoke') {
        if (!['system_admin','director'].includes(role))
          return err(403,'Chỉ Admin/Giám đốc cấp/thu hồi quyền lương chi tiết.');
        const target = findStaff(b.staffId);
        if (!target) return err(404,'Không tìm thấy nhân viên.');
        const targetRole = hrmRoleOf(state.staff.find(s => String(s.id) === String(target.id))
          || { dept:target.dept, role:target.role });
        if (action === 'salary-access-grant'
            && !['hr','hr_admin','accountant'].includes(targetRole))
          return err(403,'Quyền lương chi tiết chỉ cấp cho HCNS/Kế toán; quản lí bộ phận không xem lương chi tiết.');
        if (action === 'salary-access-grant') {
          await dbQuery(`INSERT INTO hrm_salary_access
              (staff_id,staff_name,active,note,is_test,granted_by,granted_at,revoked_by,revoked_at)
            VALUES ($1,$2,true,$3,$4,$5,$6,'','')
            ON CONFLICT (staff_id,is_test) DO UPDATE SET staff_name=EXCLUDED.staff_name,
              active=true,note=EXCLUDED.note,granted_by=EXCLUDED.granted_by,
              granted_at=EXCLUDED.granted_at,revoked_by='',revoked_at=''`,
            [target.id,target.name,hrmClean(b.note,300),isTest,user.name,nowFull()], 'nhan_vien');
        } else {
          await dbQuery(`UPDATE hrm_salary_access SET active=false,revoked_by=$1,revoked_at=$2
            WHERE staff_id=$3 AND is_test=$4`, [user.name,nowFull(),target.id,isTest], 'nhan_vien');
        }
        await hrmAudit(req,user,action === 'salary-access-grant'
          ? 'Cấp quyền lương chi tiết' : 'Thu hồi quyền lương chi tiết',
          'salary-access',target.employeeCode,target.id,{},{target:target.name},b.note,isTest);
        return send(res,200,{ok:true});
      }
      if (action === 'payroll-config-save' || action === 'payroll-config-restore') {
        if (!['system_admin','hr_admin'].includes(role))
          return err(403,'Chỉ Admin/HCNS quản trị cấu hình công thức lương.');
        let value;
        if (action === 'payroll-config-restore') {
          const h = (await dbQuery(`SELECT * FROM hrm_payroll_config_history
              WHERE is_test=$1 AND version=$2`, [isTest, Number(b.version) || 0],
            'nhan_vien')).rows[0];
          if (!h) return err(404,'Không tìm thấy phiên bản công thức để khôi phục.');
          value = h.value || {};
        } else {
          const num = k => (b[k] == null || b[k] === '' ? null : Number(b[k]));
          value = { standardWorkDays:num('standardWorkDays'),
            standardHoursPerDay:num('standardHoursPerDay'),
            overtimeRate:num('overtimeRate'),
            attendanceBonusAmount:num('attendanceBonusAmount'),
            attendanceBonusMinDays:num('attendanceBonusMinDays'),
            attendanceBonusMaxLate:num('attendanceBonusMaxLate'),
            attendanceBonusRequireFull:b.attendanceBonusRequireFull === true,
            lateDeductionPerMinute:num('lateDeductionPerMinute'),
            roundingStep:num('roundingStep'),
            effectiveFrom:hrmDate(b.effectiveFrom), note:hrmClean(b.note,300) };
          for (const [k,v] of Object.entries(value))
            if (typeof v === 'number' && (!Number.isFinite(v) || v < 0))
              return err(400,'Công thức lương: ' + k + ' phải là số không âm hoặc để trống.');
        }
        const before = await hrmPayrollConfig(isTest);
        const key = isTest ? 'payroll_formula_test' : 'payroll_formula';
        const upd = await dbQuery(`INSERT INTO hrm_config (key,value,version,updated_by,updated_at)
            VALUES ($1,$2::jsonb,1,$3,$4)
            ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value,
              version=hrm_config.version+1,updated_by=EXCLUDED.updated_by,
              updated_at=EXCLUDED.updated_at RETURNING version`,
          [key,JSON.stringify(value),user.name,nowFull()], 'nhan_vien');
        const version = Number(upd.rows[0].version) || 1;
        await dbQuery(`INSERT INTO hrm_payroll_config_history
            (version,value,effective_from,note,actor,is_test,at_text)
          VALUES ($1,$2::jsonb,$3,$4,$5,$6,$7)
          ON CONFLICT (version,is_test) DO NOTHING`,
          [version,JSON.stringify(value),hrmDate(value.effectiveFrom),
           hrmClean(value.note || b.reason,300),user.name,isTest,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,action === 'payroll-config-restore'
          ? 'Khôi phục công thức lương thành phiên bản mới' : 'Cấu hình công thức lương',
          'payroll-config',key,'',before,{...value,version},b.reason || b.note,isTest);
        return send(res,200,{ok:true,version,config:await hrmPayrollConfig(isTest)});
      }
      if (action === 'salary-profile-save') {
        if (!hrmCanManage(user))
          return err(403,'Chỉ HCNS/Admin lập cấu trúc lương; Kế toán không sửa hồ sơ/cấu trúc gốc.');
        const target = findStaff(b.staffId);
        if (!target) return err(404,'Không tìm thấy nhân viên.');
        const base = hrmNum(b.baseSalary);
        if (!(base > 0)) return err(400,'Chưa nhập lương cơ bản lớn hơn 0.');
        const allowances = (Array.isArray(b.allowances) ? b.allowances
          : hrmClean(b.allowances,1000).split(/[;\n]/).map(s => {
              const m = s.split(/[:=]/); return { name:(m[0] || '').trim(),
                amount:Number(String(m[1] || '').replace(/[^\d.-]/g,'')) || 0 }; }))
          .map(a => ({ name:hrmClean(a.name,80), amount:hrmNum(a.amount) }))
          .filter(a => a.name && a.amount);
        const r = await dbQuery(`INSERT INTO hrm_salary_profiles
            (staff_id,employee_code,staff_name,dept,bo_phan,base_salary,allowances,
             effective_from,status,note,is_test,created_by,created_at,updated_by,updated_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,'pending_approval',$9,$10,$11,$12,$11,$12)
          RETURNING id`,
          [target.id,target.employeeCode,target.name,target.dept,target.boPhan,base,
           JSON.stringify(allowances),hrmDate(b.effectiveFrom) || todayKey(),
           hrmClean(b.note,500),isTest,user.name,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,'Lập cấu trúc lương chờ duyệt','salary-profile',r.rows[0].id,
          target.id,{},{baseSalary:base,allowances},b.note,isTest);
        return send(res,200,{ok:true,id:Number(r.rows[0].id),status:'pending_approval'});
      }
      if (action === 'salary-profile-decide') {
        if (!['system_admin','director','hr_admin'].includes(role))
          return err(403,'Chỉ Giám đốc/HCNS quản trị/Admin duyệt cấu trúc lương.');
        const cur = (await dbQuery('SELECT * FROM hrm_salary_profiles WHERE id=$1 AND is_test=$2',
          [Number(b.id) || 0,isTest], 'nhan_vien')).rows[0];
        if (!cur) return err(404,'Không tìm thấy cấu trúc lương.');
        if (cur.status !== 'pending_approval')
          return err(409,'Cấu trúc lương không ở trạng thái chờ duyệt.');
        if (String(cur.staff_id) === String(user.id) || cur.created_by === user.name)
          return err(403,'Không tự duyệt cấu trúc lương của mình/bản mình lập.');
        const approve = b.approve !== false;
        if (!approve && !hrmClean(b.reason,300))
          return err(400,'Từ chối cấu trúc lương phải ghi lý do.');
        const next = approve ? 'active' : 'rejected';
        await dbQuery(`UPDATE hrm_salary_profiles SET status=$1,approved_by=$2,approved_at=$3,
            updated_by=$2,updated_at=$3 WHERE id=$4`, [next,user.name,nowFull(),cur.id], 'nhan_vien');
        if (approve) await dbQuery(`UPDATE hrm_salary_profiles SET status='superseded',
            updated_by=$1,updated_at=$2 WHERE staff_id=$3 AND is_test=$4
            AND status='active' AND id<>$5`,
          [user.name,nowFull(),cur.staff_id,isTest,cur.id], 'nhan_vien');
        await hrmAudit(req,user,approve ? 'Duyệt cấu trúc lương' : 'Từ chối cấu trúc lương',
          'salary-profile',cur.id,cur.staff_id,{status:cur.status},{status:next},b.reason,isTest);
        return send(res,200,{ok:true,status:next});
      }
      if (action === 'payroll-period-create') {
        if (!hrmCanManage(user) && role !== 'accountant')
          return err(403,'Chỉ HCNS/Admin/Kế toán mở kỳ lương.');
        const from = hrmDate(b.fromDate), to = hrmDate(b.toDate);
        if (!from || !to || to < from) return err(400,'Khoảng kỳ lương chưa đúng.');
        const code = hrmClean(b.code,40) || ('LUONG-' + from.slice(0,7));
        const dup = (await dbQuery(`SELECT id FROM hrm_payroll_periods
            WHERE code=$1 AND is_test=$2 LIMIT 1`, [code,isTest], 'nhan_vien')).rows[0];
        if (dup) return err(409,'Mã kỳ lương ' + code + ' đã tồn tại.');
        const r = await dbQuery(`INSERT INTO hrm_payroll_periods
            (code,name,from_date,to_date,status,is_test,created_by,created_at,updated_at)
          VALUES ($1,$2,$3,$4,'open',$5,$6,$7,$7) RETURNING *`,
          [code,hrmClean(b.name,160) || ('Kỳ lương ' + from + ' – ' + to),from,to,
           isTest,user.name,nowFull()], 'nhan_vien');
        await hrmPayrollEvent(r.rows[0].id,user,'create','Mở kỳ lương ' + code,{},{from,to},isTest);
        await hrmAudit(req,user,'Mở kỳ lương','payroll-period',code,'',{},{from,to},b.reason,isTest);
        return send(res,200,{ok:true,period:hrmPayrollPeriodPublic(r.rows[0],canDetail)});
      }
      const period = await periodOf();
      if (!period && action !== 'payroll-query-answer')
        return err(404,'Không tìm thấy kỳ lương.');
      if (action === 'payroll-manager-confirm') {
        if (role !== 'manager' && role !== 'system_admin')
          return err(403,'Quản lí bộ phận xác nhận vận hành kỳ lương của bộ phận mình.');
        if (!editable(period)) return err(409,'Kỳ lương đã duyệt/khóa, không xác nhận thêm.');
        const dept = role === 'manager' ? user.dept : hrmClean(b.dept,40);
        if (!dept) return err(400,'Chưa rõ bộ phận xác nhận.');
        const confirms = (Array.isArray(period.manager_confirms) ? period.manager_confirms : [])
          .filter(x => x.dept !== dept);
        confirms.push({ dept, by:user.name, at:nowFull(), note:hrmClean(b.note,300) });
        await dbQuery(`UPDATE hrm_payroll_periods SET manager_confirms=$1::jsonb,updated_at=$2
          WHERE id=$3`, [JSON.stringify(confirms),nowFull(),period.id], 'nhan_vien');
        await hrmPayrollEvent(period.id,user,'manager-confirm',
          'Quản lí xác nhận vận hành bộ phận ' + dept,{},{dept},isTest);
        await hrmAudit(req,user,'Quản lí xác nhận vận hành kỳ lương','payroll-period',
          period.code,'',{},{dept},b.note,isTest);
        return send(res,200,{ok:true,managerConfirms:confirms});
      }
      if (action === 'payroll-attendance-adjust') {
        if (!hrmCanManage(user)) return err(403,'Chỉ HCNS/Admin điều chỉnh công chốt lương.');
        if (period.status !== 'open')
          return err(409,'Công đã chốt; mở lại chốt công trước khi điều chỉnh.');
        const target = findStaff(b.staffId);
        if (!target) return err(404,'Không tìm thấy nhân viên.');
        if (!hrmClean(b.reason,300)) return err(400,'Điều chỉnh công phải ghi lý do.');
        await dbQuery(`INSERT INTO hrm_payroll_attendance
            (period_id,staff_id,employee_code,staff_name,dept,bo_phan,work_days,
             paid_leave_days,unpaid_days,overtime_hours,late_count,late_minutes,
             source,note,is_test,updated_by,updated_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'manual',$13,$14,$15,$16)
          ON CONFLICT (period_id,staff_id,is_test) DO UPDATE SET
            work_days=EXCLUDED.work_days,paid_leave_days=EXCLUDED.paid_leave_days,
            unpaid_days=EXCLUDED.unpaid_days,overtime_hours=EXCLUDED.overtime_hours,
            late_count=EXCLUDED.late_count,late_minutes=EXCLUDED.late_minutes,
            source='manual',note=EXCLUDED.note,updated_by=EXCLUDED.updated_by,
            updated_at=EXCLUDED.updated_at`,
          [period.id,target.id,target.employeeCode,target.name,target.dept,target.boPhan,
           Math.max(0,Number(b.workDays) || 0),Math.max(0,Number(b.paidLeaveDays) || 0),
           Math.max(0,Number(b.unpaidDays) || 0),Math.max(0,Number(b.overtimeHours) || 0),
           Math.max(0,Math.round(Number(b.lateCount) || 0)),
           Math.max(0,Math.round(Number(b.lateMinutes) || 0)),
           hrmClean(b.reason,500),isTest,user.name,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,'Điều chỉnh công chốt lương','payroll-attendance',
          period.code,target.id,{},{workDays:b.workDays,overtimeHours:b.overtimeHours},
          b.reason,isTest);
        return send(res,200,{ok:true});
      }
      if (action === 'payroll-attendance-lock' || action === 'payroll-attendance-unlock') {
        if (!hrmCanManage(user)) return err(403,'Chỉ HCNS/Admin chốt/mở chốt công.');
        if (action === 'payroll-attendance-unlock') {
          if (!['system_admin','hr_admin'].includes(role))
            return err(403,'Chỉ Admin/HCNS quản trị mở lại chốt công.');
          if (!['attendance_locked','calculated','reconciled','rejected'].includes(period.status))
            return err(409,'Kỳ lương không ở trạng thái mở lại chốt công được.');
          if (!hrmClean(b.reason,300)) return err(400,'Mở lại chốt công phải ghi lý do.');
          await dbQuery(`UPDATE hrm_payroll_periods SET status='open',updated_at=$1 WHERE id=$2`,
            [nowFull(),period.id], 'nhan_vien');
          await hrmPayrollEvent(period.id,user,'attendance-unlock','Mở lại chốt công',
            {status:period.status},{status:'open'},isTest);
          await hrmAudit(req,user,'Mở lại chốt công kỳ lương','payroll-period',period.code,
            '',{status:period.status},{status:'open'},b.reason,isTest);
          return send(res,200,{ok:true,status:'open'});
        }
        if (!hrmPayrollFlowOk(period.status,action))
          return err(409,'Kỳ lương đang ' + (HRM_PAYROLL_STATUSES[period.status] || period.status)
            + ', chưa chốt công được.');
        const active = people.filter(x => x.active);
        const auto = await hrmPayrollAutoAttendance(period, active, isTest);
        const manual = new Map((await dbQuery(`SELECT * FROM hrm_payroll_attendance
            WHERE period_id=$1 AND is_test=$2 AND source='manual'`,
          [period.id,isTest], 'nhan_vien')).rows.map(r => [String(r.staff_id),r]));
        for (const p of active) {
          if (manual.has(String(p.id))) continue;
          const a = auto.get(String(p.id)) || {};
          await dbQuery(`INSERT INTO hrm_payroll_attendance
              (period_id,staff_id,employee_code,staff_name,dept,bo_phan,work_days,
               paid_leave_days,unpaid_days,overtime_hours,late_count,late_minutes,
               source,note,is_test,updated_by,updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'auto',$13,$14,$15,$16)
            ON CONFLICT (period_id,staff_id,is_test) DO UPDATE SET
              work_days=EXCLUDED.work_days,paid_leave_days=EXCLUDED.paid_leave_days,
              unpaid_days=EXCLUDED.unpaid_days,overtime_hours=EXCLUDED.overtime_hours,
              late_count=EXCLUDED.late_count,late_minutes=EXCLUDED.late_minutes,
              source='auto',updated_by=EXCLUDED.updated_by,updated_at=EXCLUDED.updated_at`,
            [period.id,p.id,p.employeeCode,p.name,p.dept,p.boPhan,
             a.workDays || 0,a.paidLeaveDays || 0,a.unpaidDays || 0,a.overtimeHours || 0,
             a.lateCount || 0,a.lateMinutes || 0,
             isTest ? 'TEST: công tự động 0, HCNS nhập tay trước chốt' : 'Từ chấm công gốc + lịch/điều chỉnh đã duyệt',
             isTest,user.name,nowFull()], 'nhan_vien');
        }
        const version = (Number(period.attendance_version) || 0) + 1;
        await dbQuery(`UPDATE hrm_payroll_periods SET status='attendance_locked',
            attendance_locked_by=$1,attendance_locked_at=$2,attendance_version=$3,updated_at=$2
          WHERE id=$4`, [user.name,nowFull(),version,period.id], 'nhan_vien');
        await hrmPayrollEvent(period.id,user,'attendance-lock',
          'HCNS chốt công ' + active.length + ' người, phiên bản ' + version,
          {status:period.status},{status:'attendance_locked',version},isTest);
        await hrmAudit(req,user,'HCNS chốt công kỳ lương','payroll-period',period.code,
          '',{status:period.status},{people:active.length,version},b.reason,isTest);
        return send(res,200,{ok:true,status:'attendance_locked',people:active.length,version});
      }
      if (action === 'payroll-item-save' || action === 'payroll-item-delete') {
        if (!hrmCanManage(user) && !(role === 'accountant' && canDetail))
          return err(403,'Chỉ HCNS/Admin hoặc Kế toán có quyền lương chi tiết nhập thưởng/khấu trừ kỳ.');
        if (!editable(period) || period.status === 'pending_approval')
          return err(409,'Kỳ lương đã trình duyệt/duyệt/khóa, không sửa khoản kỳ.');
        if (action === 'payroll-item-delete') {
          await dbQuery('DELETE FROM hrm_payroll_items WHERE id=$1 AND period_id=$2 AND is_test=$3',
            [Number(b.itemId) || 0,period.id,isTest], 'nhan_vien');
          await hrmAudit(req,user,'Xóa khoản thưởng/khấu trừ kỳ','payroll-item',b.itemId,
            '',{},{period:period.code},b.reason,isTest);
          return send(res,200,{ok:true});
        }
        const target = findStaff(b.staffId);
        const kind = HRM_PAYROLL_ITEM_KINDS[b.kind] ? b.kind : '';
        const amount = hrmNum(b.amount);
        if (!target || !kind || !(amount > 0))
          return err(400,'Chọn nhân viên, loại khoản và số tiền lớn hơn 0.');
        const r = await dbQuery(`INSERT INTO hrm_payroll_items
            (period_id,staff_id,employee_code,staff_name,kind,amount,reason,is_test,
             created_by,created_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
          [period.id,target.id,target.employeeCode,target.name,kind,amount,
           hrmClean(b.reason,500),isTest,user.name,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,'Nhập ' + HRM_PAYROLL_ITEM_KINDS[kind] + ' kỳ lương',
          'payroll-item',r.rows[0].id,target.id,{},{kind,amount,period:period.code},
          b.reason,isTest);
        return send(res,200,{ok:true,id:Number(r.rows[0].id)});
      }
      if (action === 'payroll-calculate') {
        if (!(role === 'accountant' && canDetail) && role !== 'system_admin')
          return err(403,'Kế toán có quyền lương chi tiết mới tính lương; HCNS chốt công, không tự tính/duyệt lương.');
        if (!hrmPayrollFlowOk(period.status,action))
          return err(409,'HCNS chốt công trước, Kế toán mới tính lương được.');
        const cfg = await hrmPayrollConfig(isTest);
        if (!cfg.configured)
          return err(409,'Chưa cấu hình công thức lương (ngày công chuẩn). Admin/HCNS quản trị cấu hình trước, hệ thống không tự điền tỷ lệ.');
        const attRows = (await dbQuery(`SELECT * FROM hrm_payroll_attendance
            WHERE period_id=$1 AND is_test=$2 ORDER BY bo_phan,staff_name`,
          [period.id,isTest], 'nhan_vien')).rows;
        if (!attRows.length) return err(409,'Chưa có bảng công đã chốt.');
        const profiles = new Map((await dbQuery(`SELECT * FROM hrm_salary_profiles
            WHERE is_test=$1 AND status='active' AND effective_from<=$2
            ORDER BY effective_from DESC,id DESC`, [isTest,period.to_date], 'nhan_vien')).rows
          .reduce((m,r) => { if (!m.has(String(r.staff_id))) m.set(String(r.staff_id),r); return m; },
            new Map()));
        const items = (await dbQuery(`SELECT * FROM hrm_payroll_items
            WHERE period_id=$1 AND is_test=$2`, [period.id,isTest], 'nhan_vien')).rows;
        const insurance = new Map((await dbQuery(`SELECT * FROM hrm_insurance
            WHERE is_test=$1 AND status='enrolled'`, [isTest], 'nhan_vien')).rows
          .map(r => [String(r.staff_id),r]));
        const insCfg = await hrmInsuranceConfig();
        const lines = [];
        for (const a of attRows) {
          const prof = profiles.get(String(a.staff_id));
          const ins = insurance.get(String(a.staff_id));
          const calc = hrmPayrollCalcLine({
            workDays:Number(a.work_days) || 0,
            paidLeaveDays:Number(a.paid_leave_days) || 0,
            unpaidDays:Number(a.unpaid_days) || 0,
            overtimeHours:Number(a.overtime_hours) || 0,
            lateCount:Number(a.late_count) || 0, lateMinutes:Number(a.late_minutes) || 0,
            baseSalary:prof ? hrmNum(prof.base_salary) : 0,
            allowances:prof && Array.isArray(prof.allowances) ? prof.allowances : [],
            items:items.filter(x => String(x.staff_id) === String(a.staff_id))
              .map(x => ({ kind:x.kind, amount:hrmNum(x.amount), reason:x.reason })),
            insuranceBase:ins ? hrmNum(ins.salary_base) : 0 }, cfg, insCfg);
          lines.push({ staffId:String(a.staff_id), employeeCode:a.employee_code,
            name:a.staff_name, dept:a.dept, boPhan:a.bo_phan,
            workDays:Number(a.work_days) || 0,
            paidLeaveDays:Number(a.paid_leave_days) || 0,
            unpaidDays:Number(a.unpaid_days) || 0,
            overtimeHours:Number(a.overtime_hours) || 0,
            lateCount:Number(a.late_count) || 0, lateMinutes:Number(a.late_minutes) || 0,
            baseSalary:prof ? hrmNum(prof.base_salary) : 0, ...calc });
        }
        const totals = hrmPayrollTotals(lines);
        for (const l of lines) {
          await dbQuery(`INSERT INTO hrm_payroll_lines
              (period_id,staff_id,employee_code,staff_name,dept,bo_phan,work_days,
               paid_leave_days,unpaid_days,paid_days,overtime_hours,late_count,late_minutes,
               base_salary,salary_amount,allowances,allowance_total,item_allowance,bonus,
               attendance_bonus,overtime_amount,deductions,deduction_total,
               insurance_employee,insurance_employer,gross,net,employer_cost,warnings,
               status,is_test,created_at,updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::jsonb,$17,$18,$19,
               $20,$21,$22::jsonb,$23,$24,$25,$26,$27,$28,$29::jsonb,'calculated',$30,$31,$31)
            ON CONFLICT (period_id,staff_id,is_test) DO UPDATE SET
              employee_code=EXCLUDED.employee_code,staff_name=EXCLUDED.staff_name,
              dept=EXCLUDED.dept,bo_phan=EXCLUDED.bo_phan,work_days=EXCLUDED.work_days,
              paid_leave_days=EXCLUDED.paid_leave_days,unpaid_days=EXCLUDED.unpaid_days,
              paid_days=EXCLUDED.paid_days,overtime_hours=EXCLUDED.overtime_hours,
              late_count=EXCLUDED.late_count,late_minutes=EXCLUDED.late_minutes,
              base_salary=EXCLUDED.base_salary,salary_amount=EXCLUDED.salary_amount,
              allowances=EXCLUDED.allowances,allowance_total=EXCLUDED.allowance_total,
              item_allowance=EXCLUDED.item_allowance,bonus=EXCLUDED.bonus,
              attendance_bonus=EXCLUDED.attendance_bonus,
              overtime_amount=EXCLUDED.overtime_amount,deductions=EXCLUDED.deductions,
              deduction_total=EXCLUDED.deduction_total,
              insurance_employee=EXCLUDED.insurance_employee,
              insurance_employer=EXCLUDED.insurance_employer,gross=EXCLUDED.gross,
              net=EXCLUDED.net,employer_cost=EXCLUDED.employer_cost,
              warnings=EXCLUDED.warnings,status='calculated',updated_at=EXCLUDED.updated_at`,
            [period.id,l.staffId,l.employeeCode,l.name,l.dept,l.boPhan,l.workDays,
             l.paidLeaveDays,l.unpaidDays,l.paidDays,l.overtimeHours,l.lateCount,l.lateMinutes,
             l.baseSalary,l.salaryAmount,JSON.stringify(l.allowances),l.allowanceTotal,
             l.itemAllowance,l.bonus,l.attendanceBonus,l.overtimeAmount,
             JSON.stringify(l.deductions),l.deductionTotal,l.insuranceEmployee,
             l.insuranceEmployer,l.gross,l.net,l.employerCost,JSON.stringify(l.warnings),
             isTest,nowFull()], 'nhan_vien');
        }
        const calcVersion = (Number(period.calc_version) || 0) + 1;
        await dbQuery(`UPDATE hrm_payroll_periods SET status='calculated',
            calculated_by=$1,calculated_at=$2,calc_version=$3,formula_version=$4,
            formula_snapshot=$5::jsonb,totals=$6::jsonb,reconcile_report='{}'::jsonb,
            updated_at=$2 WHERE id=$7`,
          [user.name,nowFull(),calcVersion,cfg.version,JSON.stringify(cfg),
           JSON.stringify(totals),period.id], 'nhan_vien');
        await hrmPayrollEvent(period.id,user,'calculate',
          'Kế toán tính lương lần ' + calcVersion + ', công thức bản ' + cfg.version,
          {status:period.status},{status:'calculated',totals},isTest);
        await hrmAudit(req,user,'Kế toán tính lương','payroll-period',period.code,'',
          {status:period.status},{calcVersion,formulaVersion:cfg.version,totals},b.reason,isTest);
        return send(res,200,{ok:true,status:'calculated',calcVersion,totals});
      }
      if (action === 'payroll-reconcile') {
        if (!(role === 'accountant' && canDetail) && role !== 'system_admin')
          return err(403,'Kế toán có quyền lương chi tiết mới đối chiếu lương.');
        if (!hrmPayrollFlowOk(period.status,action))
          return err(409,'Tính lương xong mới đối chiếu được.');
        const lineRows = (await dbQuery(`SELECT * FROM hrm_payroll_lines
            WHERE period_id=$1 AND is_test=$2`, [period.id,isTest], 'nhan_vien')).rows
          .map(r => hrmPayrollLinePublic(r,true,false));
        const report = hrmPayrollReconcile(lineRows, period.totals || {});
        const next = report.ok ? 'reconciled' : 'calculated';
        await dbQuery(`UPDATE hrm_payroll_periods SET status=$1,reconcile_report=$2::jsonb,
            reconciled_by=$3,reconciled_at=$4,updated_at=$4 WHERE id=$5`,
          [next,JSON.stringify(report),user.name,nowFull(),period.id], 'nhan_vien');
        await hrmPayrollEvent(period.id,user,'reconcile',
          report.ok ? 'Đối chiếu khớp' : 'Đối chiếu còn lỗi: ' + report.errors.join('; '),
          {status:period.status},{status:next,report},isTest);
        await hrmAudit(req,user,'Kế toán đối chiếu lương','payroll-period',period.code,'',
          {},{ok:report.ok,errors:report.errors,warnings:report.warnings.length},b.reason,isTest);
        return send(res,200,{ok:report.ok,status:next,report});
      }
      if (action === 'payroll-submit') {
        if (!(role === 'accountant' && canDetail) && role !== 'system_admin')
          return err(403,'Kế toán trình duyệt lương sau đối chiếu.');
        if (!hrmPayrollFlowOk(period.status,action))
          return err(409,'Đối chiếu khớp trước khi trình duyệt lương.');
        await dbQuery(`UPDATE hrm_payroll_periods SET status='pending_approval',
            submitted_by=$1,submitted_at=$2,updated_at=$2 WHERE id=$3`,
          [user.name,nowFull(),period.id], 'nhan_vien');
        await hrmPayrollEvent(period.id,user,'submit','Trình duyệt lương',
          {status:period.status},{status:'pending_approval'},isTest);
        await hrmAudit(req,user,'Trình duyệt lương','payroll-period',period.code,'',
          {},{totals:period.totals || {}},b.reason,isTest);
        if (!isTest) await attNotify(state.staff.filter(s => s.active && isDirector(s))
          .map(s => s.name), user.name,
          `Kỳ lương ${period.code} đã đối chiếu, chờ cấp thẩm quyền duyệt.`).catch(() => {});
        return send(res,200,{ok:true,status:'pending_approval'});
      }
      if (action === 'payroll-approve') {
        if (!['system_admin','director'].includes(role))
          return err(403,'Cấp thẩm quyền duyệt lương: Giám đốc/Admin. HCNS/Kế toán không tự duyệt lương.');
        if (!hrmPayrollFlowOk(period.status,action))
          return err(409,'Kỳ lương không ở trạng thái chờ duyệt.');
        if (period.calculated_by === user.name || period.submitted_by === user.name)
          return err(403,'Người tính/trình lương không tự duyệt lương.');
        const approve = b.approve !== false;
        if (!approve && !hrmClean(b.reason,300))
          return err(400,'Từ chối duyệt lương phải ghi lý do.');
        const next = approve ? 'approved' : 'rejected';
        await dbQuery(`UPDATE hrm_payroll_periods SET status=$1,approved_by=$2,
            approved_at=$3,approve_note=$4,updated_at=$3 WHERE id=$5`,
          [next,user.name,nowFull(),hrmClean(b.reason,500),period.id], 'nhan_vien');
        await dbQuery(`UPDATE hrm_payroll_lines SET status=$1,updated_at=$2
          WHERE period_id=$3 AND is_test=$4`, [next,nowFull(),period.id,isTest], 'nhan_vien');
        await hrmPayrollEvent(period.id,user,approve ? 'approve' : 'reject',
          approve ? 'Duyệt lương' : 'Từ chối duyệt lương: ' + hrmClean(b.reason,300),
          {status:period.status},{status:next},isTest);
        await hrmAudit(req,user,approve ? 'Duyệt lương' : 'Từ chối duyệt lương',
          'payroll-period',period.code,'',{status:period.status},{status:next},b.reason,isTest);
        return send(res,200,{ok:true,status:next});
      }
      if (action === 'payroll-pay') {
        if (!(role === 'accountant' && canDetail) && role !== 'system_admin')
          return err(403,'Kế toán có quyền lương chi tiết thanh toán lương; HCNS không mặc nhiên thanh toán.');
        if (!hrmPayrollFlowOk(period.status,action))
          return err(409,'Duyệt lương xong mới thanh toán được.');
        if (period.approved_by === user.name)
          return err(403,'Tách duyệt và thanh toán: người duyệt lương không thanh toán kỳ này.');
        await dbQuery(`UPDATE hrm_payroll_periods SET status='paid',paid_by=$1,paid_at=$2,
            payment_ref=$3,updated_at=$2 WHERE id=$4`,
          [user.name,nowFull(),hrmClean(b.paymentRef,200),period.id], 'nhan_vien');
        await dbQuery(`UPDATE hrm_payroll_lines SET status='paid',updated_at=$1
          WHERE period_id=$2 AND is_test=$3`, [nowFull(),period.id,isTest], 'nhan_vien');
        await hrmPayrollEvent(period.id,user,'pay','Thanh toán lương',
          {status:period.status},{status:'paid',paymentRef:hrmClean(b.paymentRef,200)},isTest);
        await hrmAudit(req,user,'Thanh toán lương','payroll-period',period.code,'',
          {status:period.status},{status:'paid'},b.reason,isTest);
        if (!isTest) {
          const names = (await dbQuery(`SELECT staff_name FROM hrm_payroll_lines
              WHERE period_id=$1 AND is_test=false`, [period.id], 'nhan_vien')).rows
            .map(r => r.staff_name);
          await attNotify(names,user.name,
            `Phiếu lương kỳ ${period.code} đã có trong Tài khoản. Thắc mắc lương gửi ngay trên phiếu.`).catch(() => {});
        }
        return send(res,200,{ok:true,status:'paid'});
      }
      if (action === 'payroll-lock' || action === 'payroll-unlock') {
        if (action === 'payroll-lock') {
          if (!['system_admin','director','hr_admin'].includes(role)
              && !(role === 'accountant' && canDetail))
            return err(403,'Không có quyền khóa kỳ lương.');
          if (!hrmPayrollFlowOk(period.status,action))
            return err(409,'Thanh toán xong mới khóa kỳ lương.');
          await dbQuery(`UPDATE hrm_payroll_periods SET status='locked',locked_by=$1,
              locked_at=$2,updated_at=$2 WHERE id=$3`, [user.name,nowFull(),period.id], 'nhan_vien');
          await dbQuery(`UPDATE hrm_payroll_lines SET status='locked',updated_at=$1
            WHERE period_id=$2 AND is_test=$3`, [nowFull(),period.id,isTest], 'nhan_vien');
          await hrmPayrollEvent(period.id,user,'lock','Khóa kỳ lương',
            {status:period.status},{status:'locked'},isTest);
          await hrmAudit(req,user,'Khóa kỳ lương','payroll-period',period.code,'',
            {status:period.status},{status:'locked'},b.reason,isTest);
          return send(res,200,{ok:true,status:'locked'});
        }
        if (!['system_admin','director'].includes(role))
          return err(403,'Chỉ Admin/Giám đốc mở khóa kỳ lương.');
        if (period.status !== 'locked') return err(409,'Kỳ lương chưa khóa.');
        if (!hrmClean(b.reason,300)) return err(400,'Mở khóa kỳ lương phải ghi lý do.');
        await dbQuery(`UPDATE hrm_payroll_periods SET status='paid',updated_at=$1 WHERE id=$2`,
          [nowFull(),period.id], 'nhan_vien');
        await hrmPayrollEvent(period.id,user,'unlock','Mở khóa kỳ lương: ' + hrmClean(b.reason,300),
          {status:'locked'},{status:'paid'},isTest);
        await hrmAudit(req,user,'Mở khóa kỳ lương','payroll-period',period.code,'',
          {status:'locked'},{status:'paid'},b.reason,isTest);
        return send(res,200,{ok:true,status:'paid'});
      }
      if (action === 'payslip-query-create') {
        if (!['approved','paid','locked'].includes(period.status))
          return err(409,'Phiếu lương duyệt xong nhân viên mới xem/thắc mắc được.');
        const line = (await dbQuery(`SELECT * FROM hrm_payroll_lines
            WHERE period_id=$1 AND staff_id=$2 AND is_test=$3`,
          [period.id,String(user.id),isTest], 'nhan_vien')).rows[0];
        if (!line) return err(404,'Không có phiếu lương của bạn trong kỳ này.');
        const message = hrmClean(b.message || b.reason,1000);
        if (!message) return err(400,'Chưa nhập nội dung thắc mắc lương.');
        const me = people.find(x => String(x.id) === String(user.id)) || {};
        const r = await dbQuery(`INSERT INTO hrm_payslip_queries
            (period_id,line_id,staff_id,employee_code,staff_name,message,status,is_test,created_at)
          VALUES ($1,$2,$3,$4,$5,$6,'open',$7,$8) RETURNING id`,
          [period.id,line.id,String(user.id),me.employeeCode || line.employee_code,
           user.name,message,isTest,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,'Thắc mắc phiếu lương','payslip-query',r.rows[0].id,
          String(user.id),{},{period:period.code},message,isTest);
        if (!isTest) await attNotify(attAdminNames(),user.name,
          `Thắc mắc lương kỳ ${period.code} từ ${user.name}: ${message}`).catch(() => {});
        return send(res,200,{ok:true,id:Number(r.rows[0].id),status:'open'});
      }
      if (action === 'payroll-query-answer') {
        if (!canDetail && !hrmCanManage(user))
          return err(403,'HCNS/Kế toán có quyền lương trả lời thắc mắc lương.');
        const cur = (await dbQuery('SELECT * FROM hrm_payslip_queries WHERE id=$1 AND is_test=$2',
          [Number(b.queryId || b.id) || 0,isTest], 'nhan_vien')).rows[0];
        if (!cur) return err(404,'Không tìm thấy thắc mắc lương.');
        const answer = hrmClean(b.answer,1000);
        if (!answer) return err(400,'Chưa nhập câu trả lời thắc mắc lương.');
        const next = b.close === true ? 'closed' : 'answered';
        await dbQuery(`UPDATE hrm_payslip_queries SET answer=$1,status=$2,answered_by=$3,
            answered_at=$4 WHERE id=$5`, [answer,next,user.name,nowFull(),cur.id], 'nhan_vien');
        await hrmAudit(req,user,'Trả lời thắc mắc lương','payslip-query',cur.id,cur.staff_id,
          {status:cur.status},{status:next},answer,isTest);
        if (!isTest) await attNotify([cur.staff_name],user.name,
          `Thắc mắc lương của bạn đã được trả lời: ${answer}`).catch(() => {});
        return send(res,200,{ok:true,status:next});
      }
      return err(400,'Thao tác lương chưa hỗ trợ.');
    }
    /* ===== HRM đợt 4 v51 actions ===== */
    if (/^(recruit|candidate|interview|training|kpi|recognition|benefit|asset-maint|asset-check|asset-advanced)-/.test(action)) {
      const err = (status, message) => send(res, status, { error:message });
      const code4 = prefix => prefix + '-' + Date.now().toString(36).toUpperCase()
        + Math.random().toString(36).slice(2,5).toUpperCase();
      const canApprove4 = ['system_admin','director','hr_admin'].includes(role);
      const rowOf = async (table, id) => (await dbQuery(
        `SELECT * FROM ${table} WHERE id=$1 AND is_test=$2`, [Number(id) || 0, isTest], 'nhan_vien')).rows[0] || null;
      /* --- Tuyển dụng: nhu cầu → duyệt → ứng viên → phỏng vấn → tiếp nhận --- */
      if (action === 'recruit-need-create') {
        const boPhan = hrmClean(b.boPhan, 80) || user.boPhan || '';
        const dept = hrmClean(b.dept, 30) || deptOfBoPhan(boPhan).key;
        if (!hrmCanManage(user) && !(role === 'manager' && dept === user.dept))
          return err(403,'Chỉ quản lí đúng bộ phận hoặc HCNS/Admin đề xuất nhu cầu tuyển dụng.');
        const position = hrmClean(b.position || b.title, 120);
        const quantity = Math.max(1, Math.min(100, Number(b.quantity) || 1));
        if (!position || !boPhan) return err(400,'Chưa nhập vị trí/bộ phận cần tuyển.');
        const code = hrmClean(b.code, 40) || code4('TD');
        const r = await dbQuery(`INSERT INTO hrm_recruit_needs
            (code,title,dept,bo_phan,position,quantity,reason,needed_by,status,
             requested_by,requested_by_id,is_test,created_at,updated_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'pending_approval',$9,$10,$11,$12,$12) RETURNING *`,
          [code,hrmClean(b.title,160) || position,dept,boPhan,position,quantity,
           hrmClean(b.reason,500),hrmDate(b.neededBy),user.name,String(user.id),isTest,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,'Đề xuất nhu cầu tuyển dụng','recruit-need',code,'',
          {},{position,boPhan,quantity},b.reason,isTest);
        return send(res,200,{ok:true,id:Number(r.rows[0].id),code,status:'pending_approval'});
      }
      if (action === 'recruit-need-decide' || action === 'recruit-need-close') {
        const need = await rowOf('hrm_recruit_needs', b.id);
        if (!need) return err(404,'Không tìm thấy nhu cầu tuyển dụng.');
        if (action === 'recruit-need-close') {
          if (!hrmCanManage(user) && role !== 'director')
            return err(403,'Chỉ HCNS/Admin/Giám đốc đóng tuyển.');
          if (need.status === 'closed') return err(409,'Nhu cầu này đã đóng tuyển.');
          await dbQuery(`UPDATE hrm_recruit_needs SET status='closed',updated_at=$1 WHERE id=$2`,
            [nowFull(),need.id], 'nhan_vien');
          await hrmAudit(req,user,'Đóng tuyển','recruit-need',need.code,'',
            {status:need.status},{status:'closed'},b.reason,isTest);
          return send(res,200,{ok:true,status:'closed'});
        }
        if (!canApprove4) return err(403,'Chỉ Giám đốc/HCNS quản trị/Admin duyệt nhu cầu tuyển dụng.');
        if (need.status !== 'pending_approval') return err(409,'Nhu cầu không còn chờ duyệt.');
        if (String(need.requested_by_id) === String(user.id))
          return err(403,'Người đề xuất nhu cầu không tự duyệt nhu cầu của mình.');
        const approve = b.approve === true;
        if (!approve && !hrmClean(b.reason,500)) return err(400,'Từ chối nhu cầu tuyển dụng phải ghi lý do.');
        const next = approve ? 'approved' : 'rejected';
        await dbQuery(`UPDATE hrm_recruit_needs SET status=$1,decided_by=$2,decided_at=$3,
            decision_reason=$4,updated_at=$3 WHERE id=$5 AND status='pending_approval'`,
          [next,user.name,nowFull(),hrmClean(b.reason,500),need.id], 'nhan_vien');
        await hrmAudit(req,user,approve ? 'Duyệt nhu cầu tuyển dụng' : 'Từ chối nhu cầu tuyển dụng',
          'recruit-need',need.code,'',{status:need.status},{status:next},b.reason,isTest);
        return send(res,200,{ok:true,status:next});
      }
      if (action === 'candidate-create') {
        const need = await rowOf('hrm_recruit_needs', b.needId);
        if (!need) return err(404,'Không tìm thấy nhu cầu tuyển dụng.');
        if (need.status !== 'approved') return err(409,'Nhu cầu chưa được duyệt/đã đóng, chưa thêm ứng viên.');
        if (!hrmCanManage(user) && !(role === 'manager' && need.dept === user.dept))
          return err(403,'Chỉ HCNS/Admin hoặc quản lí đúng bộ phận thêm ứng viên.');
        const name = hrmClean(b.name, 120);
        if (!name) return err(400,'Chưa nhập tên ứng viên.');
        const r = await dbQuery(`INSERT INTO hrm_candidates
            (need_id,name,phone,email,source,stage,note,is_test,created_by,created_at,updated_by,updated_at)
          VALUES ($1,$2,$3,$4,$5,'applied',$6,$7,$8,$9,$8,$9) RETURNING id`,
          [need.id,name,hrmClean(b.phone,30),hrmClean(b.email,120),hrmClean(b.source,80),
           hrmClean(b.note,500),isTest,user.name,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,'Thêm ứng viên','candidate',r.rows[0].id,'',
          {},{name,need:need.code,position:need.position},b.note,isTest);
        return send(res,200,{ok:true,id:Number(r.rows[0].id),stage:'applied'});
      }
      if (action === 'candidate-stage' || action === 'candidate-hire') {
        const cand = await rowOf('hrm_candidates', b.id);
        if (!cand) return err(404,'Không tìm thấy ứng viên.');
        const need = await rowOf('hrm_recruit_needs', cand.need_id);
        if (!hrmCanManage(user) && !(role === 'manager' && need && need.dept === user.dept))
          return err(403,'Chỉ HCNS/Admin hoặc quản lí đúng bộ phận xử lí ứng viên.');
        if (action === 'candidate-stage') {
          const to = hrmClean(b.stage, 30);
          if (!HRM4_CANDIDATE_STAGES[to] || to === 'hired')
            return err(400,'Giai đoạn ứng viên chưa đúng; tiếp nhận dùng thao tác Tiếp nhận thành hồ sơ.');
          if (!hrmCandidateStageOk(cand.stage, to))
            return err(409,`Không chuyển ứng viên từ ${HRM4_CANDIDATE_STAGES[cand.stage]} sang ${HRM4_CANDIDATE_STAGES[to]}.`);
          if (['rejected','withdrawn'].includes(to) && !hrmClean(b.reason,500))
            return err(400,'Loại ứng viên/ứng viên rút phải ghi lý do.');
          await dbQuery(`UPDATE hrm_candidates SET stage=$1,stage_reason=$2,
              score=COALESCE($3,score),note=CASE WHEN $4<>'' THEN $4 ELSE note END,
              updated_by=$5,updated_at=$6 WHERE id=$7`,
            [to,hrmClean(b.reason,500),b.score == null || b.score === '' ? null : Number(b.score),
             hrmClean(b.note,500),user.name,nowFull(),cand.id], 'nhan_vien');
          await hrmAudit(req,user,'Chuyển giai đoạn ứng viên','candidate',cand.id,'',
            {stage:cand.stage},{stage:to,name:cand.name},b.reason,isTest);
          return send(res,200,{ok:true,stage:to});
        }
        /* Tiếp nhận thành hồ sơ: chỉ HCNS/Admin, ứng viên ở đề nghị
           nhận việc hoặc đã phỏng vấn đạt; tạo đúng một hồ sơ gốc. */
        if (!hrmCanManage(user)) return err(403,'Chỉ HCNS/Admin tiếp nhận ứng viên thành hồ sơ nhân viên.');
        if (cand.staff_id) return err(409,'Ứng viên đã được tiếp nhận thành hồ sơ ' + cand.employee_code + '.');
        const passed = (await dbQuery(`SELECT id FROM hrm_interviews
            WHERE candidate_id=$1 AND is_test=$2 AND result='pass' LIMIT 1`,
          [cand.id,isTest], 'nhan_vien')).rows.length > 0;
        if (cand.stage !== 'offer' && !passed)
          return err(409,'Ứng viên cần ở giai đoạn Đề nghị nhận việc hoặc đã có phỏng vấn đạt trước khi tiếp nhận.');
        if (!need) return err(404,'Không tìm thấy nhu cầu tuyển của ứng viên.');
        const dup = people.find(x => x.active && ((cand.phone && x.phone === cand.phone)
          || x.name.toLowerCase() === String(cand.name).toLowerCase()));
        if (dup) return err(409,'Đã có hồ sơ nhân viên trùng tên/số điện thoại: ' + dup.employeeCode + ' · ' + dup.name + '. Kiểm tra trước khi tiếp nhận.');
        const boPhan = hrmClean(b.boPhan,80) || need.bo_phan;
        if (!departmentNames().includes(boPhan))
          return err(400,`Bộ phận "${boPhan}" chưa có trong danh sách bộ phận — Admin tạo bộ phận trước khi tiếp nhận.`);
        const mx = await dbQuery('SELECT COALESCE(MAX(row_no),1) AS m FROM staff', null, 'nhan_vien');
        const rowNo = (Number(mx.rows[0].m) || 1) + 1;
        const legacyId = 'staff-r' + rowNo;
        const empCode = (isTest ? 'TEST-' : 'VT-') + String(rowNo).padStart(4,'0');
        await dbQuery(`INSERT INTO staff (row_no,legacy_id,full_name,dept,role,pin,status,phone,
            employee_code,attendance_code,is_test,joined)
          VALUES ($1,$2,$3,$4,$5,'','Đang làm',$6,$7,$7,$8,$9)`,
          [rowNo,legacyId,cand.name,boPhan,hrmClean(b.position,120) || need.position,
           cand.phone,empCode,isTest,hrmDate(b.joined) || todayKey()], 'nhan_vien');
        await dbQuery(`UPDATE hrm_candidates SET stage='hired',staff_id=$1,employee_code=$2,
            updated_by=$3,updated_at=$4 WHERE id=$5`,
          [legacyId,empCode,user.name,nowFull(),cand.id], 'nhan_vien');
        const hired = (await dbQuery(`SELECT COUNT(*) AS c FROM hrm_candidates
            WHERE need_id=$1 AND is_test=$2 AND stage='hired'`, [need.id,isTest], 'nhan_vien')).rows[0];
        let needStatus = need.status;
        if ((Number(hired.c) || 0) >= (Number(need.quantity) || 1) && need.status === 'approved') {
          needStatus = 'closed';
          await dbQuery(`UPDATE hrm_recruit_needs SET status='closed',updated_at=$1 WHERE id=$2`,
            [nowFull(),need.id], 'nhan_vien');
        }
        if (!isTest) await pgLoadStaff().catch(() => {});
        await hrmAudit(req,user,'Tiếp nhận ứng viên thành hồ sơ','candidate',cand.id,legacyId,
          {stage:cand.stage},{stage:'hired',employeeCode:empCode,boPhan,needStatus},
          'Hồ sơ gốc mới, chưa cấp PIN đăng nhập tại bước tiếp nhận',isTest);
        return send(res,200,{ok:true,stage:'hired',staffId:legacyId,employeeCode:empCode,needStatus});
      }
      if (action === 'interview-create' || action === 'interview-result') {
        if (action === 'interview-create') {
          const cand = await rowOf('hrm_candidates', b.candidateId);
          if (!cand) return err(404,'Không tìm thấy ứng viên.');
          const need = await rowOf('hrm_recruit_needs', cand.need_id);
          if (!hrmCanManage(user) && !(role === 'manager' && need && need.dept === user.dept))
            return err(403,'Chỉ HCNS/Admin hoặc quản lí đúng bộ phận xếp phỏng vấn.');
          if (['hired','rejected','withdrawn'].includes(cand.stage))
            return err(409,'Ứng viên đã kết thúc quá trình tuyển, không xếp phỏng vấn mới.');
          const when = hrmClean(b.scheduledAt, 30);
          if (!when) return err(400,'Chưa nhập lịch phỏng vấn.');
          const r = await dbQuery(`INSERT INTO hrm_interviews
              (candidate_id,round,scheduled_at,interviewer,mode,result,note,is_test,
               created_by,created_at,updated_by,updated_at)
            VALUES ($1,$2,$3,$4,$5,'pending',$6,$7,$8,$9,$8,$9) RETURNING id`,
            [cand.id,Math.max(1,Number(b.round) || 1),when,hrmClean(b.interviewer,120),
             hrmClean(b.mode,30) || 'office',hrmClean(b.note,500),isTest,user.name,nowFull()], 'nhan_vien');
          if (cand.stage === 'applied' || cand.stage === 'screening')
            await dbQuery(`UPDATE hrm_candidates SET stage='interview',updated_by=$1,updated_at=$2 WHERE id=$3`,
              [user.name,nowFull(),cand.id], 'nhan_vien');
          await hrmAudit(req,user,'Xếp lịch phỏng vấn','interview',r.rows[0].id,'',
            {},{candidate:cand.name,scheduledAt:when},b.note,isTest);
          return send(res,200,{ok:true,id:Number(r.rows[0].id)});
        }
        const iv = await rowOf('hrm_interviews', b.id);
        if (!iv) return err(404,'Không tìm thấy lịch phỏng vấn.');
        const cand = await rowOf('hrm_candidates', iv.candidate_id);
        const need = cand ? await rowOf('hrm_recruit_needs', cand.need_id) : null;
        if (!hrmCanManage(user) && !(role === 'manager' && need && need.dept === user.dept))
          return err(403,'Chỉ HCNS/Admin hoặc quản lí đúng bộ phận ghi kết quả phỏng vấn.');
        const result = ['pass','fail'].includes(b.result) ? b.result : '';
        if (!result) return err(400,'Kết quả phỏng vấn phải là Đạt hoặc Không đạt.');
        await dbQuery(`UPDATE hrm_interviews SET result=$1,score=$2,
            note=CASE WHEN $3<>'' THEN $3 ELSE note END,updated_by=$4,updated_at=$5 WHERE id=$6`,
          [result,b.score == null || b.score === '' ? null : Number(b.score),
           hrmClean(b.note,500),user.name,nowFull(),iv.id], 'nhan_vien');
        await hrmAudit(req,user,'Ghi kết quả phỏng vấn','interview',iv.id,'',
          {result:iv.result},{result,candidate:cand ? cand.name : ''},b.note,isTest);
        return send(res,200,{ok:true,result});
      }
      /* --- Đào tạo: kế hoạch → duyệt → lớp → điểm danh/kết quả --- */
      if (action === 'training-plan-save' || action === 'training-plan-decide') {
        if (action === 'training-plan-save') {
          const boPhan = hrmClean(b.boPhan,80);
          const dept = hrmClean(b.dept,30) || (boPhan ? deptOfBoPhan(boPhan).key : 'all');
          if (!hrmCanManage(user) && !(role === 'manager' && (dept === user.dept || dept === 'all')))
            return err(403,'Chỉ quản lí đúng bộ phận hoặc HCNS/Admin lập kế hoạch đào tạo.');
          const title = hrmClean(b.title,160);
          if (!title) return err(400,'Chưa nhập tên kế hoạch đào tạo.');
          const from = hrmDate(b.fromDate), to = hrmDate(b.toDate);
          if (from && to && to < from) return err(400,'Thời gian đào tạo chưa đúng.');
          const code = hrmClean(b.code,40) || code4('DT');
          const submit = b.submit === true;
          const r = await dbQuery(`INSERT INTO hrm_training_plans
              (code,title,dept,bo_phan,objective,from_date,to_date,status,
               created_by,created_by_id,is_test,created_at,updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$12) RETURNING id`,
            [code,title,dept,boPhan,hrmClean(b.objective,500),from,to,
             submit ? 'pending_approval' : 'draft',user.name,String(user.id),isTest,nowFull()], 'nhan_vien');
          await hrmAudit(req,user,'Lập kế hoạch đào tạo','training-plan',code,'',
            {},{title,dept,submit},b.objective,isTest);
          return send(res,200,{ok:true,id:Number(r.rows[0].id),code,
            status:submit ? 'pending_approval' : 'draft'});
        }
        const plan = await rowOf('hrm_training_plans', b.id);
        if (!plan) return err(404,'Không tìm thấy kế hoạch đào tạo.');
        if (b.submit === true) {
          if (plan.status !== 'draft' && plan.status !== 'cancelled')
            return err(409,'Kế hoạch không ở trạng thái nháp để trình duyệt.');
          if (!hrmCanManage(user) && String(plan.created_by_id) !== String(user.id))
            return err(403,'Chỉ người lập hoặc HCNS/Admin trình duyệt kế hoạch.');
          await dbQuery(`UPDATE hrm_training_plans SET status='pending_approval',updated_at=$1 WHERE id=$2`,
            [nowFull(),plan.id], 'nhan_vien');
          await hrmAudit(req,user,'Trình duyệt kế hoạch đào tạo','training-plan',plan.code,'',
            {status:plan.status},{status:'pending_approval'},'',isTest);
          return send(res,200,{ok:true,status:'pending_approval'});
        }
        if (!canApprove4) return err(403,'Chỉ Giám đốc/HCNS quản trị/Admin duyệt kế hoạch đào tạo.');
        if (plan.status !== 'pending_approval') return err(409,'Kế hoạch không còn chờ duyệt.');
        if (String(plan.created_by_id) === String(user.id))
          return err(403,'Người lập kế hoạch đào tạo không tự duyệt kế hoạch của mình.');
        const approve = b.approve === true;
        if (!approve && !hrmClean(b.reason,500)) return err(400,'Từ chối kế hoạch đào tạo phải ghi lý do.');
        const next = approve ? 'approved' : 'draft';
        await dbQuery(`UPDATE hrm_training_plans SET status=$1,decided_by=$2,decided_at=$3,
            decision_reason=$4,updated_at=$3 WHERE id=$5`,
          [next,user.name,nowFull(),hrmClean(b.reason,500),plan.id], 'nhan_vien');
        await hrmAudit(req,user,approve ? 'Duyệt kế hoạch đào tạo' : 'Trả lại kế hoạch đào tạo',
          'training-plan',plan.code,'',{status:plan.status},{status:next},b.reason,isTest);
        return send(res,200,{ok:true,status:next});
      }
      if (action === 'training-class-save' || action === 'training-class-status') {
        if (!hrmCanManage(user) && role !== 'manager')
          return err(403,'Chỉ HCNS/Admin/quản lí mở lớp đào tạo.');
        if (action === 'training-class-save') {
          let plan = null;
          if (b.planId) {
            plan = await rowOf('hrm_training_plans', b.planId);
            if (!plan) return err(404,'Không tìm thấy kế hoạch đào tạo.');
            if (!['approved','running'].includes(plan.status))
              return err(409,'Kế hoạch đào tạo chưa được duyệt, chưa mở lớp.');
          }
          const title = hrmClean(b.title,160);
          if (!title) return err(400,'Chưa nhập tên lớp đào tạo.');
          const code = hrmClean(b.code,40) || code4('LOP');
          const r = await dbQuery(`INSERT INTO hrm_training_classes
              (plan_id,code,title,trainer,location,start_date,end_date,capacity,pass_score,
               status,is_test,created_by,created_at,updated_by,updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'planned',$10,$11,$12,$11,$12) RETURNING id`,
            [plan ? plan.id : null,code,title,hrmClean(b.trainer,120),hrmClean(b.location,160),
             hrmDate(b.startDate),hrmDate(b.endDate),Math.max(0,Number(b.capacity) || 0),
             b.passScore == null || b.passScore === '' ? null : Number(b.passScore),
             isTest,user.name,nowFull()], 'nhan_vien');
          if (plan && plan.status === 'approved')
            await dbQuery(`UPDATE hrm_training_plans SET status='running',updated_at=$1 WHERE id=$2`,
              [nowFull(),plan.id], 'nhan_vien');
          await hrmAudit(req,user,'Mở lớp đào tạo','training-class',code,'',
            {},{title,plan:plan ? plan.code : ''},'',isTest);
          return send(res,200,{ok:true,id:Number(r.rows[0].id),code,status:'planned'});
        }
        const cls = await rowOf('hrm_training_classes', b.id);
        if (!cls) return err(404,'Không tìm thấy lớp đào tạo.');
        const next = ['planned','running','done','cancelled'].includes(b.status) ? b.status : '';
        if (!next) return err(400,'Trạng thái lớp chưa đúng.');
        await dbQuery(`UPDATE hrm_training_classes SET status=$1,updated_by=$2,updated_at=$3 WHERE id=$4`,
          [next,user.name,nowFull(),cls.id], 'nhan_vien');
        await hrmAudit(req,user,'Đổi trạng thái lớp đào tạo','training-class',cls.code,'',
          {status:cls.status},{status:next},b.reason,isTest);
        return send(res,200,{ok:true,status:next});
      }
      if (action === 'training-enroll' || action === 'training-attendance') {
        const cls = await rowOf('hrm_training_classes', b.classId);
        if (!cls) return err(404,'Không tìm thấy lớp đào tạo.');
        if (action === 'training-enroll') {
          const target = findStaff(b.staffId || user.id);
          if (!target) return err(404,'Không tìm thấy nhân viên đăng ký học.');
          if (String(target.id) !== String(user.id) && !hrmCanManage(user)
              && !(role === 'manager' && target.dept === user.dept))
            return err(403,'Nhân viên chỉ đăng ký học cho mình; quản lí đăng ký hộ đúng bộ phận.');
          if (['done','cancelled'].includes(cls.status))
            return err(409,'Lớp đã kết thúc/hủy, không đăng ký thêm.');
          if (Number(cls.capacity) > 0) {
            const c = (await dbQuery(`SELECT COUNT(*) AS c FROM hrm_training_enrollments
                WHERE class_id=$1 AND is_test=$2`, [cls.id,isTest], 'nhan_vien')).rows[0];
            const already = (await dbQuery(`SELECT id FROM hrm_training_enrollments
                WHERE class_id=$1 AND staff_id=$2 AND is_test=$3`,
              [cls.id,target.id,isTest], 'nhan_vien')).rows.length;
            if (!already && (Number(c.c) || 0) >= Number(cls.capacity))
              return err(409,'Lớp đã đủ sĩ số ' + cls.capacity + '.');
          }
          await dbQuery(`INSERT INTO hrm_training_enrollments
              (class_id,staff_id,employee_code,staff_name,dept,bo_phan,attendance_status,
               result,is_test,created_by,created_at,updated_by,updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,'registered','pending',$7,$8,$9,$8,$9)
            ON CONFLICT (class_id,staff_id,is_test) DO NOTHING`,
            [cls.id,target.id,target.employeeCode,target.name,target.dept,target.boPhan,
             isTest,user.name,nowFull()], 'nhan_vien');
          await hrmAudit(req,user,'Đăng ký đào tạo','training-enrollment',cls.code,target.id,
            {},{class:cls.title,staff:target.name},'',isTest);
          return send(res,200,{ok:true});
        }
        if (!hrmCanManage(user) && role !== 'manager')
          return err(403,'Chỉ HCNS/Admin/quản lí điểm danh/ghi kết quả đào tạo.');
        const target = findStaff(b.staffId);
        if (!target) return err(404,'Không tìm thấy học viên.');
        const enr = (await dbQuery(`SELECT * FROM hrm_training_enrollments
            WHERE class_id=$1 AND staff_id=$2 AND is_test=$3`,
          [cls.id,target.id,isTest], 'nhan_vien')).rows[0];
        if (!enr) return err(404,'Nhân viên chưa đăng ký lớp này.');
        if (role === 'manager' && target.dept !== user.dept && !hrmCanManage(user))
          return err(403,'Quản lí chỉ điểm danh nhân viên bộ phận mình.');
        const att = ['registered','present','absent','excused'].includes(b.attendanceStatus)
          ? b.attendanceStatus : enr.attendance_status;
        const score = b.score == null || b.score === '' ? enr.score : Number(b.score);
        let result = ['pass','fail','pending'].includes(b.result) ? b.result : enr.result;
        if (!b.result && score != null) result = hrmTrainingResult(score, cls.pass_score);
        await dbQuery(`UPDATE hrm_training_enrollments SET attendance_status=$1,score=$2,
            result=$3,note=CASE WHEN $4<>'' THEN $4 ELSE note END,updated_by=$5,updated_at=$6
          WHERE id=$7`,
          [att,score,result,hrmClean(b.note,500),user.name,nowFull(),enr.id], 'nhan_vien');
        await hrmAudit(req,user,'Điểm danh/kết quả đào tạo','training-enrollment',cls.code,target.id,
          {attendance:enr.attendance_status,result:enr.result},{attendance:att,score,result},b.note,isTest);
        return send(res,200,{ok:true,attendanceStatus:att,score,result});
      }
      /* --- KPI: mục tiêu/chỉ tiêu → duyệt → kết quả → đánh giá/chốt --- */
      if (action === 'kpi-goal-save') {
        const target = findStaff(b.staffId || user.id);
        if (!target) return err(404,'Không tìm thấy nhân viên giao KPI.');
        if (String(target.id) !== String(user.id) && !hrmCanManage(user)
            && !(role === 'manager' && target.dept === user.dept))
          return err(403,'Chỉ quản lí đúng bộ phận/HCNS/Admin giao KPI; nhân viên tự lập mục tiêu của mình.');
        const items = (Array.isArray(b.items) ? b.items : []).map(x => ({
          name:hrmClean(x && x.name,160), unit:hrmClean(x && x.unit,40),
          targetValue:Number(x && x.targetValue) || 0,
          weight:Number(x && x.weight) || 0,
          direction:(x && x.direction) === 'lower' ? 'lower' : 'higher',
          note:hrmClean(x && x.note,300) })).filter(x => x.name);
        if (!items.length) return err(400,'Chưa có chỉ tiêu KPI nào.');
        const period = hrmClean(b.periodLabel,60) || todayKey().slice(0,7);
        let goal = b.id ? await rowOf('hrm_kpi_goals', b.id) : null;
        if (goal && !['draft','rejected'].includes(goal.status))
          return err(409,'Mục tiêu KPI đã duyệt, không sửa chỉ tiêu tại đây.');
        if (!goal) {
          const code = hrmClean(b.code,40) || code4('KPI');
          const r = await dbQuery(`INSERT INTO hrm_kpi_goals
              (code,staff_id,employee_code,staff_name,dept,bo_phan,period_label,
               from_date,to_date,status,created_by,created_by_id,is_test,created_at,updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'draft',$10,$11,$12,$13,$13) RETURNING *`,
            [code,target.id,target.employeeCode,target.name,target.dept,target.boPhan,period,
             hrmDate(b.fromDate),hrmDate(b.toDate),user.name,String(user.id),isTest,nowFull()], 'nhan_vien');
          goal = r.rows[0];
        } else {
          await dbQuery(`UPDATE hrm_kpi_goals SET period_label=$1,from_date=$2,to_date=$3,
              status='draft',updated_at=$4 WHERE id=$5`,
            [period,hrmDate(b.fromDate),hrmDate(b.toDate),nowFull(),goal.id], 'nhan_vien');
          await dbQuery('DELETE FROM hrm_kpi_items WHERE goal_id=$1 AND is_test=$2',
            [goal.id,isTest], 'nhan_vien');
        }
        for (const it of items)
          await dbQuery(`INSERT INTO hrm_kpi_items
              (goal_id,name,unit,target_value,weight,direction,note,is_test,created_at,updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)`,
            [goal.id,it.name,it.unit,it.targetValue,it.weight,it.direction,it.note,isTest,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,'Lập mục tiêu/chỉ tiêu KPI','kpi-goal',goal.code,target.id,
          {},{period,items:items.length},'',isTest);
        return send(res,200,{ok:true,id:Number(goal.id),code:goal.code,status:'draft'});
      }
      if (action === 'kpi-submit' || action === 'kpi-decide' || action === 'kpi-actual'
          || action === 'kpi-self-review' || action === 'kpi-manager-review' || action === 'kpi-finalize') {
        const goal = await rowOf('hrm_kpi_goals', b.id || b.goalId);
        if (!goal) return err(404,'Không tìm thấy mục tiêu KPI.');
        const own = String(goal.staff_id) === String(user.id);
        const mgrOf = role === 'manager' && goal.dept === user.dept;
        if (action === 'kpi-submit') {
          if (!own && !hrmCanManage(user) && !mgrOf) return err(403,'Chỉ nhân viên/quản lí/HCNS trình duyệt KPI này.');
          if (!['draft','rejected'].includes(goal.status)) return err(409,'Mục tiêu KPI không ở trạng thái nháp.');
          await dbQuery(`UPDATE hrm_kpi_goals SET status='pending_approval',updated_at=$1 WHERE id=$2`,
            [nowFull(),goal.id], 'nhan_vien');
          await hrmAudit(req,user,'Trình duyệt mục tiêu KPI','kpi-goal',goal.code,goal.staff_id,
            {status:goal.status},{status:'pending_approval'},'',isTest);
          return send(res,200,{ok:true,status:'pending_approval'});
        }
        if (action === 'kpi-decide') {
          if (goal.status !== 'pending_approval') return err(409,'Mục tiêu KPI không còn chờ duyệt.');
          if (own) return err(403,'Nhân viên không tự duyệt mục tiêu KPI của mình.');
          if (!canApprove4 && !mgrOf && !hrmCanManage(user))
            return err(403,'Chỉ quản lí đúng bộ phận/HCNS quản trị/Giám đốc/Admin duyệt KPI.');
          const approve = b.approve === true;
          if (!approve && !hrmClean(b.reason,500)) return err(400,'Từ chối mục tiêu KPI phải ghi lý do.');
          const next = approve ? 'approved' : 'rejected';
          await dbQuery(`UPDATE hrm_kpi_goals SET status=$1,decided_by=$2,decided_at=$3,
              decision_reason=$4,updated_at=$3 WHERE id=$5`,
            [next,user.name,nowFull(),hrmClean(b.reason,500),goal.id], 'nhan_vien');
          await hrmAudit(req,user,approve ? 'Duyệt mục tiêu KPI' : 'Từ chối mục tiêu KPI',
            'kpi-goal',goal.code,goal.staff_id,{status:goal.status},{status:next},b.reason,isTest);
          return send(res,200,{ok:true,status:next});
        }
        if (!['approved','self_review','manager_review'].includes(goal.status))
          return err(409,'KPI chưa duyệt hoặc đã chốt, không cập nhật kết quả/đánh giá.');
        if (action === 'kpi-actual') {
          if (!own && !hrmCanManage(user) && !mgrOf) return err(403,'Chỉ nhân viên/quản lí/HCNS cập nhật kết quả KPI.');
          const rows = Array.isArray(b.items) ? b.items : [];
          if (!rows.length) return err(400,'Chưa có kết quả chỉ tiêu nào.');
          for (const x of rows)
            await dbQuery(`UPDATE hrm_kpi_items SET actual_value=$1,updated_at=$2
                WHERE id=$3 AND goal_id=$4 AND is_test=$5`,
              [x.actualValue == null || x.actualValue === '' ? null : Number(x.actualValue),
               nowFull(),Number(x.id) || 0,goal.id,isTest], 'nhan_vien');
          await hrmAudit(req,user,'Cập nhật kết quả KPI','kpi-goal',goal.code,goal.staff_id,
            {},{items:rows.length},'',isTest);
          return send(res,200,{ok:true});
        }
        if (action === 'kpi-self-review') {
          if (!own) return err(403,'Chỉ nhân viên tự đánh giá KPI của mình.');
          await dbQuery(`UPDATE hrm_kpi_goals SET status='self_review',
              self_score=$1,self_comment=$2,updated_at=$3 WHERE id=$4`,
            [b.score == null || b.score === '' ? null : Number(b.score),
             hrmClean(b.comment,1000),nowFull(),goal.id], 'nhan_vien');
          await hrmAudit(req,user,'Nhân viên tự đánh giá KPI','kpi-goal',goal.code,goal.staff_id,
            {status:goal.status},{status:'self_review',score:b.score},b.comment,isTest);
          return send(res,200,{ok:true,status:'self_review'});
        }
        if (action === 'kpi-manager-review') {
          if (own) return err(403,'Nhân viên không tự đánh giá quản lí cho KPI của mình.');
          if (!mgrOf && !hrmCanManage(user) && !canApprove4)
            return err(403,'Chỉ quản lí đúng bộ phận/HCNS/Giám đốc/Admin đánh giá KPI.');
          await dbQuery(`UPDATE hrm_kpi_goals SET status='manager_review',
              manager_score=$1,manager_comment=$2,updated_at=$3 WHERE id=$4`,
            [b.score == null || b.score === '' ? null : Number(b.score),
             hrmClean(b.comment,1000),nowFull(),goal.id], 'nhan_vien');
          await hrmAudit(req,user,'Quản lí đánh giá KPI','kpi-goal',goal.code,goal.staff_id,
            {status:goal.status},{status:'manager_review',score:b.score},b.comment,isTest);
          return send(res,200,{ok:true,status:'manager_review'});
        }
        /* kpi-finalize */
        if (!canApprove4 && !hrmCanManage(user))
          return err(403,'Chỉ HCNS quản trị/Giám đốc/Admin chốt đánh giá KPI.');
        const items = (await dbQuery('SELECT * FROM hrm_kpi_items WHERE goal_id=$1 AND is_test=$2',
          [goal.id,isTest], 'nhan_vien')).rows;
        const calc = hrmKpiScore(items.map(x => ({ targetValue:Number(x.target_value) || 0,
          actualValue:x.actual_value == null ? null : Number(x.actual_value),
          weight:Number(x.weight) || 0, direction:x.direction })));
        const finalScore = b.finalScore == null || b.finalScore === ''
          ? calc.score : Number(b.finalScore);
        if (finalScore == null)
          return err(400,'Chưa có kết quả chỉ tiêu để tính điểm KPI; nhập kết quả thực tế hoặc điểm chốt.');
        await dbQuery(`UPDATE hrm_kpi_goals SET status='finalized',final_score=$1,
            decided_by=$2,decided_at=$3,updated_at=$3 WHERE id=$4`,
          [finalScore,user.name,nowFull(),goal.id], 'nhan_vien');
        await hrmAudit(req,user,'Chốt đánh giá KPI','kpi-goal',goal.code,goal.staff_id,
          {status:goal.status},{status:'finalized',finalScore,computed:calc.score},b.reason,isTest);
        if (!isTest) await attNotify([goal.staff_name],user.name,
          `KPI ${goal.period_label} của bạn đã chốt: ${finalScore} điểm.`).catch(() => {});
        return send(res,200,{ok:true,status:'finalized',finalScore,computedScore:calc.score});
      }
      /* --- Khen thưởng / kỷ luật: hồ sơ chờ duyệt, tách người lập/duyệt --- */
      if (action === 'recognition-create' || action === 'recognition-decide') {
        if (action === 'recognition-create') {
          const target = findStaff(b.staffId);
          if (!target) return err(404,'Không tìm thấy nhân viên.');
          if (!hrmCanManage(user) && !(role === 'manager' && target.dept === user.dept))
            return err(403,'Chỉ quản lí đúng bộ phận/HCNS/Admin lập hồ sơ khen thưởng/kỷ luật.');
          if (String(target.id) === String(user.id))
            return err(403,'Không tự lập hồ sơ khen thưởng/kỷ luật cho mình.');
          const kind = b.kind === 'discipline' ? 'discipline' : 'reward';
          const title = hrmClean(b.title,160), reason = hrmClean(b.reason,1000);
          if (!title || !reason) return err(400,'Chưa nhập tiêu đề/lý do khen thưởng/kỷ luật.');
          const r = await dbQuery(`INSERT INTO hrm_recognition
              (kind,staff_id,employee_code,staff_name,dept,bo_phan,title,reason,amount,
               effective_date,status,created_by,created_by_id,is_test,created_at,updated_at)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending_approval',$11,$12,$13,$14,$14) RETURNING id`,
            [kind,target.id,target.employeeCode,target.name,target.dept,target.boPhan,title,reason,
             Math.max(0,Number(b.amount) || 0),hrmDate(b.effectiveDate) || todayKey(),
             user.name,String(user.id),isTest,nowFull()], 'nhan_vien');
          await hrmAudit(req,user,'Lập hồ sơ ' + HRM4_RECOGNITION_KINDS[kind],'recognition',
            r.rows[0].id,target.id,{},{kind,title,staff:target.name},reason,isTest);
          return send(res,200,{ok:true,id:Number(r.rows[0].id),status:'pending_approval'});
        }
        const rec = await rowOf('hrm_recognition', b.id);
        if (!rec) return err(404,'Không tìm thấy hồ sơ khen thưởng/kỷ luật.');
        if (!canApprove4) return err(403,'Chỉ Giám đốc/HCNS quản trị/Admin duyệt khen thưởng/kỷ luật.');
        if (rec.status !== 'pending_approval') return err(409,'Hồ sơ không còn chờ duyệt.');
        if (String(rec.created_by_id) === String(user.id))
          return err(403,'Người lập hồ sơ không tự duyệt khen thưởng/kỷ luật.');
        if (String(rec.staff_id) === String(user.id))
          return err(403,'Không tự duyệt khen thưởng/kỷ luật của mình.');
        const approve = b.approve === true;
        if (!approve && !hrmClean(b.reason,500)) return err(400,'Từ chối hồ sơ phải ghi lý do.');
        const next = approve ? 'approved' : 'rejected';
        await dbQuery(`UPDATE hrm_recognition SET status=$1,decided_by=$2,decided_at=$3,
            decision_reason=$4,updated_at=$3 WHERE id=$5 AND status='pending_approval'`,
          [next,user.name,nowFull(),hrmClean(b.reason,500),rec.id], 'nhan_vien');
        await hrmAudit(req,user,(approve ? 'Duyệt ' : 'Từ chối ') + HRM4_RECOGNITION_KINDS[rec.kind],
          'recognition',rec.id,rec.staff_id,{status:rec.status},{status:next,title:rec.title},b.reason,isTest);
        if (!isTest && approve) await attNotify([rec.staff_name],user.name,
          `${HRM4_RECOGNITION_KINDS[rec.kind]}: ${rec.title}.`).catch(() => {});
        return send(res,200,{ok:true,status:next});
      }
      /* --- Phúc lợi: cấu hình → đăng ký → duyệt --- */
      if (action === 'benefit-save') {
        if (!hrmCanManage(user)) return err(403,'Chỉ HCNS/Admin cấu hình phúc lợi.');
        const name = hrmClean(b.name,160);
        if (!name) return err(400,'Chưa nhập tên phúc lợi.');
        const from = hrmDate(b.registerFrom), to = hrmDate(b.registerTo);
        if (from && to && to < from) return err(400,'Thời gian đăng ký phúc lợi chưa đúng.');
        const code = hrmClean(b.code,40) || code4('PL');
        const r = await dbQuery(`INSERT INTO hrm_benefits
            (code,name,description,eligibility,value_amount,capacity,register_from,register_to,
             active,is_test,created_by,created_at,updated_by,updated_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$11,$12)
          ON CONFLICT (code,is_test) DO UPDATE SET name=EXCLUDED.name,
            description=EXCLUDED.description,eligibility=EXCLUDED.eligibility,
            value_amount=EXCLUDED.value_amount,capacity=EXCLUDED.capacity,
            register_from=EXCLUDED.register_from,register_to=EXCLUDED.register_to,
            active=EXCLUDED.active,updated_by=EXCLUDED.updated_by,updated_at=EXCLUDED.updated_at
          RETURNING id`,
          [code,name,hrmClean(b.description,1000),hrmClean(b.eligibility,500),
           Math.max(0,Number(b.valueAmount) || 0),Math.max(0,Number(b.capacity) || 0),
           from,to,b.active !== false,isTest,user.name,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,'Cấu hình phúc lợi','benefit',code,'',{},{name,from,to},'',isTest);
        return send(res,200,{ok:true,id:Number(r.rows[0].id),code});
      }
      if (action === 'benefit-register' || action === 'benefit-decide' || action === 'benefit-cancel') {
        if (action === 'benefit-register') {
          const ben = await rowOf('hrm_benefits', b.benefitId);
          if (!ben) return err(404,'Không tìm thấy phúc lợi.');
          const target = findStaff(b.staffId || user.id);
          if (!target) return err(404,'Không tìm thấy nhân viên đăng ký phúc lợi.');
          if (String(target.id) !== String(user.id) && !hrmCanManage(user))
            return err(403,'Nhân viên chỉ đăng ký phúc lợi cho mình; HCNS/Admin đăng ký hộ.');
          if (!ben.active) return err(409,'Phúc lợi đang ngừng đăng ký.');
          const today = todayKey();
          if (ben.register_from && today < ben.register_from)
            return err(409,'Phúc lợi mở đăng ký từ ' + ben.register_from + '.');
          if (ben.register_to && today > ben.register_to)
            return err(409,'Phúc lợi đã đóng đăng ký ' + ben.register_to + '.');
          if (Number(ben.capacity) > 0) {
            const c = (await dbQuery(`SELECT COUNT(*) AS c FROM hrm_benefit_regs
                WHERE benefit_id=$1 AND is_test=$2 AND status IN ('pending','approved')`,
              [ben.id,isTest], 'nhan_vien')).rows[0];
            if ((Number(c.c) || 0) >= Number(ben.capacity))
              return err(409,'Phúc lợi đã đủ suất ' + ben.capacity + '.');
          }
          try {
            const r = await dbQuery(`INSERT INTO hrm_benefit_regs
                (benefit_id,staff_id,employee_code,staff_name,dept,bo_phan,status,note,
                 is_test,created_at,updated_at)
              VALUES ($1,$2,$3,$4,$5,$6,'pending',$7,$8,$9,$9) RETURNING id`,
              [ben.id,target.id,target.employeeCode,target.name,target.dept,target.boPhan,
               hrmClean(b.note,500),isTest,nowFull()], 'nhan_vien');
            await hrmAudit(req,user,'Đăng ký phúc lợi','benefit-reg',r.rows[0].id,target.id,
              {},{benefit:ben.name,staff:target.name},b.note,isTest);
            return send(res,200,{ok:true,id:Number(r.rows[0].id),status:'pending'});
          } catch (e) {
            if (/hrm_benefit_regs_active_uidx|duplicate key/i.test(e.message || ''))
              return err(409,'Nhân viên đã đăng ký phúc lợi này, đang chờ duyệt/đã duyệt.');
            throw e;
          }
        }
        const reg = await rowOf('hrm_benefit_regs', b.id);
        if (!reg) return err(404,'Không tìm thấy đăng ký phúc lợi.');
        if (action === 'benefit-cancel') {
          if (String(reg.staff_id) !== String(user.id) && !hrmCanManage(user))
            return err(403,'Chỉ nhân viên hoặc HCNS/Admin hủy đăng ký phúc lợi.');
          if (reg.status !== 'pending') return err(409,'Chỉ hủy đăng ký phúc lợi đang chờ duyệt.');
          await dbQuery(`UPDATE hrm_benefit_regs SET status='cancelled',updated_at=$1 WHERE id=$2`,
            [nowFull(),reg.id], 'nhan_vien');
          await hrmAudit(req,user,'Hủy đăng ký phúc lợi','benefit-reg',reg.id,reg.staff_id,
            {status:reg.status},{status:'cancelled'},b.reason,isTest);
          return send(res,200,{ok:true,status:'cancelled'});
        }
        if (!hrmCanManage(user) && role !== 'director')
          return err(403,'Chỉ HCNS/Admin/Giám đốc duyệt đăng ký phúc lợi.');
        if (reg.status !== 'pending') return err(409,'Đăng ký phúc lợi không còn chờ duyệt.');
        if (String(reg.staff_id) === String(user.id) && !['system_admin','director'].includes(role))
          return err(403,'Không tự duyệt đăng ký phúc lợi của mình.');
        const approve = b.approve === true;
        if (!approve && !hrmClean(b.reason,500)) return err(400,'Từ chối đăng ký phúc lợi phải ghi lý do.');
        const next = approve ? 'approved' : 'rejected';
        await dbQuery(`UPDATE hrm_benefit_regs SET status=$1,decided_by=$2,decided_at=$3,
            decision_reason=$4,updated_at=$3 WHERE id=$5 AND status='pending'`,
          [next,user.name,nowFull(),hrmClean(b.reason,500),reg.id], 'nhan_vien');
        await hrmAudit(req,user,approve ? 'Duyệt đăng ký phúc lợi' : 'Từ chối đăng ký phúc lợi',
          'benefit-reg',reg.id,reg.staff_id,{status:reg.status},{status:next},b.reason,isTest);
        if (!isTest) await attNotify([reg.staff_name],user.name,
          approve ? 'Đăng ký phúc lợi của bạn đã được duyệt.'
            : 'Đăng ký phúc lợi của bạn bị từ chối: ' + hrmClean(b.reason,300)).catch(() => {});
        return send(res,200,{ok:true,status:next});
      }
      /* --- Tài sản nâng cao: bảo trì/kiểm kê/vị trí/bảo hành --- */
      if (action === 'asset-advanced-save' || action === 'asset-maint-create'
          || action === 'asset-maint-done' || action === 'asset-check-create') {
        if (!hrmCanManage(user) && role !== 'accountant')
          return err(403,'Chỉ HCNS/Admin/Kế toán quản lí bảo trì/kiểm kê tài sản.');
        if (action === 'asset-maint-done') {
          const m = await rowOf('hrm_asset_maintenance', b.id);
          if (!m) return err(404,'Không tìm thấy lịch bảo trì.');
          if (m.status !== 'planned') return err(409,'Lịch bảo trì không còn ở trạng thái kế hoạch.');
          const doneDate = hrmDate(b.doneDate) || todayKey();
          await dbQuery(`UPDATE hrm_asset_maintenance SET status='done',done_date=$1,
              cost=CASE WHEN $2>0 THEN $2 ELSE cost END,actor=$3,at_text=$4 WHERE id=$5`,
            [doneDate,Math.max(0,Number(b.cost) || 0),user.name,nowFull(),m.id], 'nhan_vien');
          const next = hrmDate(b.nextMaintenance);
          if (next) await dbQuery('UPDATE hrm_assets SET next_maintenance=$1,updated_by=$2,updated_at=$3 WHERE id=$4',
            [next,user.name,nowFull(),m.asset_id], 'nhan_vien');
          await hrmAudit(req,user,'Hoàn thành bảo trì tài sản','asset-maintenance',m.asset_code,'',
            {status:m.status},{status:'done',doneDate,nextMaintenance:next},b.note,isTest);
          return send(res,200,{ok:true,status:'done'});
        }
        const asset = await rowOf('hrm_assets', b.assetId || b.id);
        if (!asset) return err(404,'Không tìm thấy tài sản.');
        if (action === 'asset-advanced-save') {
          await dbQuery(`UPDATE hrm_assets SET
              location=CASE WHEN $1<>'' THEN $1 ELSE location END,
              warranty_end=CASE WHEN $2<>'' THEN $2 ELSE warranty_end END,
              next_maintenance=CASE WHEN $3<>'' THEN $3 ELSE next_maintenance END,
              updated_by=$4,updated_at=$5 WHERE id=$6`,
            [hrmClean(b.location,160),hrmDate(b.warrantyEnd),hrmDate(b.nextMaintenance),
             user.name,nowFull(),asset.id], 'nhan_vien');
          await hrmAudit(req,user,'Cập nhật tài sản nâng cao','asset',asset.code,'',
            {location:asset.location,warrantyEnd:asset.warranty_end,nextMaintenance:asset.next_maintenance},
            {location:b.location,warrantyEnd:b.warrantyEnd,nextMaintenance:b.nextMaintenance},'',isTest);
          return send(res,200,{ok:true});
        }
        if (action === 'asset-maint-create') {
          const scheduled = hrmDate(b.scheduledDate);
          if (!scheduled) return err(400,'Chưa nhập ngày bảo trì.');
          const kind = ['maintenance','repair','inspection'].includes(b.kind) ? b.kind : 'maintenance';
          const r = await dbQuery(`INSERT INTO hrm_asset_maintenance
              (asset_id,asset_code,kind,scheduled_date,cost,vendor,status,note,actor,is_test,at_text)
            VALUES ($1,$2,$3,$4,$5,$6,'planned',$7,$8,$9,$10) RETURNING id`,
            [asset.id,asset.code,kind,scheduled,Math.max(0,Number(b.cost) || 0),
             hrmClean(b.vendor,160),hrmClean(b.note,500),user.name,isTest,nowFull()], 'nhan_vien');
          await dbQuery('UPDATE hrm_assets SET next_maintenance=$1,updated_by=$2,updated_at=$3 WHERE id=$4',
            [scheduled,user.name,nowFull(),asset.id], 'nhan_vien');
          await hrmAudit(req,user,'Lên lịch bảo trì tài sản','asset-maintenance',asset.code,'',
            {},{kind,scheduledDate:scheduled},b.note,isTest);
          return send(res,200,{ok:true,id:Number(r.rows[0].id),status:'planned'});
        }
        /* asset-check-create: kiểm kê ghi kết quả, hỏng/mất đồng bộ trạng thái tài sản. */
        const result = ['ok','damaged','missing','mismatch'].includes(b.result) ? b.result : '';
        if (!result) return err(400,'Kết quả kiểm kê chưa đúng.');
        if (result !== 'ok' && !hrmClean(b.note,500))
          return err(400,'Kiểm kê hỏng/mất/lệch phải ghi ghi chú.');
        const checkDate = hrmDate(b.checkDate) || todayKey();
        const r = await dbQuery(`INSERT INTO hrm_asset_checks
            (asset_id,asset_code,check_date,result,location,note,actor,is_test,at_text)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
          [asset.id,asset.code,checkDate,result,hrmClean(b.location,160),
           hrmClean(b.note,500),user.name,isTest,nowFull()], 'nhan_vien');
        const nextStatus = result === 'damaged' ? 'damaged' : result === 'missing' ? 'lost' : asset.status;
        await dbQuery(`UPDATE hrm_assets SET last_checked_at=$1,check_status=$2,status=$3,
            location=CASE WHEN $4<>'' THEN $4 ELSE location END,
            condition_note=CASE WHEN $5<>'' THEN $5 ELSE condition_note END,
            updated_by=$6,updated_at=$7 WHERE id=$8`,
          [checkDate,result,nextStatus,hrmClean(b.location,160),hrmClean(b.note,500),
           user.name,nowFull(),asset.id], 'nhan_vien');
        await dbQuery(`INSERT INTO hrm_asset_events
            (asset_id,asset_code,staff_id,staff_name,action,note,actor,is_test,at_text)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [asset.id,asset.code,asset.assigned_staff_id || '',asset.assigned_name || '',
           'Kiểm kê: ' + result,hrmClean(b.note,500),user.name,isTest,nowFull()], 'nhan_vien');
        await hrmAudit(req,user,'Kiểm kê tài sản','asset-check',asset.code,
          asset.assigned_staff_id || '',{status:asset.status,checkStatus:asset.check_status},
          {result,status:nextStatus,checkDate},b.note,isTest);
        return send(res,200,{ok:true,id:Number(r.rows[0].id),result,status:nextStatus});
      }
      return err(400,'Thao tác HRM đợt 4 chưa hỗ trợ.');
    }
    if (action === 'report-export') {
      return send(res,200,await hrmReportExport(req,user,b,isTest,people));
    }
    return send(res,400,{error:'Thao tác HRM chưa hỗ trợ.'});
  } catch (e) {
    return send(res, e.status || 500, { error:e.message || 'Chưa thực hiện được HRM.' });
  }
}
/* Handler root handleSchedulePolicy chuyển vào module hcns 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleSchedulePolicy(deps, req,res) {
  const { INTERNAL_SYNC_SECRET, LEGACY_INTERNAL, connAudit, connLoad, connSaveAndWait, isTrueAdmin, readBody, schedulePolicy, sendJson, systemSettings, upstream, wfAuth, wfLog, wfState } = deps;

  const user=await wfAuth(req,res); if(!user)return;
  let data; try{data=connLoad();}catch{return sendJson(req,res,500,{error:"Kho cấu hình chưa mở được."});}
  if(req.method==="GET")return sendJson(req,res,200,{ok:true,schedulePolicy:schedulePolicy(data)});
  if(req.method!=="POST")return sendJson(req,res,405,{error:"Method not allowed"});
  if(!isTrueAdmin(user)&&!["hcns","giamdoc"].includes(user.dept))
    return sendJson(req,res,403,{error:"Chỉ Admin, HCNS hoặc Giám đốc cấu hình đăng kí lịch."});
  if(req.headers["x-vitot-request"]!=="1")
    return sendJson(req,res,403,{error:"Yêu cầu chưa đúng nguồn app."});
  let body; try{body=await readBody(req);}catch(e){return sendJson(req,res,400,{error:e.message});}
  const auto=body.auto===true;
  let weekday=Number(body.weekday);
  if(!Number.isInteger(weekday)||weekday<1||weekday>7)
    return sendJson(req,res,400,{error:"Chọn một thứ trong tuần để tự mở đăng kí lịch."});
  const settings=systemSettings(data), w=wfState(data);
  settings.business.scheduleAutoEnabled=auto;
  settings.business.scheduleAutoWeekday=weekday;
  settings.business.scheduleRegistrationOpen=!auto;
  settings.business.scheduleRegistrationUpdatedAt=new Date().toISOString();
  settings.business.scheduleRegistrationUpdatedBy=user.name;
  const policy=schedulePolicy(data); body.open=policy.open; wfLog(w,user,"schedule-policy",auto?"Auto mở đăng kí lịch thứ "+weekday:"Tắt auto đăng kí lịch","Admin/HCNS/Giám đốc cấu hình");
  connAudit(user,auto?"Auto mở đăng kí lịch thứ "+weekday:"Tắt auto đăng kí lịch",null,"Admin/HCNS/Giám đốc cấu hình");
  try{await connSaveAndWait();}
  catch(e){return sendJson(req,res,503,{ok:false,error:"Chưa ghi bền được khóa/mở lịch vào Neon: "+e.message});}
  req.__rt={kind:'schedule',dept:user.dept,open:body.open,force:true};
  /* Đồng bộ backend cũ qua kênh nội bộ (v63): trước đây mượn
     token Admin gọi schedule-window, tài khoản June Quản trị +
     vai trò Admin có thể bị backend cũ từ chối im lặng nên
     legacy vẫn mở. Nay secret nội bộ + loopback, và cầu legacy
     ở dưới tự chặn theo chính sách máy chủ này bất kể đồng bộ. */
  try{
    if(LEGACY_INTERNAL){
      const up=await upstream(req,'POST','/api/internal/schedule-policy',
        {open:body.open,auto,weekday,by:user.name},null,
        {'X-Vitot-Internal':INTERNAL_SYNC_SECRET});
      if(up.status<200||up.status>=300)
        console.error('[schedule-policy sync] HTTP',up.status);
    }
  }catch(e){console.error('[schedule-policy sync]',e&&e.message);}
  return sendJson(req,res,200,{ok:true,schedulePolicy:schedulePolicy(data)});
}
function createHandlers(deps = {}) {
  return Object.freeze([
    Object.freeze({ ...ROUTES[0], handle: ctx => pinResetOptionsHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[1], handle: ctx => hcnsApiPinResetRequestPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[2], handle: ctx => hcnsApiHrmHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[3], handle: ctx => hcnsApiWorkScheduleGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[4], handle: ctx => hcnsApiWorkSchedulePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[5], handle: ctx => hcnsApiAttMineGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[6], handle: ctx => hcnsApiAttStaffShiftsGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[7], handle: ctx => hcnsApiAttStaffShiftsPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[8], handle: ctx => hcnsApiAttModePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[9], handle: ctx => hcnsApiAttModeDecidePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[10], handle: ctx => hcnsApiAttModeCleanupPendingPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[11], handle: ctx => hcnsApiAttAdminModePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[12], handle: ctx => hcnsApiAttAdminEditPunchPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[13], handle: ctx => hcnsApiAttAdminDeletePunchPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[14], handle: ctx => hcnsApiAttWorkingNowGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[15], handle: ctx => hcnsApiAttLocStatusGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[16], handle: ctx => hcnsApiAttLocCheckNowPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[17], handle: ctx => hcnsApiAttLocPingPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[18], handle: ctx => hcnsApiAttBoardGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[19], handle: ctx => hcnsApiAttReportGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[20], handle: ctx => hcnsApiAttFlagExplainPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[21], handle: ctx => hcnsApiAttFlagSeenPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[22], handle: ctx => hcnsApiAttFlagDecidePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[23], handle: ctx => hcnsApiAttMakeupPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[24], handle: ctx => hcnsApiAttMakeupDecidePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[25], handle: ctx => hcnsApiAttAttitudeGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[26], handle: ctx => hcnsApiAttAttitudePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[27], handle: ctx => hcnsApiAttDevicesRegisterPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[28], handle: ctx => hcnsApiAttDevicesGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[29], handle: ctx => hcnsApiAttDevicesDecidePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[30], handle: ctx => hcnsApiSettingsAttendanceCapturePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[31], handle: ctx => hcnsApiSettingsAttendanceConfirmIpPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[32], handle: ctx => hcnsApiSettingsAttendancePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[33], handle: ctx => hcnsApiAttSweepPostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[34], handle: ctx => hcnsApiAttendanceGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[35], handle: ctx => hcnsApiAttendancePostHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[36], handle: ctx => hcnsApiAttendanceReconGetHandler(deps, ctx) }),
    Object.freeze({ ...ROUTES[37], handle: ctx => hcnsApiAttAdminHistoryGetHandler(deps, ctx) })
  ]);
}
module.exports = { LEGACY_ENDPOINTS, ROUTES, createHandlers, pinResetOptionsHandler, hcnsApiPinResetRequestPostHandler, hcnsApiHrmHandler, hcnsApiWorkScheduleGetHandler, hcnsApiWorkSchedulePostHandler, hcnsApiAttMineGetHandler, hcnsApiAttStaffShiftsGetHandler, hcnsApiAttStaffShiftsPostHandler, hcnsApiAttModePostHandler, hcnsApiAttModeDecidePostHandler, hcnsApiAttModeCleanupPendingPostHandler, hcnsApiAttAdminModePostHandler, hcnsApiAttAdminEditPunchPostHandler, hcnsApiAttAdminDeletePunchPostHandler, hcnsApiAttWorkingNowGetHandler, hcnsApiAttLocStatusGetHandler, hcnsApiAttLocCheckNowPostHandler, hcnsApiAttLocPingPostHandler, hcnsApiAttBoardGetHandler, hcnsApiAttReportGetHandler, hcnsApiAttFlagExplainPostHandler, hcnsApiAttFlagSeenPostHandler, hcnsApiAttFlagDecidePostHandler, hcnsApiAttMakeupPostHandler, hcnsApiAttMakeupDecidePostHandler, hcnsApiAttAttitudeGetHandler, hcnsApiAttAttitudePostHandler, hcnsApiAttDevicesRegisterPostHandler, hcnsApiAttDevicesGetHandler, hcnsApiAttDevicesDecidePostHandler, hcnsApiSettingsAttendanceCapturePostHandler, hcnsApiSettingsAttendanceConfirmIpPostHandler, hcnsApiSettingsAttendancePostHandler, hcnsApiAttSweepPostHandler, hcnsApiAttendanceGetHandler, hcnsApiAttendancePostHandler, hcnsApiAttendanceReconGetHandler, hcnsApiAttAdminHistoryGetHandler , hrmHandle, hrmHandleInner106 , handleSchedulePolicy };

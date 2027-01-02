'use strict';
/* Handler Quản trị trích từ legacy api() phase post-auth: nhân viên báo lỗi
   cho Admin (audit + thông báo). ops.today/read-model còn legacy. */
const LEGACY_ENDPOINTS = Object.freeze(['/api/dashboard', '/api/audit']);
async function clientErrorHandler(deps, ctx) {
  const { req, res, user } = ctx;
  const b = await deps.readBody(req);
  const title = String(b.title || 'Lỗi thao tác').slice(0, 120);
  const message = String(b.message || '').slice(0, 300);
  const view = String(b.view || '').slice(0, 60);
  deps.audit(req, user, 'Lỗi nhân viên báo Admin', `${user.name} (${user.boPhan}) · màn ${view || '—'} · ${title}: ${message}`);
  try {
    const admins = deps.state.staff.filter(x => x.active && deps.isAdmin(x));
    if (admins.length) await deps.insertNotifications(admins.map(a => [deps.nowVi(), user.name, a.name, `[Lỗi nhân viên] ${user.name} (${user.boPhan}) · ${title}: ${message}`, '']));
  } catch (e) { console.error('[client-error] thông báo Admin lỗi:', e.message); }
  return deps.send(res, 200, { ok: true });
}
/* Handler thật trích nguyên văn từ legacy api() 24/12/2026 (đợt tách
   toàn bộ handler 11 module): giữ nguyên nghiệp vụ/API/thứ tự gate,
   dependency tiêm từ legacy, không đổi database/giao diện. */
async function quantriApiRemindersGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { dbConfigured, dbEnsureRemindersSchema, dbQuery, reminderPub, send } = deps;

    if (!dbConfigured()) return send(res, 200, { ok: true, dbReady: false, reminders: [] });
    await dbEnsureRemindersSchema();
    /* Chưa hủy + liên quan tới tôi (được giao cho tôi hoặc tôi tạo).
       Sắp xếp: chưa xong trước (due_date tăng dần → quá hạn tự lên đầu,
       rồi hôm nay, rồi sắp tới), đã xong xuống cuối. */
    const rows = (await dbQuery(
      `SELECT * FROM reminders WHERE cancelled_at = '' AND (assignee_id = $1 OR created_by_id = $1)
       ORDER BY (done_at <> '') ASC, due_date ASC, due_time ASC, id ASC LIMIT 300`, [String(user.id)])).rows;
    return send(res, 200, { ok: true, dbReady: true, reminders: rows.map(reminderPub) }, { etag: true });
  }

async function quantriApiRemindersPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, dbEnsureRemindersSchema, dbQuery, isAdmin, readBody, refreshHr, reminderPub, send, state } = deps;

    if (!dbConfigured()) return send(res, 503, { error: 'Chưa cấu hình PostgreSQL — chưa lưu được nhắc việc.' });
    const b = await readBody(req);
    const title = String(b.title || '').trim();
    if (!title) return send(res, 400, { error: 'Chưa nhập nội dung nhắc việc.' });
    const dueDate = String(b.dueDate || '').trim();
    const dm = dueDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const dObj = dm ? new Date(Date.UTC(+dm[1], +dm[2] - 1, +dm[3])) : null;
    if (!dObj || dObj.getUTCFullYear() !== +dm[1] || dObj.getUTCMonth() !== +dm[2] - 1 || dObj.getUTCDate() !== +dm[3])
      return send(res, 400, { error: 'Ngày hạn không hợp lệ.' });
    const dueTime = String(b.dueTime || '').trim();
    if (dueTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(dueTime)) return send(res, 400, { error: 'Giờ hạn không hợp lệ.' });
    const assigneeId = String(b.assigneeId || '').trim() || String(user.id);
    if (assigneeId !== String(user.id) && !isAdmin(user))
      return send(res, 403, { error: 'Chỉ Admin mới được giao nhắc việc cho người khác. Bạn chỉ tạo được nhắc việc cho chính mình.' });
    await refreshHr(false); // danh sách nhân sự làm mới theo TTL như các endpoint nhân sự khác
    const target = state.staff.find(s => String(s.id) === assigneeId && s.active);
    if (!target) return send(res, 400, { error: 'Người được nhắc không tồn tại hoặc đã nghỉ việc.' });
    await dbEnsureRemindersSchema();
    const ins = await dbQuery(`INSERT INTO reminders (title, note, due_date, due_time, assignee_id, assignee_name, created_by_id, created_by_name)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [title.slice(0, 300), String(b.note || '').trim().slice(0, 500), dueDate, dueTime,
       String(target.id), target.name, String(user.id), user.name]);
    const rem = reminderPub(ins.rows[0]);
    audit(req, user, 'Nhắc việc — tạo mới', `${rem.title} · hạn ${rem.dueDate.split('-').reverse().join('/')}${rem.dueTime ? ' ' + rem.dueTime : ''} · giao cho ${rem.assigneeName}`);
    return send(res, 200, { ok: true, reminder: rem });
  }

async function quantriApiRemindersIdActionPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, dbConfigured, dbEnsureRemindersSchema, dbQuery, isAdmin, mRemindAct, nowText, reminderPub, send } = deps;

    if (!dbConfigured()) return send(res, 503, { error: 'Chưa cấu hình PostgreSQL — chưa xử lý được nhắc việc.' });
    await dbEnsureRemindersSchema();
    const id = Number(mRemindAct[1]);
    const row = (await dbQuery('SELECT * FROM reminders WHERE id = $1', [id])).rows[0];
    if (!row || String(row.cancelled_at || '')) return send(res, 404, { error: 'Không tìm thấy nhắc việc này.' });
    const isAssignee = String(row.assignee_id) === String(user.id);
    const isCreator = String(row.created_by_id) === String(user.id);
    const admin = isAdmin(user);
    if (mRemindAct[2] === 'done') {
      if (!isAssignee && !isCreator && !admin) return send(res, 403, { error: 'Chỉ người được giao, người tạo hoặc Admin mới đánh dấu xong nhắc việc này.' });
      if (String(row.done_at || '')) return send(res, 200, { ok: true, reminder: reminderPub(row) });
      const upd = await dbQuery('UPDATE reminders SET done_at = $1, done_by_name = $2 WHERE id = $3 RETURNING *', [nowText(), user.name, id]);
      const rem = reminderPub(upd.rows[0]);
      audit(req, user, 'Nhắc việc — hoàn thành', `${rem.title} · hạn ${rem.dueDate.split('-').reverse().join('/')} · giao cho ${rem.assigneeName}`);
      return send(res, 200, { ok: true, reminder: rem });
    }
    /* cancel — hủy mềm, giữ dấu vết */
    if (!isCreator && !admin) return send(res, 403, { error: 'Chỉ người tạo hoặc Admin mới hủy được nhắc việc này.' });
    const upd = await dbQuery('UPDATE reminders SET cancelled_at = $1 WHERE id = $2 RETURNING *', [nowText(), id]);
    const rem = reminderPub(upd.rows[0]);
    audit(req, user, 'Nhắc việc — hủy', `${rem.title} · hạn ${rem.dueDate.split('-').reverse().join('/')} · giao cho ${rem.assigneeName}`);
    return send(res, 200, { ok: true, reminder: rem });
  }

async function quantriApiPushConfigGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { pushVapidKeys, send } = deps;

    const keys = await pushVapidKeys();
    return send(res, 200, { ok: true, publicKey: keys.publicKey });
  }

async function quantriApiPushSubscribePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { getSettingJson, https, nowFull, pushDbQuery, pushPgConfigured, readBody, send, setSettingJson, tokenHash } = deps;

    const b = await readBody(req);
    const sub = (b && b.subscription) || {};
    const endpoint = String(sub.endpoint || '').trim();
    const p256dh = String((sub.keys || {}).p256dh || '').trim();
    const auth = String((sub.keys || {}).auth || '').trim();
    const sessionHash = tokenHash ? tokenHash((req.headers.authorization || '').replace(/^Bearer\s+/i, '')) : '';
    if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !p256dh || !auth)
      return send(res, 400, { error: 'Đăng ký thông báo chưa đúng định dạng.' });
    if (pushPgConfigured()) {
      try {
        await pushDbQuery(`INSERT INTO push_subscriptions (staff_id, staff_name, endpoint, p256dh, auth, created_at, last_ok_at, session_hash)
          VALUES ($1,$2,$3,$4,$5,$6,$6,$7)
          ON CONFLICT (endpoint) DO UPDATE SET staff_id=EXCLUDED.staff_id,
            staff_name=EXCLUDED.staff_name, p256dh=EXCLUDED.p256dh,
            auth=EXCLUDED.auth, last_ok_at=EXCLUDED.last_ok_at,
            session_hash=EXCLUDED.session_hash`,
          [String(user.id || ''), String(user.name || ''), endpoint, p256dh, auth, nowFull(), sessionHash]);
      } catch (e) {
        console.error('[push] lưu đăng ký Neon Nhân viên lỗi:', e.message);
        return send(res, 503, { error: 'Chưa lưu được đăng ký thông báo. Bấm Thử lại sau ít phút.' });
      }
    } else {
      const all = getSettingJson('push_subscriptions', []);
      const list = (Array.isArray(all) ? all : []).filter(x => x.endpoint !== endpoint);
      list.push({ staff_id: String(user.id || ''), staff_name: String(user.name || ''),
        endpoint, p256dh, auth, created_at: nowFull(), session_hash: sessionHash });
      await setSettingJson('push_subscriptions', list.slice(-500));
    }
    return send(res, 200, { ok: true, subscribed: true });
  }

async function quantriApiPushUnsubscribePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { pushDeleteEndpoint, readBody, send } = deps;

    const b = await readBody(req);
    await pushDeleteEndpoint(String((b && b.endpoint) || ''), user);
    return send(res, 200, { ok: true });
  }

async function quantriApiPushTestPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { nowVi, pushNotifyRows, pushSubsForNames, send } = deps;

    const subs = await pushSubsForNames([user.name]);
    if (!subs.length) return send(res, 200, { ok: true, sent: 0, message: 'Thiết bị này chưa bật thông báo.' });
    await pushNotifyRows([[nowVi(), 'Hệ thống', user.name, 'Thông báo thử VITOT — thoát app vẫn nhận được tin này.', '']]);
    return send(res, 200, { ok: true, sent: subs.length });
  }

async function quantriApiMessagesGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { LEGACY_BACKGROUND, attIsManager, dbQuery, maybeRetentionPurge, messageKind, messageVisible, msgReadFlagCache, refreshHr, send, staffSafeText, state, systemPgActive, todayKey } = deps;

    if (LEGACY_BACKGROUND) await maybeRetentionPurge().catch(() => null); /* v85 retention một đường nền nhà chính */
    await refreshHr(false); // .81: tin nhắn + nhân sự làm mới theo TTL 25s
    /* v42: RAM chỉ kéo tin mới (delta) nên cờ đã đọc ghi ở tab/
       tiến trình khác có thể cũ; đồng bộ một chiều đã đọc từ Neon
       trước khi trả, không bao giờ hạ đã đọc thành chưa đọc. */
    if (systemPgActive()) {
      try {
        /* v39: đệm cờ đã đọc 30s/người — poll thông báo 30-120s
           của mọi máy trước đây mỗi lượt 1 query Neon Nhân viên. */
        const readHit39 = msgReadFlagCache.get(user.name);
        let readSet;
        if (readHit39 && Date.now() - readHit39.at < 30000) readSet = readHit39.set;
        else {
          const rr = await dbQuery('SELECT id FROM notifications WHERE recipient = $1 AND read = true', [user.name]);
          readSet = new Set(rr.rows.map(x => Number(x.id)));
          msgReadFlagCache.set(user.name, { at: Date.now(), set: readSet });
        }
        for (const m of state.messages) if (m.to === user.name && readSet.has(Number(m.id || m.row))) m.read = true;
      } catch (e) { console.error('Đồng bộ cờ đã đọc thông báo lỗi:', e.message); }
    }
    /* v151: Thông báo chỉ nhắn tin bộ phận + phạt (June chốt
       14:05 17/12/2026); đăng nhập xem ở Theo dõi thao tác. */
    const mine0 = state.messages.filter(m => (m.to === user.name || m.from === user.name) && messageVisible(m))
      .map(m => ({ ...m, kind: messageKind(m) }));
    /* .94: thông báo lỗi hệ thống không hiện phía Sale thường — kể cả
       thông báo cũ đã gửi kèm bằng chứng/IP/GPS cũng lọc khi đọc. */
    const mine = attIsManager(user) ? mine0 : mine0.map(m => (m.to === user.name && m.from !== user.name) ? { ...m, content: staffSafeText(m.content) } : m);
    /* v162: màn Thông báo chỉ nhận 200 tin mới nhất; unread/total
       vẫn đếm đúng toàn bộ. Tin cũ hơn vẫn ở Neon Nhân viên/Sheet
       cầu tạm, không xóa. */
    const scope85 = String(url.searchParams.get('scope') || '');
    const scoped85 = scope85 === 'inbox-today'
      ? mine.filter(m => { if (m.to !== user.name) return false; const t85 = String(m.time || ''); const d85 = t85.match(/(\d{2})\/(\d{2})\/(\d{4})/); return !!d85 && (d85[3] + '-' + d85[2] + '-' + d85[1]) === todayKey(); /* June 01/01/2027: thông báo chỉ lưu/hiển thị trong ngày */ })
      : mine;
    const total = scoped85.length;
    const page = scoped85.slice(0, 200); /* v85 inbox-today lọc trước slice */
    return send(res, 200, { messages: page, total, truncated: total > page.length, unread: scoped85.filter(m => m.to === user.name && !m.read).length }, { etag: true });
  }

async function quantriApiMessagesPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { canSendMessages, departmentNames, insertNotifications, loadMessages, nowVi, readBody, requireWritable, send, state } = deps;

    /* Chặn cứng phía máy chủ (v1.291126.26): chỉ Admin hoặc tài khoản được
       phân quyền 'msg-send' mới gửi được — tài khoản thường chỉ đọc. */
    if (!canSendMessages(user)) return send(res, 403, { error: 'Tài khoản của bạn chưa được phân quyền gửi thông báo / tin nhắn. Chỉ Admin hoặc tài khoản được Admin phân quyền mới gửi được.' });
    const b = await readBody(req);
    const content = String(b.content || '').trim();
    if (!content) return send(res, 400, { error: 'Chưa nhập nội dung.' });
    const to = String(b.to || '').trim();
    let recipients = [];
    if (to === 'Tất cả') recipients = state.staff.filter(s => s.active && s.name !== user.name).map(s => s.name);
    else if (departmentNames().includes(to)) recipients = state.staff.filter(s => s.active && s.boPhan === to && s.name !== user.name).map(s => s.name);
    else if (state.staff.some(s => s.active && s.name === to)) recipients = [to];
    if (!recipients.length) return send(res, 400, { error: 'Chưa chọn người nhận hợp lệ.' });
    try { requireWritable(); } catch (e) { return send(res, 403, { error: e.message }); }
    const rows = recipients.map(r => [nowVi(), user.name, r, content, '']);
    const insertedMsgs = await insertNotifications(rows); /* .92 rẽ nguồn; v3.09 pg tự cập nhật bộ nhớ, Sheet mới nạp lại tab */
    if (!insertedMsgs) await loadMessages();
    return send(res, 200, { ok: true, sent: recipients.length });
  }

async function quantriApiMessagesReadAllPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { audit, markMessagesRead, readBody, send } = deps;

    const b = await readBody(req).catch(() => ({}));
    const scope = p === '/api/messages/read-all' ? 'all' : String((b && b.scope) || 'all');
    try {
      const r = await markMessagesRead(user, scope);
      if (r.marked) audit(req, user, 'Thông báo — đã đọc tất cả', `${r.marked} thông báo (${scope === 'schedule-reg' ? 'đăng ký lịch' : 'tất cả'}) · còn chưa đọc ${r.unread}`);
      return send(res, 200, { ok: true, marked: r.marked, unread: r.unread, total: r.total, persisted: r.persisted });
    } catch (e) {
      return send(res, e.status || 500, { error: e.message || 'Chưa đánh dấu đã đọc được.' });
    }
  }

async function quantriApiMessagesReadPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DRY_RUN, HR_TABS, WRITABLE, apiValuesGet, apiValuesUpdate, connIds, dbEnsureSystemSchema, dbQuery, loadMessages, readBody, send, state, systemPgActive } = deps;

    const b = await readBody(req);
    const m = state.messages.find(x => x.row === Number(b.row) && x.to === user.name);
    if (!m) return send(res, 404, { error: 'Không tìm thấy tin nhắn.' });
    /* .92 (Module 4): nguồn Hệ thống 'pg' → row của tin chính là id
       trong bảng notifications; cập nhật đúng dòng đó. Lỗi ghi thì giữ
       trạng thái trong bộ nhớ như đường Sheet. */
    if (systemPgActive()) {
      try {
        await dbEnsureSystemSchema();
        const upd = await dbQuery('UPDATE notifications SET read = true WHERE id = $1 AND recipient = $2 RETURNING id', [m.row, user.name]);
        if (!upd.rows.length) return send(res, 404, { error: 'Không tìm thấy tin nhắn.' });
      } catch (e) {
        console.error('Đánh dấu đã đọc trên PostgreSQL lỗi:', e.message);
        return send(res, 503, { error: 'Chưa đánh dấu đã đọc được, thử lại giúp nhé.' });
      }
      m.read = true;
      return send(res, 200, { ok: true, persisted: true });
    }
    m.read = true;
    try {
      if (WRITABLE && !DRY_RUN) {
        /* .65 — CHỐNG LỆCH DÒNG SAU CHÈN-ĐẦU (.64): số dòng của tin trong
           bộ nhớ có thể đã bị đẩy xuống bởi tin mới chèn lên đầu tab sau
           lần loadMessages gần nhất → ghi thẳng E{dòng cũ} sẽ đánh dấu
           "Đã đọc" NHẦM sang tin khác. Nay KIỂM TRA danh tính dòng hiện
           tại trên Sheet trước khi ghi: khớp (giờ/gửi/nhận/nội dung) thì
           ghi ngay; lệch → đọc lại cả tab, tìm lại đúng tin theo danh
           tính rồi mới ghi vào dòng đúng; không tìm thấy thì thôi (giữ
           trạng thái trong bộ nhớ như cũ). */
        const hrId = connIds().hr;
        const sameMsg = (r, x) => String((r || [])[0] || '') === x.time && String((r || [])[1] || '') === x.from && String((r || [])[2] || '') === x.to && String((r || [])[3] || '') === x.content;
        const cur = await apiValuesGet(hrId, HR_TABS.msg, `A${m.row}:E${m.row}`);
        if (sameMsg(cur[0], m)) {
          await apiValuesUpdate(hrId, HR_TABS.msg, `E${m.row}`, [['Đã đọc']], true);
        } else {
          await loadMessages();
          const m2 = state.messages.find(x => x.to === user.name && x.time === m.time && x.from === m.from && x.content === m.content);
          if (m2) { m2.read = true; await apiValuesUpdate(hrId, HR_TABS.msg, `E${m2.row}`, [['Đã đọc']], true); }
        }
      } else if (WRITABLE || DRY_RUN) {
        await apiValuesUpdate(connIds().hr, HR_TABS.msg, `E${m.row}`, [['Đã đọc']], true);
      }
    } catch (e) { /* giữ trạng thái trong bộ nhớ */ }
    return send(res, 200, { ok: true });
  }

async function quantriApiProceduresGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEPTS, deptByKey, ensureErrorCodeQtQdMigration, errorCatalog, getSettingJson, isAdmin, isDirector, procedureList, send, state } = deps;
    if (ensureErrorCodeQtQdMigration) await ensureErrorCodeQtQdMigration();
    const canEdit = isAdmin(user) || user.dept === 'hcns';

    const list = procedureList();
    const seeAll = isAdmin(user) || isDirector(user) || user.dept === 'hcns';
    const items = list.filter(x => x && !x.deleted && (seeAll || x.dept === user.dept || x.dept === 'all'))
      .map(x => ({ id: x.id, dept: x.dept, deptLabel: x.dept === 'all' ? 'Tất cả bộ phận' : deptByKey(x.dept).boPhan, kind: x.kind, title: x.title, body: x.body, order: Number(x.order) || 0, createdBy: x.createdBy || '', createdAt: x.createdAt || '', updatedBy: x.updatedBy || '', updatedAt: x.updatedAt || '' }))
      .sort((a, b) => (a.order - b.order) || String(b.updatedAt).localeCompare(String(a.updatedAt)));
    /* June 22:53 01/01/2027: bảng mã lỗi trong Quy định lấy
       thẳng catalog máy chủ (một nguồn với ghi phạt). Nhân viên
       chỉ thấy bộ phận mình; Admin/HCNS/Giám đốc thấy tất cả.
       Staff (tên+bộ phận) chỉ trả cho người quản lí phạt để
       modal ghi lỗi chọn đúng người theo bộ phận. */
    const deptKeyOfLabel = label => {
      const d = DEPTS.find(x => x.boPhan === label);
      return d ? d.key : '';
    };
    const allCatalog = typeof errorCatalog === 'function' ? errorCatalog() : [];
    const catalog = allCatalog
      .filter(c => seeAll || deptKeyOfLabel(c.dept) === user.dept || c.dept === 'Tất cả')
      .map(c => ({ code: c.code, name: c.name, group: c.group || '', note: c.note || '',
        fine: Number(c.fine) || 0, level: c.level || (Number(c.fine) ? 'Phạt tiền' : 'Nhắc nhở'), kind: c.kind || 'quy-trinh',
        legacyCode: c.legacyCode || '',
        dept: c.dept, deptKey: c.dept === 'Tất cả' ? 'all' : ({ ketoanth: 'ketoan-th', ketoannb: 'ketoan-nb' })[deptKeyOfLabel(c.dept)] || deptKeyOfLabel(c.dept) }));
    const prefixes = (typeof getSettingJson === 'function'
      && getSettingJson('error_catalog_prefixes', {})) || {};
    const staff = seeAll ? ((state && state.staff) || [])
      .filter(x => x.active && x.dept !== 'admin')
      .map(x => ({ name: x.name, dept: x.dept, deptLabel: x.boPhan })) : [];
    return send(res, 200, { ok: true, items, canEdit, catalog, prefixes, staff,
      depts: [...DEPTS.filter(d => d.key !== 'admin').map(d => ({ key: d.key, label: d.boPhan })), { key: 'all', label: 'Tất cả bộ phận' }] });
  }

async function quantriApiProceduresPostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { DEPTS, attNotify, audit, deptByKey, isAdmin, procedureList, readBody, send, setSettingJson, state } = deps;

    if (!isAdmin(user) && user.dept !== 'hcns') return send(res, 403, { error: 'Chỉ Admin/HCNS được sửa Quy trình & Quy định.' });
    const b = await readBody(req);
    const dept = String(b.dept || '').trim();
    const kind = b.kind === 'quy-dinh' ? 'quy-dinh' : 'quy-trinh';
    const title = String(b.title || '').trim().slice(0, 200);
    const body = String(b.body || '').trim().slice(0, 20000);
    if (!(dept === 'all' || DEPTS.some(d => d.key === dept && d.key !== 'admin'))) return send(res, 400, { error: 'Bộ phận không hợp lệ.' });
    if (!title || !body) return send(res, 400, { error: 'Chưa nhập tiêu đề hoặc nội dung.' });
    const list = procedureList();
    const at = new Date().toISOString();
    if (b.id) {
      const i = list.findIndex(x => String(x.id) === String(b.id) && !x.deleted);
      if (i < 0) return send(res, 404, { error: 'Không tìm thấy mục này.' });
      list[i] = { ...list[i], dept, kind, title, body, order: Number(b.order) || Number(list[i].order) || 0, updatedBy: user.name, updatedAt: at };
      audit(req, user, 'Sửa quy trình/quy định', `${deptByKey(dept).boPhan} · ${title}`);
    } else {
      list.unshift({ id: 'proc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), dept, kind, title, body, order: Number(b.order) || 0, createdBy: user.name, createdAt: at, updatedBy: user.name, updatedAt: at });
      audit(req, user, 'Thêm quy trình/quy định', `${deptByKey(dept).boPhan} · ${title}`);
    }
    await setSettingJson('procedures_docs', list);
    const names = ((state && state.staff) || []).filter(x => x.active && x.name !== user.name
      && (dept === 'all' || x.dept === dept || String(x.boPhan || '').toLowerCase() === deptByKey(dept).boPhan.toLowerCase())).map(x => x.name);
    if (names.length && attNotify) await attNotify(names, user.name, `Quy trình & Quy định vừa cập nhật: ${title} (${deptByKey(dept).boPhan}). Mở Quy trình & Quy định để xem bản mới.`).catch(() => {});
    return send(res, 200, { ok: true, updatedAt: at, updatedBy: user.name });
  }

async function quantriApiProceduresDeletePostHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { attNotify, audit, deptByKey, isAdmin, procedureList, readBody, send, setSettingJson, state } = deps;

    if (!isAdmin(user) && user.dept !== 'hcns') return send(res, 403, { error: 'Chỉ Admin/HCNS được xóa Quy trình & Quy định.' });
    const b = await readBody(req);
    const reason = String(b.reason || '').trim();
    if (!reason) return send(res, 400, { error: 'Chưa nhập lý do xóa.' });
    const list = procedureList();
    const i = list.findIndex(x => String(x.id) === String(b.id) && !x.deleted);
    if (i < 0) return send(res, 404, { error: 'Không tìm thấy mục này.' });
    list[i] = { ...list[i], deleted: true, deletedBy: user.name, deletedAt: new Date().toISOString(), deleteReason: reason };
    await setSettingJson('procedures_docs', list);
    audit(req, user, 'Xóa quy trình/quy định', `${list[i].title} · Lý do: ${reason}`);
    const dept = list[i].dept;
    const names = ((state && state.staff) || []).filter(x => x.active && x.name !== user.name
      && (dept === 'all' || x.dept === dept)).map(x => x.name);
    if (names.length && attNotify) await attNotify(names, user.name, `Quy trình & Quy định vừa gỡ mục: ${list[i].title}. Lý do: ${reason}`).catch(() => {});
    return send(res, 200, { ok: true });
  }

/* ===== Mã lỗi trong Quy định (June 22:53 01/01/2027) =====
   Catalog máy chủ là nguồn chuẩn duy nhất. Admin/HCNS thêm mã:
   máy chủ tự cấp mã kế tiếp theo tiền tố bộ phận, không nhập tay,
   không tái sử dụng mã đã xóa (tombstone giữ vết). Sửa nội dung/
   mức phạt không đổi mã/bộ phận. Xóa = ẩn khỏi lựa chọn mới. */
/* June chốt 23:06 01/01/2027: tách lỗi Quy trình/Quy định.
   Mã mới QT/QD + ký hiệu bộ phận + '-' + số, ví dụ QDS-01.
   Quản trị dùng QTO để tránh QTQT; toàn công ty dùng TC. */
const ERROR_DEPT_CODES = { sale: 'S', kho: 'K', vandon: 'VD', ship: 'SH',
  thungan: 'TN', ketoan: 'KT', hcns: 'HC', quantri: 'QTO',
  ketoanth: 'KTH', ketoannb: 'KNB', mkt: 'MKT', shopee: 'SP', all: 'TC' };
const ERROR_PREFIXES = ERROR_DEPT_CODES;
let errorCatalogChain = Promise.resolve();
function withErrorCatalogLock(fn) {
  const run = errorCatalogChain.then(fn, fn);
  errorCatalogChain = run.then(() => {}, () => {});
  return run;
}
async function quantriApiProceduresErrorCodePostHandler(deps, ctx) {
  const { req, res, user } = ctx;
  const { DEPTS, attNotify, audit, deptByKey, ensureErrorCodeQtQdMigration,
    errorCatalog, getSettingJson, isAdmin, normalizeCatalogEntry, readBody,
    saveErrorCatalog, send, setSettingJson, state } = deps;
  if (!isAdmin(user) && user.dept !== 'hcns')
    return send(res, 403, { error: 'Chỉ Admin/HCNS được sửa mã lỗi trong Quy định.' });
  const b = await readBody(req);
  return withErrorCatalogLock(async () => {
    if (ensureErrorCodeQtQdMigration) await ensureErrorCodeQtQdMigration({ locked: true });
    const deptRaw = String(b.dept || '').trim();
    const dept = ({ 'ketoan-th': 'ketoanth', 'ketoan-nb': 'ketoannb' })[deptRaw] || deptRaw;
    const deptDef = dept === 'all' ? { key: 'all', boPhan: 'Tất cả' }
      : DEPTS.find(d => d.key === dept && d.key !== 'admin');
    if (!deptDef) return send(res, 400, { error: 'Bộ phận không hợp lệ.' });
    const kind = b.kind === 'quy-dinh' ? 'quy-dinh' : 'quy-trinh';
    const kindLabel = kind === 'quy-dinh' ? 'Quy định' : 'Quy trình';
    const name = String(b.name || '').trim().slice(0, 300);
    const note = String(b.note || '').trim().slice(0, 2000);
    const fine = Math.max(0, Math.round(Number(b.fine) || 0));
    if (!name) return send(res, 400, { error: 'Chưa nhập nội dung lỗi.' });
    const catalog = errorCatalog().map(c => ({ ...c }));
    const tombstones = getSettingJson('error_catalog_tombstones', []) || [];
    const prefixes = { ...(getSettingJson('error_catalog_prefixes', {}) || {}) };
    let entry;
    if (b.code) {
      const i = catalog.findIndex(c => c.code === String(b.code).trim()
        || (c.legacyCode && c.legacyCode === String(b.code).trim()));
      if (i < 0) return send(res, 404, { error: 'Không tìm thấy mã lỗi này.' });
      if (/^Q[TD][A-Z]+-\d+$/.test(catalog[i].code)
          && (catalog[i].kind || 'quy-trinh') !== kind)
        return send(res, 400, { error: 'Mã đã cấp không đổi loại Quy trình/Quy định; hãy xóa mã này và thêm mã đúng loại.' });
      if (catalog[i].dept !== deptDef.boPhan)
        return send(res, 400, { error: 'Không đổi bộ phận của mã lỗi đã cấp.' });
      entry = normalizeCatalogEntry({ ...catalog[i], name, note, fine, kind,
        level: fine ? 'Phạt tiền' : 'Nhắc nhở' });
      catalog[i] = entry;
      audit(req, user, 'Sửa mã lỗi ' + (entry.kind === 'quy-dinh' ? 'quy định' : 'quy trình'),
        `${entry.code} · ${deptDef.boPhan} · ${name} · ${fine ? fine.toLocaleString('vi-VN') + 'đ' : 'Nhắc nhở'}`);
    } else {
      let deptCode = ERROR_DEPT_CODES[dept] || prefixes[dept] || '';
      if (!deptCode) {
        deptCode = String(b.prefix || '').trim().toUpperCase();
        if (!/^[A-Z]{1,4}$/.test(deptCode))
          return send(res, 400, { error: 'Bộ phận mới cần khai ký hiệu bộ phận 1–4 chữ cái.' });
        const used = new Set([...Object.values(ERROR_DEPT_CODES),
          ...Object.values(prefixes)]);
        if (used.has(deptCode))
          return send(res, 409, { error: 'Ký hiệu này đã dùng cho bộ phận khác.' });
        prefixes[dept] = deptCode;
        await setSettingJson('error_catalog_prefixes', prefixes);
      }
      const prefix = (kind === 'quy-dinh' ? 'QD' : 'QT') + deptCode + '-';
      const taken = new Set([...catalog.flatMap(c => [c.code, c.legacyCode]),
        ...tombstones.flatMap(t => [String(t && t.code || ''),
          String(t && (t.legacyCode || t.originalCode) || '')])]);
      let max = 0;
      const re = new RegExp('^' + prefix.replace('-', '\\-') + '(\\d+)$');
      taken.forEach(code => {
        const m = String(code).match(re);
        if (m) max = Math.max(max, Number(m[1]) || 0);
      });
      let n = max + 1, code = prefix + String(n).padStart(2, '0');
      while (taken.has(code)) { n++; code = prefix + String(n).padStart(2, '0'); }
      entry = normalizeCatalogEntry({ code, name, kind,
        group: 'Lỗi ' + kindLabel.toLowerCase() + ' ' + deptDef.boPhan,
        note, fine, level: fine ? 'Phạt tiền' : 'Nhắc nhở', dept: deptDef.boPhan });
      catalog.push(entry);
      audit(req, user, 'Thêm mã lỗi ' + kindLabel.toLowerCase(),
        `${entry.code} · ${deptDef.boPhan} · ${name} · ${fine ? fine.toLocaleString('vi-VN') + 'đ' : 'Nhắc nhở'}`);
    }
    await saveErrorCatalog(catalog);
    const names = ((state && state.staff) || [])
      .filter(x => x.active && x.name !== user.name && (dept === 'all' || x.dept === dept))
      .map(x => x.name);
    if (names.length && attNotify)
      await attNotify(names, user.name,
        `Mã lỗi ${entry.kind === 'quy-dinh' ? 'quy định' : 'quy trình'} vừa cập nhật: ${entry.code} · ${entry.name} (${deptDef.boPhan}). Mở Quy trình & Quy định để xem bản mới.`).catch(() => {});
    return send(res, 200, { ok: true, entry: { ...entry, deptKey: deptRaw } });
  });
}
async function quantriApiProceduresErrorCodeDeletePostHandler(deps, ctx) {
  const { req, res, user } = ctx;
  const { attNotify, audit, ensureErrorCodeQtQdMigration, errorCatalog,
    getSettingJson, isAdmin, readBody, saveErrorCatalog, send,
    setSettingJson, state } = deps;
  if (!isAdmin(user) && user.dept !== 'hcns')
    return send(res, 403, { error: 'Chỉ Admin/HCNS được xóa mã lỗi trong Quy định.' });
  const b = await readBody(req);
  const reason = String(b.reason || '').trim();
  if (!reason) return send(res, 400, { error: 'Chưa nhập lý do xóa mã lỗi.' });
  return withErrorCatalogLock(async () => {
    if (ensureErrorCodeQtQdMigration) await ensureErrorCodeQtQdMigration({ locked: true });
    const catalog = errorCatalog().map(c => ({ ...c }));
    const i = catalog.findIndex(c => c.code === String(b.code || '').trim()
      || (c.legacyCode && c.legacyCode === String(b.code || '').trim()));
    if (i < 0) return send(res, 404, { error: 'Không tìm thấy mã lỗi này.' });
    const entry = catalog[i];
    const tombstones = getSettingJson('error_catalog_tombstones', []) || [];
    tombstones.push({ ...entry, deletedBy: user.name,
      deletedAt: new Date().toISOString(), deleteReason: reason });
    await setSettingJson('error_catalog_tombstones', tombstones);
    catalog.splice(i, 1);
    await saveErrorCatalog(catalog);
    audit(req, user, 'Xóa mã lỗi ' + (entry.kind === 'quy-dinh' ? 'quy định' : 'quy trình'),
      `${entry.code} · ${entry.dept} · ${entry.name} · Lý do: ${reason}`);
    const names = ((state && state.staff) || [])
      .filter(x => x.active && x.name !== user.name
        && (entry.dept === 'Tất cả' || x.boPhan === entry.dept)).map(x => x.name);
    if (names.length && attNotify)
      await attNotify(names, user.name,
        `Mã lỗi ${entry.kind === 'quy-dinh' ? 'quy định' : 'quy trình'} vừa gỡ mã ${entry.code} · ${entry.name}. Lý do: ${reason}`).catch(() => {});
    return send(res, 200, { ok: true, deletedCode: entry.code });
  });
}


async function quantriApiAuditGetHandler(deps, ctx) {
  const { req, res, url, user, method, path: p } = ctx;
  const { auditTimeKey, loadAuditRows, needFeature, send } = deps;

    if (!needFeature(req, res, 'settings-audit')) return; // chưa cấp quyền Theo dõi thao tác: 403, không trả dữ liệu gì
    const fromRaw = String(url.searchParams.get('from') || '').trim();
    const toRaw = String(url.searchParams.get('to') || '').trim();
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    let fromKey = fromRaw ? auditTimeKey(fromRaw) : '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(fromRaw)) fromKey = fromRaw + ' 00:00:00';
    let toKey = toRaw ? auditTimeKey(toRaw) : '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(toRaw)) toKey = toRaw + ' 23:59:59'; // chọn ngày → tính hết ngày đó
    /* v2.221226.5: lọc/đếm/giới hạn 300 ngay SQL, không kéo toàn audit_log. */
    const auditOpts = { fromKey, toKey, q, limit: 300 };
    const [rows, total] = await Promise.all([
      loadAuditRows(auditOpts),
      loadAuditRows({ ...auditOpts, countOnly: true })
    ]);
    return send(res, 200, { rows, total, truncated: total > 300 });
  }

/* Handler root handleWorkflow chuyển vào module quantri 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleWorkflow(deps, req,res,url) {
  const { CONN_DURABLE, HR_WRITE_DEPTS, SHARED_KEY_WRITE, WF_ORDER_NEXT, WF_ORDER_STATES, applyLeaveRecord, autoRecordLeave, canonicalDeptKey, clearDataCache, connAudit, connDurableReady, connLoad, connSave, connSaveAndWait, crypto, durableQuery, generateStaffPin, getSession, hrBodyHas, hrBodyPick, hrCleanDate, hrCleanNum, hrCleanPeriod, hrCleanText, hrDateOnly, hrDaysInclusive, hrDefaultModes, hrFindRecord, hrLeavePublic, hrModeNorm, hrNormKey, hrRejectSensitive, hrSamePerson, hrStatusText, https, isAdminLike, isDirectorUser, isTrueAdmin, leaveAutoEligible, neonStaffWrite, normalizeCurrentLeaves, readBody, schedulePolicy, sendJson, sharedKeyCanWrite, staffDeptLabel, staffSourceIdOf, staffStatusIsInactive, syncDevicePolicy, systemSettings, tokenUserCache, upstream, wfAuth, wfCan, wfLog, wfPublic, wfState, wfSummary } = deps;
  let { legacyStaffCache } = deps;
  try {
  const user=await wfAuth(req,res); if(!user)return;
  let data; try{data=connLoad();}catch{return sendJson(req,res,500,{error:'Kho dữ liệu chưa mở được.'});}
  const w=wfState(data);
  if(normalizeCurrentLeaves(w))connSave();
  if(req.method==='GET'){
    /* v106: màn Đóng góp chỉ lấy improvements, không kéo workflow full. */
    if(url.searchParams.get('part')==='improvements'){
      const pub=wfPublic(w,user,data);
      return sendJson(req,res,200,{ok:true,improvements:pub.improvements||[]});
    }
    return sendJson(req,res,200,wfPublic(w,user,data));
  }
  if(req.method!=='POST')return sendJson(req,res,405,{error:'Method not allowed'});
  let body; try{body=await readBody(req, 256 * 1024);}catch(e){return sendJson(req,res,400,{error:e.message});}
  const act=String(body.action||'');
  req.__rt={kind:'workflow',action:act,dept:user.dept,
    collection:String(body.collection||'').slice(0,40)};
  const now=new Date().toISOString();
  const fail=(st,msg)=>sendJson(req,res,st,{ok:false,error:msg});
  if(act==='order-create'){
    if(!wfCan(user,['sale','shopee']))return fail(403,'Chỉ Sale/Admin tạo đơn trong chuỗi này.');
    const cust=String(body.customer||'').trim();
    if(!cust)return fail(400,'Thiếu tên khách hàng.');
    const clientId=String(body.id||'').slice(0,40);
    if(clientId&&w.orders.some(x=>x.id===clientId)){
      const exist=w.orders.find(x=>x.id===clientId);
      if(exist.createdBy!==user.name&&!isAdminLike(user))
        return fail(409,'Mã đơn này đã thuộc người tạo khác.');
      /* v35: idempotent chỉ OK khi đã bền, không trả OK trên bản
         ghi còn trong bộ nhớ chờ debounce. */
      try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được đơn vào Neon: '+e.message);}
      return sendJson(req,res,200,{ok:true,idempotent:true,order:exist,...wfPublic(w,user,data)});
    }
    const id=clientId||('DH-'+String(++w.seq.order).padStart(4,'0'));
    const o={id,customer:cust,phone:String(body.phone||'').slice(0,30),
      address:String(body.address||'').slice(0,200),
      items:String(body.items||'').slice(0,300),
      cod:Math.max(0,Number(body.cod||0)||0),state:WF_ORDER_STATES.includes(body.state)?body.state:'MỚI',ship:String(body.ship||'').slice(0,80),
      createdBy:user.name,createdAt:now,history:[{at:now,actor:user.name,dept:user.dept,to:'MỚI'}]};
    w.orders.unshift(o); w.orders=w.orders.slice(0,1000);
    wfLog(w,user,'order-create','Tạo đơn '+id,cust+' · COD '+o.cod);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,201,{ok:true,order:o,...wfPublic(w,user,data)});
  }
  if(act==='order-assign'){
    if(!wfCan(user,['vandon']))return fail(403,'Chỉ Vận đơn/Admin gán ship.');
    const ids=Array.isArray(body.ids)?body.ids.map(x=>String(x)).slice(0,100):[String(body.id||'')];
    const ship=String(body.ship||'').trim().slice(0,80);
    if(!ship)return fail(400,'Thiếu ship được gán.');
    let n=0;
    for(const oid of ids){const o=w.orders.find(x=>x.id===oid);if(!o)continue;
      o.ship=ship;o.history.push({at:now,actor:user.name,dept:user.dept,to:o.state,reason:'Gán ship '+ship});n++;}
    if(!n)return fail(404,'Không thấy đơn để gán ship.');
    wfLog(w,user,'order-assign','Gán ship '+ship,n+' đơn');
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,200,{ok:true,assigned:n,...wfPublic(w,user,data)});
  }
  if(act==='order-transition'){
    const o=w.orders.find(x=>x.id===String(body.id||''));
    if(!o)return fail(404,'Không thấy đơn này (có thể đã bị xóa).');
    const step=(WF_ORDER_NEXT[o.state]||[]).find(x=>x.to===String(body.to||''));
    if(!step)return fail(409,'Đơn đang ở '+o.state+', không chuyển thẳng sang '+String(body.to||'')+' được.');
    if(!wfCan(user,step.depts))return fail(403,'Bước "'+step.label+'" thuộc bộ phận: '+step.depts.join(', ')+'.');
    if(step.reason&&!String(body.reason||'').trim())return fail(400,'Bước này bắt buộc ghi lý do.');
    if(o.state==='CHỜ CHUYỂN HÀNG')o.ship=String(body.ship||user.name).slice(0,80);
    o.state=step.to;
    o.history.push({at:now,actor:user.name,dept:user.dept,to:step.to,reason:String(body.reason||'').slice(0,200)});
    wfLog(w,user,'order-transition',step.label+' · '+o.id,'Sang '+step.to);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,200,{ok:true,order:o,...wfPublic(w,user,data)});
  }
  if(act==='weigh-create'){
    if(!wfCan(user,['sale']))return fail(403,'Chỉ Sale/Admin tạo phiếu cân.');
    const items=String(body.items||'').trim();
    if(!items)return fail(400,'Thiếu sản phẩm cần cân.');
    const clientId=String(body.id||'').slice(0,40);
    if(clientId&&w.weigh.some(x=>x.id===clientId)){
      const exist=w.weigh.find(x=>x.id===clientId);
      if(exist.createdBy!==user.name&&!isAdminLike(user))
        return fail(409,'Mã phiếu cân này đã thuộc người tạo khác.');
      try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được phiếu cân vào Neon: '+e.message);}
      return sendJson(req,res,200,{ok:true,idempotent:true,ticket:exist,...wfPublic(w,user,data)});
    }
    const id=clientId||('PC-'+String(++w.seq.weigh).padStart(4,'0'));
    const lines=Array.isArray(body.lines)?body.lines.slice(0,50).map(l=>({
      prod:String(l.prod||'').slice(0,160),note:String(l.note||'').slice(0,200),
      st:String(l.st||'cho').slice(0,20),kg:l.kg==null?'':String(l.kg).slice(0,20),
      khoBy:String(l.khoBy||'').slice(0,80),order:String(l.order||'').slice(0,40),
      recall:Math.max(0,Number(l.recall||0)||0),takenBy:String(l.takenBy||'').slice(0,80)})):[];
    const t={id,items,lines,note:String(body.note||'').slice(0,200),state:'CHỜ CÂN',
      kg:null,createdBy:user.name,weighedBy:'',createdAt:now,
      history:[{at:now,actor:user.name,to:'CHỜ CÂN'}]};
    w.weigh.unshift(t); wfLog(w,user,'weigh-create','Tạo phiếu cân '+id,items);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,201,{ok:true,ticket:t,...wfPublic(w,user,data)});
  }
  if(act==='weigh-done'){
    if(!wfCan(user,['kho']))return fail(403,'Chỉ Kho/Admin xác nhận cân.');
    const t=w.weigh.find(x=>x.id===String(body.id||''));
    if(!t)return fail(404,'Không thấy phiếu cân này.');
    if(t.state!=='CHỜ CÂN'&&!(Array.isArray(body.lines)&&body.lines.length))
      return fail(409,'Phiếu đã ở trạng thái '+t.state+'.');
    const kg=Number(body.kg);
    if(!(kg>0))return fail(400,'Nhập số kg cân thực tế lớn hơn 0.');
    t.kg=Math.round(kg*100)/100; t.state='ĐÃ CÂN'; t.weighedBy=user.name;
    if(Array.isArray(body.lines)&&body.lines.length)t.lines=body.lines.slice(0,50).map(l=>({
      prod:String(l.prod||'').slice(0,160),note:String(l.note||'').slice(0,200),
      st:String(l.st||'da-can').slice(0,20),kg:l.kg==null?String(t.kg):String(l.kg).slice(0,20),
      khoBy:String(l.khoBy||user.name).slice(0,80),order:String(l.order||'').slice(0,40),
      recall:Math.max(0,Number(l.recall||0)||0),takenBy:String(l.takenBy||'').slice(0,80)}));
    t.history.push({at:now,actor:user.name,to:'ĐÃ CÂN',kg:t.kg});
    wfLog(w,user,'weigh-done','Kho cân xong '+t.id,t.kg+' kg');
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,200,{ok:true,ticket:t,...wfPublic(w,user,data)});
  }
  if(act==='schedule-register'){
    /* v98 KHẨN (June): lịch nhân viên đăng kí xong tải lại về cũ.
       Gốc: bấm ngày trên lịch chỉ đổi state trình duyệt, không
       gọi lưu; snapshot dùng chung lại bị cắt/ghi đè toàn cục.
       Nay mỗi đăng kí ghi bản ghi riêng tại đây và chờ ghi bền
       Neon xác nhận mới đáp thành công. Nhân viên chỉ ghi cho
       chính mình; Admin-like sửa hộ mọi nhân sự. Khóa lịch:
       nhân viên thường bị chặn ở server (chốt cuối). */
    const schedPriv=isAdminLike(user)||user.dept==='hcns'; if(!schedPriv&&!schedulePolicy(data).open)return fail(403,'Đăng kí lịch chưa mở theo ngày auto đã cấu hình.');
    const rawEntries=Array.isArray(body.entries)&&body.entries.length
      ?body.entries.slice(0,62):[body];
    const entries=[];
    for(const b of rawEntries){
      const date=String(b.date||'').slice(0,10);
      const modeKey=['cty','online','parttime','partner','off'].includes(b.modeKey)?b.modeKey:'';
      const code=String(b.code||'').slice(0,10);
      const shift=String(b.shift||code||modeKey||'').slice(0,40);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!shift)
        return fail(400,'Thiếu ngày hoặc ca đăng kí.');
      /* v2.201226.3: ngày thật + không quá xa + ca trong danh sách chuẩn */
      const dt=new Date(date+'T00:00:00Z');
      if(isNaN(dt)||dt.toISOString().slice(0,10)!==date)
        return fail(400,'Ngày đăng kí lịch không hợp lệ.');
      const todayBkk=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      if(date>todayBkk.slice(0,8)+'31'&&date.slice(0,7)>todayBkk.slice(0,7))
        {const lim=new Date(Date.UTC(+todayBkk.slice(0,4),+todayBkk.slice(5,7)+1,0)).toISOString().slice(0,10);
         if(date>lim)return fail(400,'Chỉ đăng ký lịch tới hết tháng sau.');}
      if(code&&!['S','C','P','Đ','OFF','NGHI'].includes(code.toUpperCase()))
        return fail(400,'Mã ca đăng kí không hợp lệ.');
      const name=schedPriv?String(b.name||user.name).trim().slice(0,80):user.name;
      if(!name)return fail(400,'Thiếu tên nhân viên đăng kí lịch.');
      if(!schedPriv&&b.name&&String(b.name).trim()!==user.name)
        return fail(403,'Nhân viên chỉ đăng kí lịch cho chính mình.');
      entries.push({name,
        dept:schedPriv?String(b.dept||user.dept).slice(0,30):user.dept,
        date,shift,code,modeKey,
        form:String(b.form||'Tại công ty').slice(0,40),
        mode:String(b.mode||b.form||'').slice(0,40),
        hours:String(b.hours||'').slice(0,30)});
    }
    /* June 20/12/2026: mỗi người nghỉ 1 ngày/tuần (Thứ 2–Chủ nhật)
       không cần đơn; từ ngày nghỉ thứ 2 phải có đơn xin phép đang
       chờ duyệt/đã duyệt bao phủ đúng ngày. Admin sửa hộ được. */
    if(!schedPriv){
      const isRest=e=>e.modeKey==='off'||['P','Đ','OFF','NGHI'].includes(String(e.code||'').toUpperCase())
        ||/^(off|nghỉ|nghi)/i.test(String(e.shift||''));
      const mondayOf=iso=>{const d=new Date(iso+'T12:00:00Z');
        const dow=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-dow);
        return d.toISOString().slice(0,10);};
      const addD=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');
        d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
      const covered=(name,date)=>(w.leaves||[]).some(x=>!x.deleted
        &&x.name===name&&['CHỜ DUYỆT','ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(String(x.state||'').toUpperCase())
        &&String(x.from||'')<=date&&date<=String(x.to||x.from||''));
      const byPersonWeek=new Map();
      const seed=(name,date)=>{const k=name+'|'+mondayOf(date);
        if(!byPersonWeek.has(k))byPersonWeek.set(k,new Set());
        byPersonWeek.get(k).add(date);};
      for(const x of (w.schedule||[])){
        if(!x||x.deleted||!/^\d{4}-\d{2}-\d{2}$/.test(String(x.date||'')))continue;
        if(entries.some(e=>e.name===x.name&&e.date===x.date))continue;
        if(isRest(x))seed(x.name,x.date);
      }
      for(const e of entries){
        if(!isRest(e))continue;
        const k=e.name+'|'+mondayOf(e.date);
        const set=byPersonWeek.get(k)||new Set();
        if(set.size>=1&&!set.has(e.date)&&!covered(e.name,e.date)){
          const mon=mondayOf(e.date);
          return fail(403,'Nghỉ ngày thứ 2 trong tuần '+mon.split('-').reverse().join('/')
            +'–'+addD(mon,6).split('-').reverse().join('/')
            +' cần viết đơn xin phép trước. Nghỉ 1 ngày/tuần không cần đơn.');
        }
        seed(e.name,e.date);
      }
    }
    const saved=[];
    for(const e of entries){
      const old=w.schedule.find(x=>x.name===e.name&&x.date===e.date&&(!x.dept||x.dept===e.dept));
      const rec={id:old?old.id:crypto.randomUUID(),...e,
        at:now,updatedBy:user.name,source:'schedule-register'};
      w.schedule=w.schedule.filter(x=>!(x.name===e.name&&x.date===e.date&&(!x.dept||x.dept===e.dept)));
      w.schedule.unshift(rec); saved.push(rec);
    }
    w.schedule=w.schedule.slice(0,5000);
    /* Đăng kí trực tiếp ngày nghỉ đầu tiên trong tuần cũng tự ghi
       nhận như đơn 1 ngày: lịch + chấm công + lương cùng một bản
       ghi, không chờ duyệt. Ngày thứ hai đã bị chặn ở trên nếu
       nhân viên tự đăng kí và chưa có đơn xin phép. */
    for(const e of saved){
      const rest=e.modeKey==='off'||['P','Đ','OFF','NGHI'].includes(String(e.code||'').toUpperCase())
        ||/^(off|nghỉ|nghi)/i.test(String(e.shift||''));
      if(!rest)continue;
      const covered=(w.leaves||[]).some(x=>x&&!x.deleted&&hrSamePerson(x,e)
        &&['CHỜ DUYỆT','ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(x.state)
        &&String(x.from||'')<=e.date&&e.date<=String(x.to||x.from||''));
      if(covered)continue;
      const rec={id:'DT-'+String(++w.seq.leave).padStart(4,'0'),
        staffId:'',name:e.name,dept:e.dept,from:e.date,to:e.date,days:1,
        reason:'Đăng kí nghỉ 1 ngày/tuần trên lịch',
        type:String(e.code||'').toUpperCase()==='Đ'?'dotxuat':'phep',
        donTuId:'',title:'Nghỉ 1 ngày/tuần '+e.date,
        detail:'Đăng kí nghỉ 1 ngày/tuần trên lịch',state:'CHỜ DUYỆT',
        createdBy:user.name,createdAt:now,decidedBy:'',decidedAt:'',
        decisionReason:'',applied:[],source:'schedule-register',
        deleted:false,history:[{at:now,actor:user.name,
          action:'schedule-register',detail:'Đăng kí ngày nghỉ trên lịch'}]};
      const earlier=(w.leaves||[]).filter(x=>x.state==='CHỜ DUYỆT');
      if(leaveAutoEligible(w,rec,earlier)){
        w.leaves.unshift(rec);autoRecordLeave(w,rec,now);
      }
    }
    wfLog(w,user,'schedule-register',
      'Đăng kí lịch '+saved.map(x=>x.date).slice(0,3).join(', '),
      saved.map(x=>x.name+' · '+(x.code||x.shift)).slice(0,3).join(' · '));
    try{await connSaveAndWait();}
    catch(e){return fail(503,'Chưa ghi bền được lịch vào Neon: '+e.message);}
    /* v2.201226.13 slim: client dang ki lich khong can wfPublic
       (records+payload snapshot rat lon) trong moi dap ghi. */
    if(body.slim)return sendJson(req,res,201,{ok:true,record:saved[0]||null,
      records:saved,durable:CONN_DURABLE&&connDurableReady,
      summary:wfSummary(w)});
    return sendJson(req,res,201,{ok:true,record:saved[0]||null,records:saved,
      durable:CONN_DURABLE&&connDurableReady,...wfPublic(w,user,data)});
  }
  if(act==='attendance'){
    const type=body.type==='out'?'out':'in';
    const rec={id:crypto.randomUUID(),name:user.name,dept:user.dept,type,at:now,
      note:String(body.note||'').slice(0,120)};
    w.attendance.unshift(rec); w.attendance=w.attendance.slice(0,2000);
    wfLog(w,user,'attendance',type==='in'?'Vào ca':'Ra ca',now);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,201,{ok:true,record:rec,...wfPublic(w,user,data)});
  }
  /* ----- HCNS thật v20: ghi chỉ HCNS/Admin (Giám đốc xem), xóa
     bắt buộc confirm:true, mọi thao tác nhật ký + lưu kho bền.
     leave-create: nhân viên tự gửi cho mình, HCNS/Admin gửi hộ;
     leave-decide: <3 ngày HCNS/Admin, >=3 ngày Giám đốc, không
     tự duyệt đơn của mình. ----- */
  const HR_ACTIONS=['staff-upsert','staff-delete','contract-upsert','contract-delete',
    'payroll-upsert','payroll-delete','payroll-close','default-mode-set',
    'leave-create','leave-decide','leave-delete'];
  if(HR_ACTIONS.includes(act)){
    const bad=(st,msg)=>{const e=new Error(msg);e.status=st;throw e;};
    /* v35: Giám đốc KHÔNG ghi HCNS (isAdminLike gồm director từng
       lọt hrWrite) — chỉ HCNS/Admin thật; Giám đốc vẫn duyệt nghỉ
       từ 3 ngày ở leave-decide riêng. */
    const hrWrite=HR_WRITE_DEPTS.includes(user.dept)||isTrueAdmin(user);
    const needWrite=()=>{if(!hrWrite)bad(403,'Chỉ HCNS/Admin ghi dữ liệu nhân sự. Giám đốc chỉ xem.');};
    const needConfirm=what=>{
      if(body.confirm!==true)bad(400,what+' cần xác nhận trước (confirm:true).');
    };
    const touch=(rec,action,detail)=>{
      rec.updatedBy=user.name; rec.updatedAt=now;
      rec.history=Array.isArray(rec.history)?rec.history:[];
      rec.history.push({at:now,actor:user.name,dept:user.dept,action,detail:String(detail||'').slice(0,300)});
      rec.history=rec.history.slice(-50);
    };
    const deleteRecord=async(list,label,match,defer)=>{
      needConfirm('Xóa '+label);
      let rec=hrFindRecord(list,body)||list.find(x=>match&&match(x));
      if(!rec){
        rec={id:hrCleanText(body.id,80)||crypto.randomUUID(),
          staffId:hrCleanText(body.staffId,80),name:hrCleanText(body.name,120),
          dept:hrCleanText(body.dept,60),period:body.period?hrCleanPeriod(body.period):'',
          source:'workflow',createdBy:user.name,createdAt:now,history:[]};
        list.unshift(rec);
      }
      rec.deleted=true; rec.deletedBy=user.name; rec.deletedAt=now;
      rec.deleteReason=hrCleanText(body.reason,300);
      touch(rec,act,rec.deleteReason);
      wfLog(w,user,act,'Xóa '+label+' '+(rec.name||rec.id),rec.deleteReason);
      if(defer)return rec;
      try{await connSaveAndWait();}
      catch(e){return fail(503,'Chưa ghi bền được xóa '+label+' vào Neon: '+e.message);}
      return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
    };
    try{
      hrRejectSensitive(body);
      if(act==='staff-upsert'||act==='staff-delete'){
        needWrite();
        if(act==='staff-delete'||body.delete===true){
          needConfirm('Xóa nhân sự');
          const targetName=hrCleanText(body.name,120);
          const targetDept=hrCleanText(body.dept,60);
          const targetId=staffSourceIdOf(body)
            ||hrCleanText(body.id||body.staffId,80);
          if(!targetName||!targetDept)
            bad(400,'Thiếu tên hoặc bộ phận nhân sự cần xóa.');
          if((user.id&&targetId&&String(user.id)===targetId)
             ||(hrNormKey(user.name)===hrNormKey(targetName)
               &&canonicalDeptKey(user.dept)===canonicalDeptKey(targetDept)))
            bad(400,'Không tự xóa tài khoản đang đăng nhập.');
          const cur=hrFindRecord(w.staff,{id:targetId})
            ||w.staff.find(x=>!x.deleted&&hrSamePerson(x,{...body,id:targetId}))
            ||{id:targetId,name:targetName,dept:targetDept,
               sourceId:staffSourceIdOf(body),legacyId:staffSourceIdOf(body),
               role:hrCleanText(body.role,80),phone:hrCleanText(body.phone,30)};
          const reason=hrCleanText(body.reason,300)
            ||'Xóa nhân viên theo xác nhận Admin/HCNS';
          let backend=null, backendError='';
          const sess=getSession(req);
          if(sess&&sess.rec&&sess.rec.token){
            try{
              const up=await upstream(req,'POST','/api/staff/delete-soft',{
                id:staffSourceIdOf(body)||'',name:targetName,
                dept:staffDeptLabel(targetDept),boPhan:staffDeptLabel(targetDept),
                role:hrCleanText(body.role,80),phone:hrCleanText(body.phone,30),
                reason,confirm:true},sess.rec.token);
              if(up.status>=200&&up.status<300)backend=up.json;
              else if(up.status===409)bad(409,String(up.json&&up.json.error
                ||'Có dòng nhân sự trùng, chưa xác định đúng dòng để xóa.'));
              else backendError=String(up.json&&up.json.error||('Backend cũ trả '+up.status));
            }catch(e){
              if(e&&e.status===409)throw e;
              backendError=String(e&&e.message||e);
            }
          }
          let neon=null;
          if(!backend||!(backend.hardDeleted||backend.softDeleted)){
            neon=await neonStaffWrite('delete',cur,
              {...body,id:targetId,__actor:user.name,reason});
          }
          const workflowFound=w.staff.some(x=>!x.deleted
            &&hrSamePerson(x,{...body,id:targetId}));
          if(!(backend&&(backend.hardDeleted||backend.softDeleted))
             &&!(neon&&(neon.hardDeleted||neon.softDeleted))
             &&!workflowFound)
            bad(404,'Không thấy đúng dòng nhân sự này trong database để xóa. Tải lại Nhân sự rồi thử lại.');
          /* v47: giữ hồ sơ workflow, chuyển Đã nghỉ; chỉ tài khoản
             đăng nhập bị xóa ở backend/Neon phía trên. */
          let rec=w.staff.find(x=>hrSamePerson(x,{...body,id:targetId}));
          if(!rec){rec={id:targetId,name:targetName,dept:targetDept,
            sourceId:staffSourceIdOf(body),legacyId:staffSourceIdOf(body),
            role:hrCleanText(body.role,80),phone:hrCleanText(body.phone,30),
            history:[]};w.staff.unshift(rec);}
          rec.status='Đã nghỉ';rec.employmentStatus='Đã nghỉ';
          rec.active=false;rec.resignedAt=now;rec.resignedBy=user.name;
          rec.resignReason=reason;delete rec.deleted;
          touch(rec,'staff-delete',reason);
          wfLog(w,user,'staff-delete',
            'Nhân viên Đã nghỉ '+targetName,
            staffDeptLabel(targetDept)+' · '+reason+' · giữ hồ sơ/lịch sử, xóa tài khoản đăng nhập');
          connAudit(user,'Nhân viên Đã nghỉ',null,
            targetName+' · '+staffDeptLabel(targetDept)+' · '+reason);
          const storage=await connSaveAndWait();
          legacyStaffCache={at:0,rows:null};
          clearDataCache();
          return sendJson(req,res,200,{ok:true,resigned:true,hardDeleted:false,softDeleted:true,status:'Đã nghỉ',
            record:rec,backend,backendError:backendError||undefined,
            neon,storage,...wfPublic(w,user,data)});
        }
        const wantedSourceId=staffSourceIdOf(body);
        let rec=(wantedSourceId&&w.staff.find(x=>!x.deleted
            &&staffSourceIdOf(x)===wantedSourceId))
          ||hrFindRecord(w.staff,body)
          ||w.staff.find(x=>!x.deleted&&body.origName
            &&hrSamePerson(x,{name:body.origName,
              dept:body.origDept||body.dept}))
          ||w.staff.find(x=>!x.deleted&&body.name
            &&hrSamePerson(x,body));
        const created=!rec;
        if(created){
          if(!hrCleanText(body.name,120))bad(400,'Thiếu tên nhân sự.');
          rec={id:wantedSourceId||hrCleanText(body.id||body.staffId,80)
              ||'NV-'+String(++w.seq.staff).padStart(4,'0'),
            sourceId:wantedSourceId,legacyId:wantedSourceId,
            source:'workflow',createdBy:user.name,createdAt:now,history:[]};
        }
        const fields={};
        const put=(key,value)=>{fields[key]=value;};
        if(hrBodyHas(body,['name']))put('name',hrCleanText(body.name,120));
        if(hrBodyHas(body,['dept']))put('dept',canonicalDeptKey(hrCleanText(body.dept,60)));
        if(hrBodyHas(body,['role']))put('role',hrCleanText(body.role,80));
        if(hrBodyHas(body,['employeeCode']))
          put('employeeCode',hrCleanText(body.employeeCode,40));
        if(hrBodyHas(body,['status','employmentStatus']))
          put('status',hrCleanText(hrBodyPick(body,['status','employmentStatus']),60));
        if(hrBodyHas(body,['phone']))put('phone',hrCleanText(body.phone,30));
        if(hrBodyHas(body,['dob']))put('dob',hrCleanDate(body.dob,'Ngày sinh'));
        if(hrBodyHas(body,['address']))put('address',hrCleanText(body.address,240));
        if(hrBodyHas(body,['gmail','email'])){
          const gmail=hrCleanText(hrBodyPick(body,['gmail','email']),120).toLowerCase();
          if(gmail&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(gmail))bad(400,'Gmail chưa đúng dạng.');
          put('gmail',gmail);
        }
        if(hrBodyHas(body,['startDate','joined'])){
          const d=hrCleanDate(hrBodyPick(body,['startDate','joined']),'Ngày vào làm');
          put('startDate',d); put('joined',d);
        }
        if(hrBodyHas(body,['form','workForm','mode','defaultMode'])){
          const form=hrModeNorm(hrBodyPick(body,['form','workForm','mode','defaultMode']));
          put('form',form); put('workForm',form);
        }
        if(hrBodyHas(body,['workTime']))put('workTime',hrCleanText(body.workTime,60));
        if(hrBodyHas(body,['baseSalary','base']))
          put('baseSalary',hrCleanNum(hrBodyPick(body,['baseSalary','base']),'Lương cơ bản'));
        if(hrBodyHas(body,['contractType']))put('contractType',hrCleanText(body.contractType,80));
        if(hrBodyHas(body,['contractEnd','endDate']))
          put('contractEnd',hrCleanDate(hrBodyPick(body,['contractEnd','endDate']),'Ngày hết hạn hợp đồng'));
        if(hrBodyHas(body,['doc']))put('doc',hrCleanText(body.doc,240));
        if(hrBodyHas(body,['docDue']))put('docDue',hrCleanDate(body.docDue,'Hạn bổ sung hồ sơ'));
        if(hrBodyHas(body,['pinStatus']))
          put('pinStatus',hrStatusText(body.pinStatus,'Đã đặt','Chưa đặt'));
        if(hrBodyHas(body,['keyStatus']))
          put('keyStatus',hrStatusText(body.keyStatus,'Đã cài','Chưa cài'));
        if(!fields.name&&!rec.name)bad(400,'Thiếu Họ và tên nhân sự.');
        const recWrite={...rec,...fields,staffId:rec.id,deleted:false};
        /* v4.271226.94 (June 27/12/2026): chỉ Họ và tên, SĐT,
           Địa chỉ bắt buộc; mọi trường còn lại để trống vẫn lưu,
           bổ sung sau. Kiểm tra giá trị cuối cùng sau khi gộp bản
           ghi cũ nên cập nhật từng phần không bị chặn oan. */
        const missingRequired=[
          ['Họ và tên',recWrite.name],
          ['SĐT',recWrite.phone],
          ['Địa chỉ',recWrite.address]
        ].filter(([,value])=>!String(value||'').trim())
          .map(([label])=>label);
        if(missingRequired.length)
          bad(400,'Chưa đủ thông tin bắt buộc: '
            +missingRequired.join(', ')+'.');
        /* v44 tạo lần đầu tự có mã đăng nhập: ưu tiên backend cũ tạo/
           cấp PIN để kiểm trùng cả PIN băm scrypt + mã hóa hai chiều
           + nạp state đăng nhập ngay. Backend không nhận (quyền/bộ
           phận lạ) thì neonStaffWrite dự phòng tự cấp PIN mã hóa. */
        let backendPin=null, backendSaved=null;
        const sess=getSession(req);
        if(!sess||!sess.rec||!sess.rec.token)
          bad(401,'Phiên đã hết hạn, nhập PIN để đăng nhập lại.');
        const listUp=await upstream(req,'GET','/api/staff',null,sess.rec.token);
        if(listUp.status!==200||!listUp.json
            ||!Array.isArray(listUp.json.staff))
          bad(listUp.status||502,String(listUp.json&&listUp.json.error
            ||'Chưa đọc được danh sách nhân sự để lưu đúng dòng.'));
        const list=listUp.json.staff.filter(x=>!x.deleted
          &&!/đã xóa|deleted/i.test(String(x.status||'')));
        const deptLabel=staffDeptLabel(recWrite.dept||body.dept);
        const origDeptLabel=staffDeptLabel(body.origDept||body.dept);
        let candidates=wantedSourceId
          ?list.filter(x=>String(x.id||'')===wantedSourceId)
          :list.filter(x=>hrNormKey(x.name)
              ===hrNormKey(body.origName||recWrite.name)
              &&canonicalDeptKey(x.boPhan||x.dept)
                ===canonicalDeptKey(body.origName?origDeptLabel:deptLabel));
        if(!wantedSourceId&&candidates.length>1){
          const narrowed=candidates.filter(x=>
            (!body.origRole||String(x.role||'')===String(body.origRole))
            &&(!body.phone||String(x.phone||'')===String(body.phone)));
          if(narrowed.length)candidates=narrowed;
        }
        if(candidates.length>1)
          bad(409,'Có '+candidates.length+' dòng trùng '
            +(body.origName||recWrite.name)+' · '+origDeptLabel
            +' nhưng chưa có mã nguồn để sửa đúng dòng. Chưa sửa dòng nào.');
        const found=candidates[0]||null;
        if(recWrite.employeeCode&&list.some(x=>
            String(x.id||'')!==String(found&&found.id||'')
            &&String(x.employeeCode||'').toLowerCase()
              ===String(recWrite.employeeCode).toLowerCase()))
          bad(409,'Mã nhân viên '+recWrite.employeeCode+' đã có người dùng.');
        const active=!staffStatusIsInactive(recWrite.status||'');
        if(found&&found.id){
          recWrite.legacyId=found.id; recWrite.sourceId=found.id;
          if(!recWrite.id||/^NV-/.test(recWrite.id))recWrite.id=found.id;
          recWrite.staffId=recWrite.id;
          const pinMissing=/chưa|chua/i.test(String(found.pinStatus||''));
          for(let attempt=0;attempt<8&&!backendSaved;attempt++){
            const cand=pinMissing?generateStaffPin(null):'';
            const payload={id:found.id,name:recWrite.name,
              boPhan:deptLabel,role:recWrite.role||'',
              active,phone:recWrite.phone||'',
              address:recWrite.address||''};
            if(cand)payload.pin=cand;
            const up=await upstream(req,'POST','/api/staff',payload,
              sess.rec.token);
            if(up.status>=200&&up.status<300){
              backendSaved=(up.json&&up.json.staff)||{...found,
                name:recWrite.name,boPhan:deptLabel,dept:recWrite.dept,
                role:recWrite.role||'',active,phone:recWrite.phone||''};
              backendPin={legacyId:found.id,sourceId:found.id,
                pinAutoIssued:!!cand,
                storedPin:cand||''};
            }else if(cand&&/đã có người dùng|da co nguoi dung/i
                .test(String(up.json&&up.json.error||'')))continue;
            else bad(up.status||502,String(up.json&&up.json.error
              ||'Chưa lưu được bộ phận/vai trò vào nguồn đăng nhập.'));
          }
          if(!backendSaved)
            bad(409,'Chưa cấp được mã đăng nhập không trùng, thử lưu lại.');
        }else{
          if(body.origName||wantedSourceId)
            bad(404,'Không thấy đúng dòng nhân sự cũ để sửa. Tải lại Nhân sự rồi thử lại.');
          for(let attempt=0;attempt<8&&!backendSaved;attempt++){
            const cand=generateStaffPin(null);
            const up=await upstream(req,'POST','/api/staff',
              {name:recWrite.name,boPhan:deptLabel,
               role:recWrite.role||'',pin:cand,active,
               phone:recWrite.phone||'',
               address:recWrite.address||''},sess.rec.token);
            if(up.status>=200&&up.status<300){
              backendSaved=(up.json&&up.json.staff)||null;
              if(!backendSaved||!backendSaved.id){
                const list2Up=await upstream(req,'GET','/api/staff',null,
                  sess.rec.token);
                const list2=list2Up.json&&Array.isArray(list2Up.json.staff)
                  ?list2Up.json.staff:[];
                backendSaved=list2.find(x=>
                  hrNormKey(x.name)===hrNormKey(recWrite.name)
                  &&canonicalDeptKey(x.boPhan||x.dept)
                    ===canonicalDeptKey(deptLabel))||null;
              }
              backendPin={legacyId:backendSaved&&backendSaved.id||'',
                sourceId:backendSaved&&backendSaved.id||'',
                pinAutoIssued:true,storedPin:cand};
            }else if(/đã có người dùng|da co nguoi dung/i
                .test(String(up.json&&up.json.error||'')))continue;
            else bad(up.status||502,String(up.json&&up.json.error
              ||'Chưa tạo được nhân sự trong nguồn đăng nhập.'));
          }
          if(!backendSaved)
            bad(409,'Chưa cấp được mã đăng nhập không trùng, thử lưu lại.');
        }
        /* v43 ghi thật Neon Nhân viên + chờ hộp bền, lỗi thì báo
           đích danh thay vì toast thành công giả. */
        const neon=await neonStaffWrite('upsert',recWrite,
          {...body,__storedPin:backendPin&&backendPin.storedPin||''});
        if(neon&&neon.employeeCode)recWrite.employeeCode=neon.employeeCode;
        const linkedId=(backendSaved&&backendSaved.id)
          ||(neon&&neon.legacyId)||(backendPin&&backendPin.legacyId)||'';
        if(linkedId){recWrite.legacyId=linkedId;recWrite.sourceId=linkedId;
          if(!recWrite.id||/^NV-/.test(recWrite.id))recWrite.id=linkedId;
          recWrite.staffId=recWrite.id;}
        recWrite.pinStatus=(neon&&neon.pinStatus)
          ||(backendPin?'Đã đặt':(recWrite.pinStatus||'Chưa đặt'));
        recWrite.pinAutoIssued=!!((neon&&neon.pinAutoIssued)
          ||(backendPin&&backendPin.pinAutoIssued));
        if(neon&&backendPin)neon.pinAutoIssued=recWrite.pinAutoIssued;
        Object.assign(rec,recWrite);
        if(created)w.staff.unshift(rec);
        /* Bỏ bản ghi workflow trùng cùng mã nguồn/dòng cũ để bảng
           không hiện hai bộ phận cho cùng một người sau khi chuyển. */
        w.staff=w.staff.filter(x=>x===rec||x.deleted
          ||!(linkedId&&staffSourceIdOf(x)===linkedId));
        touch(rec,act,Object.keys(fields).join(', '));
        wfLog(w,user,act,((body.origName||wantedSourceId)
            ?'Sửa nhân sự ':'Thêm nhân sự ')+rec.name,
          [staffDeptLabel(rec.dept),rec.role,
           neon?'Neon Nhân viên':'hộp bền workflow']
            .filter(Boolean).join(' · '));
        const storage=await connSaveAndWait();
        legacyStaffCache={at:0,rows:null};
        clearDataCache();
        if(linkedId){
          for(const [hash,cached] of tokenUserCache)
            if(cached&&cached.user&&String(cached.user.id)===linkedId)
              tokenUserCache.delete(hash);
        }
        return sendJson(req,res,(!body.origName&&!wantedSourceId)?201:200,
          {ok:true,record:rec,backend:backendSaved,neon,storage,
           ...wfPublic(w,user,data)});
      }
      if(act==='contract-upsert'||act==='contract-delete'){
        needWrite();
        if(act==='contract-delete'||body.delete===true)
          return deleteRecord(w.contracts,'hợp đồng',x=>hrSamePerson(x,body)
            &&(!body.startDate||x.startDate===hrDateOnly(body.startDate)));
        const startDate=hrBodyHas(body,['startDate'])
          ?hrCleanDate(body.startDate,'Ngày bắt đầu hợp đồng'):'';
        let rec=hrFindRecord(w.contracts,body)
          ||w.contracts.find(x=>startDate&&hrSamePerson(x,body)&&x.startDate===startDate);
        const created=!rec;
        if(created&&!hrCleanText(body.name,120)&&!hrCleanText(body.staffId,80))
          bad(400,'Thiếu nhân sự của hợp đồng (name hoặc staffId).');
        /* v35: validate toàn bộ fields TRƯỚC khi unshift/gán — lỗi
           ngày/lương không để lại bản ghi ma trong bộ nhớ rồi bị
           ghi bền ở thao tác kế tiếp. */
        const fields={};
        if(hrBodyHas(body,['staffId']))fields.staffId=hrCleanText(body.staffId,80);
        if(hrBodyHas(body,['name']))fields.name=hrCleanText(body.name,120);
        if(hrBodyHas(body,['dept']))fields.dept=hrCleanText(body.dept,60);
        if(hrBodyHas(body,['role']))fields.role=hrCleanText(body.role,80);
        if(hrBodyHas(body,['contractType','type'])){
          fields.contractType=hrCleanText(hrBodyPick(body,['contractType','type']),80);
          fields.type=fields.contractType;
        }
        if(startDate)fields.startDate=startDate;
        if(hrBodyHas(body,['endDate','contractEnd'])){
          fields.endDate=hrCleanDate(hrBodyPick(body,['endDate','contractEnd']),'Ngày hết hạn hợp đồng');
          fields.contractEnd=fields.endDate;
        }
        if(hrBodyHas(body,['baseSalary','base']))
          fields.baseSalary=hrCleanNum(hrBodyPick(body,['baseSalary','base']),'Lương cơ bản');
        if(hrBodyHas(body,['doc']))fields.doc=hrCleanText(body.doc,240);
        if(hrBodyHas(body,['docDue']))fields.docDue=hrCleanDate(body.docDue,'Hạn bổ sung hồ sơ');
        if(hrBodyHas(body,['status']))fields.status=hrCleanText(body.status,60);
        if(hrBodyHas(body,['note']))fields.note=hrCleanText(body.note,300);
        const effStart=fields.startDate||(rec&&rec.startDate)||'';
        const effEnd=fields.endDate||(rec&&rec.endDate)||'';
        if(effStart&&effEnd&&effEnd<effStart)
          bad(400,'Ngày hết hạn hợp đồng trước ngày bắt đầu.');
        if(created){
          rec={id:hrCleanText(body.id,80)
              ||'HD-'+String(++w.seq.contract).padStart(4,'0'),
            source:'workflow',createdBy:user.name,createdAt:now,history:[]};
          w.contracts.unshift(rec);
        }
        Object.assign(rec,fields,{deleted:false});
        if(rec.endDate)rec.contractEnd=rec.endDate;
        touch(rec,act,Object.keys(fields).join(', '));
        wfLog(w,user,act,(created?'Thêm hợp đồng ':'Sửa hợp đồng ')+(rec.name||rec.id),
          [rec.contractType,rec.endDate].filter(Boolean).join(' · '));
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được hợp đồng vào Neon: '+e.message);}
        return sendJson(req,res,created&&!body.id?201:200,{ok:true,record:rec,...wfPublic(w,user,data)});
      }
      if(act==='payroll-upsert'||act==='payroll-delete'||act==='payroll-close'){
        needWrite();
        let period='';
        if(body.period)period=hrCleanPeriod(body.period);
        else if(act==='payroll-delete'){
          const found=hrFindRecord(w.payroll,body);
          if(found)period=found.period;
        }
        if(!period)bad(400,'Thiếu kỳ lương (period dạng YYYY-MM).');
        const per=w.payrollPeriods[period];
        if(act==='payroll-close'){
          if(body.reopen===true){
            if(!hrCleanText(body.reason,300))bad(400,'Mở lại kỳ lương bắt buộc ghi lý do.');
            if(!per||!per.locked)bad(409,'Kỳ '+period+' chưa chốt, không mở lại được.');
            per.locked=false; per.reopenedBy=user.name; per.reopenedAt=now;
            per.reopenReason=hrCleanText(body.reason,300);
            per.history=Array.isArray(per.history)?per.history:[];
            per.history.push({at:now,actor:user.name,action:'payroll-reopen',detail:per.reopenReason});
            wfLog(w,user,act,'Mở lại kỳ lương '+period,per.reopenReason);
          }else{
            needConfirm('Chốt kỳ lương '+period);
            if(per&&per.locked)bad(409,'Kỳ '+period+' đã chốt.');
            w.payrollPeriods[period]={period,locked:true,closedBy:user.name,
              closedAt:now,note:hrCleanText(body.note,300),
              history:[...((per&&per.history)||[]),
                {at:now,actor:user.name,action:'payroll-close',detail:hrCleanText(body.note,300)}]};
            wfLog(w,user,act,'Chốt kỳ lương '+period,hrCleanText(body.note,300));
          }
          try{await connSaveAndWait();}
          catch(e){return fail(503,'Chưa ghi bền được chốt/mở kỳ lương vào Neon: '+e.message);}
          return sendJson(req,res,200,{ok:true,record:w.payrollPeriods[period],
            ...wfPublic(w,user,data)});
        }
        if(per&&per.locked)
          bad(409,'Kỳ '+period+' đã chốt, khóa sửa/xóa. Mở lại kèm lý do trước.');
        if(act==='payroll-delete'||body.delete===true)
          return deleteRecord(w.payroll,'dòng lương',
            x=>x.period===period&&hrSamePerson(x,body));
        let rec=hrFindRecord(w.payroll,body)
          ||w.payroll.find(x=>x.period===period&&hrSamePerson(x,body));
        const created=!rec;
        if(created&&!hrCleanText(body.name,120)&&!hrCleanText(body.staffId,80))
          bad(400,'Thiếu nhân sự của dòng lương (name hoặc staffId).');
        /* v35: validate số lương trước khi unshift/gán. */
        const fields={period};
        if(hrBodyHas(body,['staffId']))fields.staffId=hrCleanText(body.staffId,80);
        if(hrBodyHas(body,['name']))fields.name=hrCleanText(body.name,120);
        if(hrBodyHas(body,['dept']))fields.dept=hrCleanText(body.dept,60);
        if(hrBodyHas(body,['role']))fields.role=hrCleanText(body.role,80);
        for(const k of ['days','hours','ot','leave','missing','lunchH',
            'kpi','mgr','allow','advance','bhxh','fine'])
          if(hrBodyHas(body,[k]))fields[k]=hrCleanNum(body[k],k);
        if(hrBodyHas(body,['base','baseSalary'])){
          fields.base=hrCleanNum(hrBodyPick(body,['base','baseSalary']),'Lương cơ bản');
          fields.baseSalary=fields.base;
        }
        if(fields.kpi!=null)fields.bonus=fields.kpi;
        else if(hrBodyHas(body,['bonus']))fields.bonus=hrCleanNum(body.bonus,'Thưởng');
        /* total không gửi thì để null (chưa tính), không tự bịa công thức. */
        fields.total=hrBodyHas(body,['total'])?hrCleanNum(body.total,'Tổng lương'):null;
        if(hrBodyHas(body,['status']))fields.status=hrCleanText(body.status,60);
        if(created){
          rec={id:hrCleanText(body.id,80)
              ||'BL-'+String(++w.seq.payroll).padStart(4,'0'),
            period,source:'workflow',createdBy:user.name,createdAt:now,history:[]};
          w.payroll.unshift(rec);
        }
        Object.assign(rec,fields,{deleted:false,locked:false,
          status:fields.status||rec.status||'Chưa chi',
          editedBy:user.name,editedAt:now});
        rec.state=rec.status;
        touch(rec,act,Object.keys(fields).join(', '));
        wfLog(w,user,act,(created?'Thêm dòng lương ':'Sửa dòng lương ')
          +(rec.name||rec.id)+' kỳ '+period,
          rec.total==null?'Chưa tính tổng':'Tổng '+rec.total);
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được dòng lương vào Neon: '+e.message);}
        return sendJson(req,res,created&&!body.id?201:200,{ok:true,record:rec,...wfPublic(w,user,data)});
      }
      if(act==='default-mode-set'){
        needWrite();
        const modes=hrDefaultModes(data);
        const staffId=hrCleanText(body.staffId||body.id,80);
        const name=hrCleanText(body.name,120), dept=hrCleanText(body.dept,60);
        if(!staffId&&!name)bad(400,'Thiếu nhân sự (staffId hoặc name).');
        const key=staffId?'id:'+staffId:hrNormKey(dept)+'|'+hrNormKey(name);
        if(body.delete===true){
          needConfirm('Xóa hình thức mặc định');
          const old=modes[key]||null; delete modes[key];
          wfLog(w,user,act,'Xóa hình thức mặc định '+(name||staffId),'');
          try{await connSaveAndWait();}
          catch(e){return fail(503,'Chưa ghi bền được hình thức mặc định vào Neon: '+e.message);}
          return sendJson(req,res,200,{ok:true,record:old,...wfPublic(w,user,data)});
        }
        const mode=hrModeNorm(hrBodyPick(body,['mode','form','workForm','defaultMode']));
        const rec={key,staffId,name,dept,mode,form:mode,
          workTime:hrCleanText(body.workTime,60),
          updatedBy:user.name,updatedAt:now};
        modes[key]=rec;
        wfLog(w,user,act,'Đặt hình thức mặc định '+(name||staffId),
          mode+(rec.workTime?' · '+rec.workTime:''));
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được hình thức mặc định vào Neon: '+e.message);}
        return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
      }
      if(act==='leave-create'){
        const name=hrCleanText(body.name,120)||user.name;
        if(name!==user.name&&!hrWrite)
          bad(403,'Chỉ HCNS/Admin gửi đơn nghỉ hộ người khác.');
        const from=hrCleanDate(hrBodyPick(body,['from','fromDate','startDate']),'Ngày bắt đầu nghỉ');
        const to=hrCleanDate(hrBodyPick(body,['to','toDate','endDate']),'Ngày kết thúc nghỉ')||from;
        if(!from)bad(400,'Thiếu ngày bắt đầu nghỉ (from).');
        if(to<from)bad(400,'Ngày kết thúc nghỉ trước ngày bắt đầu.');
        const reason=hrCleanText(hrBodyPick(body,['reason','detail','title']),500);
        if(!reason)bad(400,'Thiếu lý do nghỉ.');
        const days=hrDaysInclusive(from,to);
        if(!(days>0)||days>366)bad(400,'Số ngày nghỉ chưa hợp lệ.');
        const suppliedId=hrCleanText(body.id,80);
        const existing=w.leaves.find(x=>!x.deleted
          &&((suppliedId&&String(x.id)===suppliedId)
            ||(x.name===name&&x.from===from&&x.to===to
              &&['CHỜ DUYỆT','ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(x.state))));
        if(existing){
          if(existing.name!==user.name&&existing.createdBy!==user.name&&!hrWrite)
            bad(409,'Đơn nghỉ này đã thuộc người khác.');
          try{await connSaveAndWait();}
          catch(e){return fail(503,'Chưa ghi bền được đơn nghỉ vào Neon: '+e.message);}
          return sendJson(req,res,200,{ok:true,idempotent:true,
            autoRecorded:existing.state==='ĐÃ GHI NHẬN',
            record:hrLeavePublic(existing),...wfPublic(w,user,data)});
        }
        const id=suppliedId&&!/[^\w.-]/.test(suppliedId)
          ?suppliedId:'DT-'+String(++w.seq.leave).padStart(4,'0');
        const type=body.type==='dotxuat'?'dotxuat':'phep';
        const rec={id,staffId:hrCleanText(body.staffId,80),name,
          dept:hrCleanText(body.dept,60)||user.dept,from,to,days,reason,type,
          donTuId:hrCleanText(body.donTuId,80),
          title:hrCleanText(body.title,200)||((type==='dotxuat'?'Nghỉ đột xuất ':'Nghỉ phép ')+from+(to!==from?' – '+to:'')),
          detail:reason,state:'CHỜ DUYỆT',createdBy:user.name,
          createdAt:now,decidedBy:'',decidedAt:'',decisionReason:'',
          applied:[],source:'workflow',deleted:false,
          history:[{at:now,actor:user.name,action:act,detail:reason}]};
        const earlierPending=(w.leaves||[]).filter(x=>x.state==='CHỜ DUYỆT');
        w.leaves.unshift(rec);
        /* Ngày nghỉ đầu tiên trong tuần tự ghi nhận ngay, không
           tạo hàng chờ duyệt. Ngày thứ hai/từ 2 ngày giữ CHỜ DUYỆT
           để xin phép đúng luật. */
        const autoRecorded=leaveAutoEligible(w,rec,earlierPending);
        if(autoRecorded)autoRecordLeave(w,rec,now);
        else wfLog(w,user,act,'Gửi đơn nghỉ '+id,name+' · '+from+' – '+to+' · '+days+' ngày');
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được đơn nghỉ vào Neon: '+e.message);}
        return sendJson(req,res,201,{ok:true,autoRecorded,
          message:autoRecorded?'Nghỉ 1 ngày/tuần đã tự ghi nhận, không cần duyệt.'
            :'Đơn nghỉ ngày thứ hai/từ 2 ngày đang chờ xin phép.',
          record:hrLeavePublic(rec),...wfPublic(w,user,data)});
      }
      if(act==='leave-decide'){
        /* v2.201226.30: đơn gốc có thể nằm ở bảng Neon hr.leave,
           chưa từng vào workflow (client cũ không gọi API này).
           Nhận đủ thông tin đơn từ màn duyệt và upsert bản ghi
           workflow thắng dòng Neon cùng id/người/ngày khi đọc lại.
           Quyết định + lịch + lương ghi cùng một lượt bền. */
        let rec=w.leaves.find(x=>String(x.id)===String(body.id||'')&&!x.deleted)
          ||w.leaves.find(x=>!x.deleted&&body.name&&x.name===hrCleanText(body.name,120)
            &&x.from===hrCleanDate(body.from,'Ngày bắt đầu nghỉ')
            &&x.to===(hrCleanDate(body.to,'Ngày kết thúc nghỉ')
              ||hrCleanDate(body.from,'Ngày bắt đầu nghỉ')));
        const approve=body.approve===true
          ||/^(approve|approved|duyet|đã duyệt)$/i.test(hrCleanText(body.decision,40));
        if(!rec){
          const name=hrCleanText(body.name,120);
          const from=hrCleanDate(body.from,'Ngày bắt đầu nghỉ');
          const to=hrCleanDate(body.to,'Ngày kết thúc nghỉ')||from;
          if(!name||!from)bad(404,'Không thấy đơn nghỉ này.');
          if(to<from)bad(400,'Ngày kết thúc nghỉ trước ngày bắt đầu.');
          const suppliedId=hrCleanText(body.id,80);
          rec={id:suppliedId&&!/[^\w.-]/.test(suppliedId)
              ?suppliedId:'DT-'+String(++w.seq.leave).padStart(4,'0'),
            staffId:hrCleanText(body.staffId,80),name,
            dept:hrCleanText(body.dept,60),
            from,to,days:hrDaysInclusive(from,to),
            reason:hrCleanText(body.leaveReason||body.detail,500),
            type:body.type==='dotxuat'?'dotxuat':'phep',
            donTuId:hrCleanText(body.donTuId,80),
            title:'',detail:hrCleanText(body.leaveReason||body.detail,500),
            state:'CHỜ DUYỆT',createdBy:name,createdAt:now,
            decidedBy:'',decidedAt:'',decisionReason:'',applied:[],
            source:'workflow-decide',deleted:false,
            history:[{at:now,actor:name,action:'leave-create',
              detail:hrCleanText(body.leaveReason||body.detail,500)}]};
          /* v35: chưa unshift — validate quyền/lý do xong mới ghi,
             lỗi không để lại đơn ma trong workflow. */
          rec.__candidate=true;
        }
        const permLevels=(systemSettings(data).permissions||{}).levels||{};
        const deptManager=permLevels[user.name]==='Quản lí bộ phận'
          &&canonicalDeptKey(rec.dept)===canonicalDeptKey(user.dept);
        const canDecideLeave=hrWrite||isDirectorUser(user)||deptManager;
        if(rec.state==='ĐÃ GHI NHẬN'){
          if(approve){
            if(rec.name!==user.name&&!canDecideLeave)
              bad(403,'Không có quyền xem quyết định đơn nghỉ này.');
            try{await connSaveAndWait();}
            catch(e){return fail(503,'Chưa ghi bền được quyết định nghỉ vào Neon: '+e.message);}
            return sendJson(req,res,200,{ok:true,idempotent:true,
              autoRecorded:true,record:hrLeavePublic(rec),...wfPublic(w,user,data)});
          }
          bad(409,'Nghỉ 1 ngày/tuần đã tự ghi nhận, không cần duyệt/từ chối.');
        }
        if(rec.state!=='CHỜ DUYỆT'){
          const want=approve?'ĐÃ DUYỆT':'TỪ CHỐI';
          if(rec.state===want){
            if(rec.name!==user.name&&!canDecideLeave)
              bad(403,'Không có quyền xem quyết định đơn nghỉ này.');
            try{await connSaveAndWait();}
            catch(e){return fail(503,'Chưa ghi bền được quyết định nghỉ vào Neon: '+e.message);}
            return sendJson(req,res,200,{ok:true,idempotent:true,
              record:hrLeavePublic(rec),...wfPublic(w,user,data)});
          }
          bad(409,'Đơn đã ở trạng thái '+rec.state+'.');
        }
        if(rec.name===user.name)
          bad(403,'Không tự duyệt đơn nghỉ của mình.');
        const days=hrDaysInclusive(rec.from,rec.to||rec.from)
          ||Number(rec.days)||0;
        if(!(days>0)||days>366)bad(400,'Số ngày nghỉ chưa hợp lệ.');
        if(days>=3&&!(isDirectorUser(user)||user.dept==='hcns'||isTrueAdmin(user)))
          bad(403,'Nghỉ từ 3 ngày: Giám đốc/HCNS/Admin duyệt.');
        if(days<3&&!hrWrite&&!deptManager)
          bad(403,'Chỉ HCNS/Admin hoặc Quản lí bộ phận duyệt đơn nghỉ dưới 3 ngày.');
        if(!approve&&!hrCleanText(body.reason,300))
          bad(400,'Từ chối bắt buộc ghi lý do.');
        /* Validate xong mới mutate. */
        if(rec.__candidate){delete rec.__candidate;w.leaves.unshift(rec);}
        rec.days=days;
        if(body.type==='dotxuat'||body.type==='phep')rec.type=body.type;
        if(!rec.type)rec.type='phep';
        if(body.leaveReason&&!rec.reason)
          rec.reason=hrCleanText(body.leaveReason,500);
        rec.state=approve?'ĐÃ DUYỆT':'TỪ CHỐI';
        rec.decidedBy=user.name; rec.decidedAt=now;
        rec.decisionReason=hrCleanText(body.reason,300);
        rec.reason=rec.reason||rec.detail||'';
        const code=rec.type==='dotxuat'?'Đ':'P';
        const shift=rec.type==='dotxuat'?'Nghỉ đột xuất':'Nghỉ phép';
        const dates=[];
        for(let i=0;i<days;i++)
          dates.push(new Date(Date.parse(rec.from+'T00:00:00Z')
            +i*86400000).toISOString().slice(0,10));
        if(approve){
          applyLeaveRecord(w,rec,user.name,now,'Đã duyệt');
        }else{
          /* Từ chối: gỡ lịch nghỉ tạm do chính đơn này tạo/giữ,
             trả ô lịch cũ nếu đã chụp; không đụng lịch nghỉ của
             đơn khác còn chờ/đã duyệt cùng ngày. */
          for(const date of dates){
            const covered=w.leaves.some(x=>x!==rec&&!x.deleted
              &&x.name===rec.name
              &&['CHỜ DUYỆT','ĐÃ DUYỆT','ĐÃ GHI NHẬN'].includes(x.state)
              &&String(x.from||'')<=date
              &&date<=String(x.to||x.from||''));
            if(covered)continue;
            const tagged=w.schedule.find(x=>x.leaveId===rec.id
              &&x.date===date);
            const tentative=w.schedule.find(x=>x.name===rec.name
              &&x.date===date&&(x.modeKey==='off'
                ||['P','Đ','NGHI'].includes(String(x.code||'').toUpperCase())));
            const prior=(rec.appliedSchedule||[])
              .find(x=>x.date===date);
            if(tagged||tentative){
              w.schedule=w.schedule.filter(x=>x!==tagged&&x!==tentative);
              if(prior&&prior.prior)w.schedule.unshift({...prior.prior});
            }
          }
          rec.applied=['Lịch nghỉ không áp dụng vì đơn bị từ chối'];
        }
        touch(rec,act,rec.decisionReason);
        wfLog(w,user,act,(approve?'Duyệt đơn nghỉ ':'Từ chối đơn nghỉ ')+rec.id,
          (rec.name||'')+' · '+days+' ngày · lịch/chấm công/lương đã cập nhật');
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được quyết định nghỉ vào Neon: '+e.message);}
        return sendJson(req,res,200,{ok:true,record:hrLeavePublic(rec),...wfPublic(w,user,data)});
      }
      if(act==='leave-delete'){
        const rec=w.leaves.find(x=>String(x.id)===String(body.id||''));
        if(rec&&!hrWrite&&rec.createdBy!==user.name)
          bad(403,'Chỉ HCNS/Admin hoặc người gửi xóa đơn nghỉ.');
        if(!rec&&!hrWrite)bad(404,'Không thấy đơn nghỉ này.');
        return deleteRecord(w.leaves,'đơn nghỉ',x=>String(x.id)===String(body.id||''));
      }
    }catch(e){
      return fail(e.status||(/ghi bền|Neon|kho file/i.test(String(e.message||''))?503:400),
        e.message||'Chưa thực hiện được.');
    }
  }
  if(act==='record-upsert'||act==='record-delete'){
    const collection=String(body.collection||'state').slice(0,80);
    const screen=String(body.screen||'').slice(0,80);
    const key=collection==='shared-state'?'shared:state'
      :String(body.key||(user.dept+':'+screen+':'+collection)).slice(0,160);
    let rec=w.records.find(x=>x.key===key&&!x.deleted);
    /* v2.201226.35: làm sạch KHÔNG cắt im lặng — vượt trần (mảng
       >500, object >300 khóa, chuỗi >4000, sâu >8; map lịch
       >3000 ô) thì báo lỗi rõ 413, không lưu bản đã cắt rồi OK. */
    const SCHED_MAP_KEYS=['calModes','wsCalModes','calRegistered',
      'wsCalRegistered','shiftTimes','saleShiftCodes','workForms',
      'scheduleWeek','codPaid'];
    const clean=(v,depth,keyName,flag)=>{
      if(depth>8){flag.truncated=true;return null;}
      if(Array.isArray(v)){
        if(v.length>500)flag.truncated=true;
        return v.slice(0,500).map(x=>clean(x,depth+1,'',flag));
      }
      if(v&&typeof v==='object'){
        const out={};
        const entries=Object.entries(v);
        const cap=SCHED_MAP_KEYS.includes(keyName)?3000:300;
        if(entries.length>cap)flag.truncated=true;
        for(const [k,val] of entries.slice(0,cap)){
          if(/pin|password|passwd|secret|token|hash|credential|api[_-]?key|pos[_-]?key|keylast/i.test(k)
             &&!/status/i.test(k))continue;
          out[String(k).slice(0,80)]=clean(val,depth+1,k,flag);
        }
        return out;
      }
      if(typeof v==='string'){
        if(v.startsWith('data:image/'))return '';
        if(v.length>4000)flag.truncated=true;
        return v.slice(0,4000);
      }
      if(typeof v==='number')return Number.isFinite(v)?v:0;
      if(typeof v==='boolean'||v==null)return v;
      return String(v).slice(0,1000);
    };
    const sameJson=(a,b)=>JSON.stringify(a===undefined?null:a)
      ===JSON.stringify(b===undefined?null:b);
    if(act==='record-delete'){
      if(body.confirm!==true)return fail(400,'Xóa bản ghi cần xác nhận trước.');
      if(collection==='shared-state'&&!isTrueAdmin(user))
        return fail(403,'Chỉ Admin xóa dữ liệu dùng chung hệ thống.');
      if(rec&&collection!=='shared-state'
          &&!(isTrueAdmin(user)||rec.dept===user.dept
            ||(user.dept==='hcns'&&/hr|nhan|luong|nghi|hop-dong/.test(collection))))
        return fail(403,'Không có quyền xóa bản ghi của bộ phận khác.');
      if(rec){
        rec.deleted=true;rec.deletedBy=user.name;rec.deletedAt=now;
        wfLog(w,user,act,'Xóa bản ghi '+collection,screen);
        req.__rt={kind:'workflow',action:act,dept:user.dept,collection,
          sharedKeys:collection==='shared-state'
            ?Object.keys((rec.payload&&rec.payload.state)||{}):[]};
        try{await connSaveAndWait();}
        catch(e){return fail(503,'Chưa ghi bền được xóa bản ghi vào Neon: '+e.message);}
      }
      return sendJson(req,res,200,{ok:true,record:rec||null,...wfPublic(w,user,data)});
    }
    /* ----- Bản ghi thường (không shared): đúng bộ phận, version
       chống ghi đè cũ, chờ bền. Giám đốc không ghi bộ phận khác. */
    if(collection!=='shared-state'){
      if(rec&&!(isTrueAdmin(user)||rec.dept===user.dept
          ||(user.dept==='hcns'&&/hr|nhan|luong|nghi|hop-dong/.test(collection))))
        return fail(403,'Không có quyền sửa bản ghi của bộ phận khác.');
      const flag={truncated:false};
      const payload=clean(body.payload||{},0,'',flag);
      if(flag.truncated||JSON.stringify(payload).length>180000)
        return fail(413,'Dữ liệu quá lớn hoặc quá sâu, chưa lưu được — không cắt bớt im lặng.');
      if(rec&&body.baseVersion!=null
          &&Number(body.baseVersion)<Number(rec.version||0)
          &&!sameJson(payload,rec.payload))
        return sendJson(req,res,409,{ok:false,code:'STALE_VERSION',
          error:'Bản ghi đã có người sửa mới hơn, tải lại rồi sửa tiếp.',
          record:rec,version:rec.version||0});
      if(!rec){
        rec={id:'BG-'+String(++w.seq.record).padStart(4,'0'),key,
          dept:user.dept,screen,collection,createdBy:user.name,
          createdAt:now,history:[],version:0};
        w.records.unshift(rec);
      }
      rec.payload=payload;rec.kind=String(body.kind||'').slice(0,80);
      rec.fields=clean(body.fields||{},0,'',{truncated:false});
      rec.updatedBy=user.name;rec.updatedAt=now;rec.deleted=false;
      rec.version=Number(rec.version||0)+1;
      rec.history=Array.isArray(rec.history)?rec.history:[];
      rec.history.push({at:now,actor:user.name,dept:user.dept,
        action:rec.kind||act,detail:String(body.label||collection).slice(0,200)});
      rec.history=rec.history.slice(-50);
      w.records=w.records.slice(0,1000);
      wfLog(w,user,act,String(body.label||'Lưu '+collection).slice(0,200),
        [user.dept,screen,collection].filter(Boolean).join(' · '));
      try{await connSaveAndWait();}
      catch(e){return fail(503,'Chưa ghi bền được bản ghi vào Neon: '+e.message);}
      if(body.slim)return sendJson(req,res,200,{ok:true,
        record:{id:rec.id,key:rec.key,updatedAt:rec.updatedAt},
        version:rec.version,summary:wfSummary(w)});
      return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
    }
    /* ----- shared-state v35: PATCH theo khóa đã đổi -----
       Client cũ gửi toàn snapshot bị từ chối 409 (tải lại app):
       snapshot toàn cục last-writer-wins là gốc ghi đè tài chính/
       MKT/Shopee của bộ phận khác. Mỗi khóa: chủ sở hữu + version
       chống bản cũ; map lịch/COD patch từng ô + chủ ô; xóa rỗng
       là giá trị thật thắng bản cũ; khóa bị từ chối trả giá trị
       máy chủ để client hoàn đúng khóa đó, khóa khác vẫn lưu. */
    if(body.patchVersion!==2||!body.patch||typeof body.patch!=='object')
      return sendJson(req,res,409,{ok:false,code:'PATCH_REQUIRED',
        error:'App đang chạy bản cũ lưu toàn snapshot. Tải lại app rồi thao tác lại để không ghi đè dữ liệu bộ phận khác.'});
    const patchShared=(body.patch.shared&&typeof body.patch.shared==='object')
      ?body.patch.shared:{};
    const patchCells=(body.patch.sharedCells&&typeof body.patch.sharedCells==='object')
      ?body.patch.sharedCells:{};
    const patchPrivate=(body.patch.private&&typeof body.patch.private==='object')
      ?body.patch.private:{};
    const baseShared=(body.baseVersions&&body.baseVersions.shared)||{};
    const basePrivate=(body.baseVersions&&body.baseVersions.private)||{};
    if(JSON.stringify(body.patch).length>180000)
      return fail(413,'Phần dữ liệu thay đổi quá lớn, chưa lưu được — không cắt bớt im lặng.');
    /* Làm sạch + kiểm trần TOÀN BỘ patch trước khi mutate bất kỳ
       khóa nào: một khóa quá lớn không để lại nửa lượt patch. */
    const cleanedShared={},cleanedCells={},cleanedPrivate={};
    for(const [k,v] of Object.entries(patchShared)){
      const flag={truncated:false};
      cleanedShared[k]=clean(v,0,k,flag);
      if(flag.truncated)
        return fail(413,'Khóa '+k+' quá lớn/quá sâu, chưa lưu được — không cắt bớt im lặng.');
    }
    for(const [k,rawCell] of Object.entries(patchCells)){
      const set0=(rawCell&&rawCell.set&&typeof rawCell.set==='object')
        ?rawCell.set:{};
      const set={};
      for(const [cell,v] of Object.entries(set0)){
        const flag={truncated:false};
        set[cell]=clean(v,0,'',flag);
        if(flag.truncated)
          return fail(413,'Ô '+cell+' của '+k+' quá lớn, chưa lưu được.');
      }
      cleanedCells[k]={set,del:Array.isArray(rawCell&&rawCell.del)
        ?rawCell.del:[]};
    }
    for(const [k,v] of Object.entries(patchPrivate)){
      const flag={truncated:false};
      cleanedPrivate[k]=clean(v,0,k,flag);
      if(flag.truncated)
        return fail(413,'Khóa riêng '+k+' quá lớn/quá sâu, chưa lưu được — không cắt bớt im lặng.');
    }
    const recWasNew=!rec;
    if(!rec){
      rec={id:'BG-'+String(++w.seq.record).padStart(4,'0'),key,
        dept:'admin',screen:'',collection,createdBy:user.name,
        createdAt:now,history:[],payload:{state:{}},
        keyVersions:{},keyMeta:{},cellMeta:{}};
      w.records.unshift(rec);
    }
    if(!rec.payload||typeof rec.payload!=='object')rec.payload={state:{}};
    if(!rec.payload.state||typeof rec.payload.state!=='object')
      rec.payload.state={};
    if(!rec.keyVersions||typeof rec.keyVersions!=='object'){
      rec.keyVersions={};
      for(const k of Object.keys(rec.payload.state))rec.keyVersions[k]=1;
    }
    if(!rec.keyMeta||typeof rec.keyMeta!=='object')rec.keyMeta={};
    if(!rec.cellMeta||typeof rec.cellMeta!=='object')rec.cellMeta={};
    const state0=rec.payload.state;
    const acceptedKeys=[],rejectedKeys=[];
    const permLevels=(systemSettings(data).permissions||{}).levels||{};
    const isDeptMgr=permLevels[user.name]==='Quản lí bộ phận';
    const scheduleLocked=!isAdminLike(user)&&user.dept!=='hcns'&&!schedulePolicy(data).open;
    const SCHED_KEYS=['calModes','wsCalModes','calRegistered',
      'scheduleWeek','workForms','shiftTimes','saleShiftCodes',
      'otList','schedPending'];
    let scheduleBlocked=false;
    const rejectKey=(scope,k,reason,current,version,extra)=>{
      rejectedKeys.push({scope,key:k,reason,
        current:current===undefined?null:structuredClone(current),
        version:Number(version||0),...(extra||{})});
    };
    const cellOwnerName=(k,cell)=>{
      const parts=String(cell).split('|');
      if(['wsCalModes','wsCalRegistered'].includes(k))return parts[1]||'';
      return parts[0]||'';
    };
    const cellCanWrite=(k,cell)=>{
      if(isTrueAdmin(user)||user.dept==='hcns'||user.dept==='quantri'
          ||isDeptMgr)return true;
      if(k==='codPaid'&&['thungan','ketoan','ketoan-th','vandon']
          .includes(user.dept))return true;
      return cellOwnerName(k,cell)===user.name;
    };
    const itemOwnerOk=(k,incoming,current)=>{
      if(!['donTu','proposals','reminders','qtImprovements'].includes(k))
        return true;
      if(isTrueAdmin(user)||['hcns','giamdoc','quantri'].includes(user.dept))
        return true;
      if(!Array.isArray(incoming))return false;
      const idOf=x=>String((x&&(x.id||x.title))||'');
      const curMap=new Map((Array.isArray(current)?current:[])
        .map(x=>[idOf(x),x]));
      const seen=new Set();
      for(const item of incoming){
        const id=idOf(item);seen.add(id);
        const old=curMap.get(id);
        if(old&&sameJson(old,item))continue;
        const owner=item&&(item.who||item.by||item.createdBy||item.name);
        if(owner!==user.name)return false;
      }
      for(const [id,old] of curMap){
        if(seen.has(id))continue;
        const owner=old&&(old.who||old.by||old.createdBy||old.name);
        if(owner!==user.name)return false;
      }
      return true;
    };
    /* Khóa thường: patch nguyên khóa đã đổi. */
    for(const [k,rawVal] of Object.entries(patchShared)){
      const curVer=Number(rec.keyVersions[k]||0);
      if(!(k in SHARED_KEY_WRITE)){
        rejectKey('shared',k,'Khóa dùng chung chưa hỗ trợ hoặc chỉ Admin sửa cài đặt/menu/bộ phận.',
          state0[k],curVer);continue;
      }
      if(SCHED_KEYS.includes(k)&&scheduleLocked){
        scheduleBlocked=true;
        rejectKey('shared',k,'Đăng kí lịch đang khóa, liên hệ quản lí.',
          state0[k],curVer);continue;
      }
      if(!sharedKeyCanWrite(user,k)){
        rejectKey('shared',k,'Khóa '+k+' thuộc bộ phận khác, không ghi được.',
          state0[k],curVer);continue;
      }
      const val=cleanedShared[k];
      if(!itemOwnerOk(k,val,state0[k])){
        rejectKey('shared',k,'Chỉ sửa mục của chính mình trong '+k+'.',
          state0[k],curVer);continue;
      }
      const base=baseShared[k]==null?null:Number(baseShared[k]);
      if(sameJson(val,state0[k])){acceptedKeys.push(k);continue;}
      if(base==null||base<curVer){
        rejectKey('shared',k,'Dữ liệu '+k+' đã có bản mới hơn trên máy chủ.',
          state0[k],curVer);continue;
      }
      state0[k]=val; /* kể cả rỗng []/{}: xóa rỗng thắng */
      rec.keyVersions[k]=curVer+1;
      rec.keyMeta[k]={by:user.name,dept:user.dept,at:now};
      acceptedKeys.push(k);
    }
    /* Map lịch/COD: patch từng ô. */
    for(const [k,rawCell] of Object.entries(patchCells)){
      const curVer=Number(rec.keyVersions[k]||0);
      if(!SCHED_MAP_KEYS.includes(k)||!(k in SHARED_KEY_WRITE)){
        rejectKey('shared',k,'Khóa map chưa hỗ trợ.',state0[k],curVer);
        continue;
      }
      if(SCHED_KEYS.includes(k)&&scheduleLocked){
        scheduleBlocked=true;
        rejectKey('shared',k,'Đăng kí lịch đang khóa, liên hệ quản lí.',
          state0[k],curVer);continue;
      }
      if(!sharedKeyCanWrite(user,k)){
        rejectKey('shared',k,'Khóa '+k+' thuộc bộ phận khác, không ghi được.',
          state0[k],curVer);continue;
      }
      const set=cleanedCells[k].set;
      const del=cleanedCells[k].del;
      if(!state0[k]||typeof state0[k]!=='object'||Array.isArray(state0[k]))
        state0[k]={};
      if(!rec.cellMeta[k]||typeof rec.cellMeta[k]!=='object')
        rec.cellMeta[k]={};
      const base=baseShared[k]==null?null:Number(baseShared[k]);
      const badCells={},okCells=[];
      const tryCell=(cell,val,isDel)=>{
        if(!cellCanWrite(k,cell)){
          badCells[cell]={reason:'Chỉ sửa ô của chính mình.',
            current:state0[k][cell]===undefined?null:structuredClone(state0[k][cell])};
          return;
        }
        const meta=rec.cellMeta[k][cell];
        const cellVer=meta?Number(meta.v||0):0;
        const cur=state0[k][cell];
        if(isDel?cur===undefined:sameJson(val,cur)){okCells.push(cell);return;}
        if(base==null||base<cellVer){
          badCells[cell]={reason:'Ô này đã có bản mới hơn trên máy chủ.',
            current:cur===undefined?null:structuredClone(cur)};
          return;
        }
        if(isDel)delete state0[k][cell];else state0[k][cell]=val;
        rec.cellMeta[k][cell]={v:curVer+1,by:user.name,dept:user.dept,at:now};
        okCells.push(cell);
      };
      for(const [cell,val] of Object.entries(set).slice(0,3000))
        tryCell(String(cell).slice(0,160),val,false);
      for(const cell of del.slice(0,3000))
        tryCell(String(cell).slice(0,160),null,true);
      if(okCells.length){
        rec.keyVersions[k]=curVer+1;
        rec.keyMeta[k]={by:user.name,dept:user.dept,at:now};
        acceptedKeys.push(k);
      }
      if(Object.keys(badCells).length)
        rejectKey('shared',k,'Một số ô của '+k+' không ghi được.',
          state0[k],rec.keyVersions[k],{cells:badCells});
    }
    /* Phần riêng bộ phận: patch từng khóa, version riêng. */
    const privKey=user.dept+':'+screen+':state';
    let priv=w.records.find(x=>x.key===privKey&&!x.deleted);
    const privWasNew=!priv;
    const acceptedPrivate=[];
    if(Object.keys(patchPrivate).length){
      if(!priv){
        priv={id:'BG-'+String(++w.seq.record).padStart(4,'0'),key:privKey,
          dept:user.dept,screen,collection:'state',createdBy:user.name,
          createdAt:now,history:[],payload:{state:{}},keyVersions:{}};
        w.records.unshift(priv);
      }
      if(!priv.payload||typeof priv.payload!=='object')priv.payload={state:{}};
      if(!priv.payload.state||typeof priv.payload.state!=='object')
        priv.payload.state={};
      if(!priv.keyVersions||typeof priv.keyVersions!=='object'){
        priv.keyVersions={};
        for(const k of Object.keys(priv.payload.state))priv.keyVersions[k]=1;
      }
      for(const [k,rawVal] of Object.entries(patchPrivate)){
        const curVer=Number(priv.keyVersions[k]||0);
        if(['settings','departments','navLabels'].includes(k)
            &&!isTrueAdmin(user)){
          rejectKey('private',k,'Chỉ Admin sửa cài đặt/nhãn menu/bộ phận.',
            priv.payload.state[k],curVer);continue;
        }
        const val=cleanedPrivate[k];
        if(sameJson(val,priv.payload.state[k])){
          acceptedPrivate.push(k);continue;
        }
        const base=basePrivate[k]==null?null:Number(basePrivate[k]);
        if(base==null||base<curVer){
          rejectKey('private',k,'Dữ liệu '+k+' đã có bản mới hơn trên máy chủ.',
            priv.payload.state[k],curVer);continue;
        }
        priv.payload.state[k]=val;
        priv.keyVersions[k]=curVer+1;
        acceptedPrivate.push(k);
      }
      if(acceptedPrivate.length){
        priv.kind=String(body.kind||'').slice(0,80);
        priv.updatedBy=user.name;priv.updatedAt=now;priv.deleted=false;
      }
    }
    const changed=acceptedKeys.length||acceptedPrivate.length;
    if(!changed){
      if(recWasNew)w.records=w.records.filter(x=>x!==rec);
      if(privWasNew&&priv)w.records=w.records.filter(x=>x!==priv);
    }
    if(changed){
      rec.kind=String(body.kind||'').slice(0,80);
      rec.fields=clean(body.fields||{},0,'',{truncated:false});
      rec.updatedBy=user.name;rec.updatedAt=now;rec.deleted=false;
      rec.history=Array.isArray(rec.history)?rec.history:[];
      rec.history.push({at:now,actor:user.name,dept:user.dept,
        action:rec.kind||act,
        detail:(String(body.label||collection).slice(0,160)
          +' · khóa: '+[...acceptedKeys,...acceptedPrivate].join(','))
          .slice(0,300)});
      rec.history=rec.history.slice(-50);
      w.records=w.records.slice(0,1000);
      wfLog(w,user,act,String(body.label||'Lưu '+collection).slice(0,200),
        [user.dept,screen,'khóa '+[...acceptedKeys,...acceptedPrivate].join(',')]
          .filter(Boolean).join(' · '));
      req.__rt={kind:'workflow',action:act,dept:user.dept,collection,
        sharedKeys:acceptedKeys.slice()};
    }
    const sharedVersions={};
    for(const k of [...acceptedKeys,
        ...rejectedKeys.filter(x=>x.scope==='shared').map(x=>x.key)])
      sharedVersions[k]=Number(rec.keyVersions[k]||0);
    const privateVersions={};
    if(priv)for(const k of [...acceptedPrivate,
        ...rejectedKeys.filter(x=>x.scope==='private').map(x=>x.key)])
      privateVersions[k]=Number(priv.keyVersions[k]||0);
    const outBody={ok:true,
      record:{id:rec.id,key:rec.key,updatedAt:rec.updatedAt},
      acceptedKeys,acceptedPrivate,rejectedKeys,
      sharedVersions,privateVersions,
      scheduleBlocked,schedulePolicy:schedulePolicy(data),
      summary:wfSummary(w)};
    if(changed){
      try{await connSaveAndWait();}
      catch(e){
        return sendJson(req,res,503,{...outBody,ok:false,
          code:'DURABLE_PENDING',
          error:'Chưa ghi bền được vào Neon: '+e.message});
      }
    }
    /* Công tắc thiết bị explicit: chỉ lượt settings-save thật của
       Admin thật (giữ nguyên chốt v50), đọc từ patch private. */
    const snapSettings=patchPrivate.settings;
    if(snapSettings&&typeof snapSettings.deviceRegister==='boolean'
       &&isTrueAdmin(user)&&acceptedPrivate.includes('settings')){
      const sys=systemSettings(data);
      const explicit=Number(sys.security.devicePolicyUpdatedAt||0)>0;
      const explicitSave=String(body.kind||'')==='settings-save';
      if(explicitSave||(!explicit&&snapSettings.deviceRegister===false)){
        sys.security.deviceRegister=!!snapSettings.deviceRegister;
        sys.security.shipDeviceExempt=snapSettings.shipDeviceExempt!==false;
        sys.security.devicePolicyUpdatedAt=Date.now();
        try{await connSaveAndWait();}catch(e){
          return sendJson(req,res,503,{...outBody,ok:false,
            error:'Chưa ghi bền được công tắc thiết bị vào Neon: '+e.message});
        }
        await syncDevicePolicy(req,true,sys.security).catch(()=>null);
      }
    }
    if(!changed&&rejectedKeys.length)
      return sendJson(req,res,409,{...outBody,ok:false,
        code:'PATCH_REJECTED',
        error:rejectedKeys[0].reason});
    if(body.slim)return sendJson(req,res,200,outBody);
    return sendJson(req,res,200,{...outBody,...wfPublic(w,user,data)});
  }
  if(act==='improvement-create'||act==='improvement-decide'
     ||act==='improvement-delete'){
    const canDecide=isAdminLike(user)||['admin','giamdoc','quantri','hcns'].includes(user.dept)
      ||!!user.admin||!!user.director;
    const persistImprovement=async(rec)=>{
      let storage={durable:false,mode:'file-tam'};
      try{storage=await connSaveAndWait();}catch(e){return fail(503,e.message);}
      if(CONN_DURABLE&&connDurableReady){
        try{
          await durableQuery('CREATE TABLE IF NOT EXISTS vitot_improvements '
            +'(id text PRIMARY KEY, payload jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
          await durableQuery('INSERT INTO vitot_improvements (id,payload,updated_at) '
            +'VALUES ($1,$2::jsonb,now()) ON CONFLICT (id) DO UPDATE '
            +'SET payload=EXCLUDED.payload, updated_at=now()',
            [rec.id,JSON.stringify(rec)]);
        }catch(e){return fail(503,'Chưa ghi bền được đóng góp vào Neon: '+e.message);}
        storage={durable:true,mode:'neon',table:'vitot_improvements'};
      }
      return storage;
    };
    if(act==='improvement-create'){
      const title=String(body.title||'').trim();
      const detail=String(body.detail||'').trim();
      if(!title||!detail)return fail(400,'Điền tiêu đề và bất cập đang gặp.');
      const clientImpId=String(body.id||'').slice(0,40);
      if(clientImpId){
        const exist=w.improvements.find(x=>x.id===clientImpId&&!x.deleted);
        if(exist){
          if(exist.createdBy!==user.name&&!canDecide)
            return fail(409,'Mã đóng góp này đã thuộc người gửi khác.');
          const st0=await persistImprovement(exist);
          if(st0&&st0.error)return st0;
          return sendJson(req,res,200,{ok:true,idempotent:true,record:exist,...wfPublic(w,user,data),storage:st0});
        }
      }
      const rec={id:clientImpId||('DG-'+String(++w.seq.improvement).padStart(4,'0')),
        title:title.slice(0,200),
        category:String(body.category||'Khác').slice(0,60),
        detail:detail.slice(0,1000),
        impact:String(body.impact||'').slice(0,500),
        suggestion:String(body.suggestion||'').slice(0,1000),
        photoFileId:/^[\w-]{4,200}$/.test(String(body.photoFileId||'').trim())?String(body.photoFileId).trim():'',
        photoUrl:/^https:\/\/(drive|docs)\.google\.com\//.test(String(body.photoUrl||'').trim())?String(body.photoUrl).trim().slice(0,500):'',
        state:'CHỜ DUYỆT',createdBy:user.name,dept:user.dept,
        createdAt:now,decidedBy:'',reason:'',deleted:false,
        history:[{at:now,actor:user.name,action:'Gửi đóng góp'}]};
      w.improvements.unshift(rec); w.improvements=w.improvements.slice(0,1000);
      wfLog(w,user,act,'Gửi đóng góp cải tiến '+rec.id,rec.title);
      const storage=await persistImprovement(rec);
      if(storage&&storage.error)return storage;
      return sendJson(req,res,201,{ok:true,record:rec,...wfPublic(w,user,data),storage});
    }
    const rec=w.improvements.find(x=>x.id===String(body.id||'')&&!x.deleted);
    if(!rec)return fail(404,'Không thấy đóng góp này.');
    if(act==='improvement-delete'){
      if(body.confirm!==true)return fail(400,'Xóa đóng góp cần xác nhận trước.');
      if(!canDecide&&rec.createdBy!==user.name)
        return fail(403,'Chỉ người gửi hoặc Admin/HCNS/Quản trị xóa đóng góp.');
      rec.deleted=true;rec.deletedBy=user.name;rec.deletedAt=now;
      wfLog(w,user,act,'Xóa đóng góp '+rec.id,rec.title);
      const storage=await persistImprovement(rec);
      if(storage&&storage.error)return storage;
      return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data),storage});
    }
    if(!canDecide)return fail(403,'Chỉ Admin/Giám đốc/HCNS/Quản trị duyệt đóng góp.');
    const next=String(body.state||'');
    if(!['ĐANG XEM XÉT','ĐÃ DUYỆT','TỪ CHỐI','ĐÃ LÀM'].includes(next))
      return fail(400,'Trạng thái duyệt không hợp lệ.');
    if(next==='TỪ CHỐI'&&!String(body.reason||'').trim())
      return fail(400,'Từ chối bắt buộc ghi lý do.');
    rec.state=next;rec.decidedBy=user.name;rec.decidedAt=now;
    rec.reason=String(body.reason||'').slice(0,300);
    rec.history=Array.isArray(rec.history)?rec.history:[];
    rec.history.push({at:now,actor:user.name,action:next,detail:rec.reason});
    wfLog(w,user,act,'Đóng góp '+rec.id+' → '+next,rec.title);
    const storage=await persistImprovement(rec);
    if(storage&&storage.error)return storage;
    return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data),storage});
  }
  if(act==='proposal-create'){
    const title=String(body.title||'').trim();
    if(!title)return fail(400,'Thiếu nội dung đề xuất.');
    const money=Math.max(0,Number(body.money||0)||0);
    const clientId=String(body.id||'').slice(0,40);
    if(clientId){
      const exist=w.proposals.find(x=>x.id===clientId);
      if(exist){
        if(exist.createdBy!==user.name&&!isAdminLike(user))
          return fail(409,'Mã đề xuất này đã thuộc người gửi khác.');
        try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được đề xuất vào Neon: '+e.message);}
        return sendJson(req,res,200,{ok:true,idempotent:true,record:exist,...wfPublic(w,user,data)});
      }
    }
    const id=clientId||('DX-'+String(++w.seq.proposal).padStart(4,'0'));
    const rec={id,title:title.slice(0,200),detail:String(body.detail||'').slice(0,500),
      money,state:'CHỜ DUYỆT',createdBy:user.name,dept:user.dept,createdAt:now,
      preparedBy:'',decidedBy:'',reason:''};
    w.proposals.unshift(rec);
    wfLog(w,user,act,'Gửi đề xuất '+id,title);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,201,{ok:true,record:rec,...wfPublic(w,user,data)});
  }
  if(act==='proposal-prepare'){
    if(!isTrueAdmin(user)&&user.dept!=='hcns'&&user.dept!=='quantri')
      return fail(403,'Chỉ Admin/HCNS/Quản trị trình đề xuất.');
    const rec=w.proposals.find(x=>x.id===String(body.id||''));
    if(!rec)return fail(404,'Không thấy đề xuất này.');
    if(rec.state==='CHỜ GIÁM ĐỐC CHỐT'){
      try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được đề xuất vào Neon: '+e.message);}
      return sendJson(req,res,200,{ok:true,idempotent:true,record:rec,...wfPublic(w,user,data)});
    }
    if(rec.state!=='CHỜ DUYỆT')return fail(409,'Đề xuất đã ở trạng thái '+rec.state+'.');
    rec.state='CHỜ GIÁM ĐỐC CHỐT'; rec.preparedBy=user.name;
    rec.preparedAt=now;
    wfLog(w,user,act,'Trình Giám đốc chốt đề xuất '+rec.id,rec.title);
    try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được đề xuất vào Neon: '+e.message);}
    return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
  }
  if(act==='proposal-decide'){
    if(!wfCan(user,['hcns']))return fail(403,'Chỉ Admin/Giám đốc/HCNS phê duyệt.');
    const rec=w.proposals.find(x=>x.id===String(body.id||''));
    if(!rec)return fail(404,'Không thấy hồ sơ này.');
    const approve=body.approve===true;
    if(!['CHỜ DUYỆT','CHỜ GIÁM ĐỐC CHỐT'].includes(rec.state)){
      const want=approve?'ĐÃ DUYỆT':'TỪ CHỐI';
      if(rec.state===want){
        try{await connSaveAndWait();}catch(e){return fail(503,'Chưa ghi bền được quyết định đề xuất vào Neon: '+e.message);}
        return sendJson(req,res,200,{ok:true,idempotent:true,record:rec,...wfPublic(w,user,data)});
      }
      return fail(409,'Hồ sơ đã ở trạng thái '+rec.state+'.');
    }
    if(!approve&&!String(body.reason||'').trim())return fail(400,'Từ chối bắt buộc ghi lý do.');
    rec.state=approve?'ĐÃ DUYỆT':'TỪ CHỐI'; rec.decidedBy=user.name;
    rec.reason=String(body.reason||'').slice(0,200); rec.decidedAt=now;
    wfLog(w,user,act,(approve?'Duyệt ':'Từ chối ')+rec.id,rec.title);
    try{await connSaveAndWait();}catch(e){return sendJson(req,res,503,{ok:false,code:'DURABLE_PENDING',error:'Đã ghi nhận, đang chờ ghi bền vào Neon — không bấm lại, tải lại kiểm tra.'});} return sendJson(req,res,200,{ok:true,record:rec,...wfPublic(w,user,data)});
  }
  return fail(400,'Hành động workflow chưa hỗ trợ: '+act);
  } finally { if (deps.__set_legacyStaffCache) deps.__set_legacyStaffCache(legacyStaffCache); }
}
/* Handler root handleActions chuyển vào module quantri 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleActions(deps, req,res,url) {
  const { connLoad, connSaveAndWait, readBody, sendJson, wfAuth, wfLog, wfState, wfSummary } = deps;

  const user=await wfAuth(req,res); if(!user)return;
  let data; try{data=connLoad();}catch{return sendJson(req,res,500,{error:'Kho dữ liệu chưa mở được.'});}
  const w=wfState(data);
  if(req.method==='GET')return sendJson(req,res,200,{ok:true,actions:w.actions.slice(0,200),summary:wfSummary(w)});
  if(req.method!=='POST')return sendJson(req,res,405,{error:'Method not allowed'});
  let body; try{body=await readBody(req);}catch(e){return sendJson(req,res,400,{error:e.message});}
  const kind=String(body.kind||'').slice(0,80), label=String(body.label||kind).slice(0,200);
  req.__rt={kind:'actions',action:kind,dept:user.dept};
  if(!kind)return sendJson(req,res,400,{ok:false,error:'Thiếu loại hành động.'});
  if(body.confirm!==true&&/del|xoa|huy|reject/i.test(kind))
    return sendJson(req,res,400,{ok:false,error:'Hành động xóa/hủy cần xác nhận trước.'});
  wfLog(w,user,kind,label,
    [body.dept,body.screen,body.arg,body.detail].filter(Boolean).join(' · ').slice(0,300));
  try{await connSaveAndWait();}
  catch(e){return sendJson(req,res,503,{ok:false,error:'Chưa ghi bền được hành động vào Neon: '+e.message});}
  return sendJson(req,res,201,{ok:true,record:w.actions[0],summary:wfSummary(w)});
}
/* Handler root handleRuntimePolicy chuyển vào module quantri 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleRuntimePolicy(deps, req,res) {
  const { connLoad, sendJson, systemSettings, wfAuth } = deps;

  const user=await wfAuth(req,res); if(!user)return;
  if(req.method!=="GET")
    return sendJson(req,res,405,{error:"Method not allowed"});
  let data; try{data=connLoad();}
  catch{return sendJson(req,res,500,{error:"Kho cấu hình chưa mở được."});}
  const settings=systemSettings(data);
  const sec=settings.security,biz=settings.business;
  return sendJson(req,res,200,{ok:true,
    autoLogout:sec.autoLogout!==false,
    autoLogoutMins:Number(sec.autoLogoutMins)||30,
    instantUpdate:biz.instantUpdate!==false,
    weighSpeaker:biz.weighSpeaker!==false,
    geminiKg:biz.geminiKg!==false,
    locGate:biz.locGate===true,
    onlineCheckin:biz.onlineCheckin!==false,
    locPingMins:Number(biz.locPingMins)||5,
    randomCheck:Number(biz.randomCheck)||0,
    randomTimeoutMins:Number(biz.randomTimeoutMins)||10});
}
/* Handler root handleAdminActivity chuyển vào module quantri 24/12/2026, giữ nguyên
   nghiệp vụ/API/quyền, dependency tiêm từ root server. */
async function handleAdminActivity(deps, req, res, url) {
  const { ACTIVITY_DUR_EDGES, ACTIVITY_START_DAY, activityBuckets, activityParts, activityPercentile, envNeonConn, getSession, isTrueAdmin, neonFeatureCtx, neonQuery, resolveSessionUser, sendJson } = deps;

  const sess = getSession(req);
  if (!sess) return sendJson(req, res, 401,
    { error:'Chưa đăng nhập.', code:'NO_SESSION' });
  const user = await resolveSessionUser(req, sess).catch(() => null);
  if (!user) return sendJson(req, res, 401,
    { error:'Phiên đã hết hạn, nhập PIN để đăng nhập lại.', code:'SESSION_EXPIRED' });
  if (!isTrueAdmin(user)) return sendJson(req, res, 403,
    { error:'Chỉ Admin xem đo hoạt động.', code:'ADMIN_ONLY' });
  const dayParam = String(url.searchParams.get('day') || '').trim();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(dayParam)
    ? dayParam : activityParts().day;
  const merged = new Map();
  const addRow = r => {
    const key = [r.day, r.hour, r.dept, r.staff, r.screen, r.action,
      r.device, r.version].join('|');
    let cur = merged.get(key);
    if (!cur) {
      cur = { day:r.day, hour:Number(r.hour), dept:r.dept, staff:r.staff,
        screen:r.screen, action:r.action, device:r.device,
        version:r.version, ok:0, fail:0,
        dur:new Array(ACTIVITY_DUR_EDGES.length + 1).fill(0), errors:{} };
      merged.set(key, cur);
    }
    cur.ok += Number(r.ok) || 0;
    cur.fail += Number(r.fail) || 0;
    (Array.isArray(r.dur) ? r.dur : []).forEach((n, i) => {
      if (i < cur.dur.length) cur.dur[i] += Number(n) || 0;
    });
    const errs = (r.errors && typeof r.errors === 'object') ? r.errors : {};
    for (const [code, n] of Object.entries(errs))
      cur.errors[code] = (cur.errors[code] || 0) + (Number(n) || 0);
  };
  let source = 'ram';
  const conn = envNeonConn('nhanvien');
  if (conn) {
    try {
      const rows = await neonFeatureCtx.run('Đo hoạt động', () => neonQuery(conn,
        `SELECT day, hour, dept, staff, screen, action, device, version,
           ok_count, fail_count, dur_buckets, error_codes
         FROM activity_hourly WHERE day = $1
         ORDER BY hour, dept, staff, screen, action`, [day]));
      for (const r of rows) addRow({ ...r, ok:r.ok_count, fail:r.fail_count,
        dur:typeof r.dur_buckets === 'string'
          ? JSON.parse(r.dur_buckets || '[]') : r.dur_buckets,
        errors:typeof r.error_codes === 'string'
          ? JSON.parse(r.error_codes || '{}') : r.error_codes });
      source = 'neon+ram';
    } catch { source = 'ram'; /* bảng chưa tạo/lỗi đọc: hiện phần RAM */ }
  }
  let pending = 0;
  for (const r of activityBuckets.values())
    if (r.day === day) { addRow(r); pending++; }
  const rows = [...merged.values()].map(r => ({ ...r,
    total:r.ok + r.fail,
    p50Ms:activityPercentile(r.dur, 50),
    p95Ms:activityPercentile(r.dur, 95) }))
    .sort((a, b) => a.hour - b.hour || b.total - a.total);
  if (url.pathname.endsWith('/export.csv')) {
    const esc = v => '"' + String(v == null ? '' : v)
      .replace(/"/g, '""') + '"';
    const lines = [['day','hour','dept','staff','screen','action','device',
      'version','ok','fail','total','p50_ms','p95_ms','error_codes']
      .join(',')];
    for (const r of rows) lines.push([r.day, r.hour, r.dept, r.staff,
      r.screen, r.action, r.device, r.version, r.ok, r.fail, r.total,
      r.p50Ms, r.p95Ms,
      Object.entries(r.errors).map(([c, n]) => c + ':' + n).join(' ')]
      .map(esc).join(','));
    const payload = Buffer.from('\uFEFF' + lines.join('\r\n') + '\r\n');
    res.writeHead(200, { 'Content-Type':'text/csv; charset=utf-8',
      'Content-Length':payload.length, 'Cache-Control':'no-store',
      'Content-Disposition':`attachment; filename="activity-${day}.csv"`,
      'X-Content-Type-Options':'nosniff' });
    return res.end(req.method === 'HEAD' ? undefined : payload);
  }
  const groupBy = field => {
    const m = new Map();
    for (const r of rows) {
      const k = String(r[field]);
      let g = m.get(k);
      if (!g) { g = { key:k, ok:0, fail:0, total:0,
        dur:new Array(ACTIVITY_DUR_EDGES.length + 1).fill(0) }; m.set(k, g); }
      g.ok += r.ok; g.fail += r.fail; g.total += r.total;
      r.dur.forEach((n, i) => { g.dur[i] += n; });
    }
    return [...m.values()].map(g => ({ key:g.key, ok:g.ok, fail:g.fail,
      total:g.total, p50Ms:activityPercentile(g.dur, 50),
      p95Ms:activityPercentile(g.dur, 95) }))
      .sort((a, b) => b.total - a.total);
  };
  const errMap = new Map();
  for (const r of rows)
    for (const [code, n] of Object.entries(r.errors))
      errMap.set(code, (errMap.get(code) || 0) + n);
  const allDur = new Array(ACTIVITY_DUR_EDGES.length + 1).fill(0);
  rows.forEach(r => r.dur.forEach((n, i) => { allDur[i] += n; }));
  return sendJson(req, res, 200, {
    ok:true, day, timezone:'Asia/Bangkok', window:{ from:'06:00', to:'22:00' },
    startDay:ACTIVITY_START_DAY, source, pendingRows:pending,
    totals:{ ok:rows.reduce((a, r) => a + r.ok, 0),
      fail:rows.reduce((a, r) => a + r.fail, 0),
      total:rows.reduce((a, r) => a + r.total, 0),
      p50Ms:activityPercentile(allDur, 50),
      p95Ms:activityPercentile(allDur, 95) },
    byHour:groupBy('hour').sort((a, b) => Number(a.key) - Number(b.key)),
    byDept:groupBy('dept'), byStaff:groupBy('staff'),
    byScreen:groupBy('screen'), byAction:groupBy('action'),
    byDevice:groupBy('device'), byVersion:groupBy('version'),
    topErrors:[...errMap.entries()].map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count).slice(0, 20),
    rows
  });
}
module.exports = { LEGACY_ENDPOINTS, clientErrorHandler, quantriApiRemindersGetHandler, quantriApiRemindersPostHandler, quantriApiRemindersIdActionPostHandler, quantriApiPushConfigGetHandler, quantriApiPushSubscribePostHandler, quantriApiPushUnsubscribePostHandler, quantriApiPushTestPostHandler, quantriApiMessagesGetHandler, quantriApiMessagesPostHandler, quantriApiMessagesReadAllPostHandler, quantriApiMessagesReadPostHandler, quantriApiProceduresGetHandler, quantriApiProceduresPostHandler, quantriApiProceduresDeletePostHandler, quantriApiProceduresErrorCodePostHandler, quantriApiProceduresErrorCodeDeletePostHandler, quantriApiAuditGetHandler , handleWorkflow , handleActions , handleRuntimePolicy , handleAdminActivity };

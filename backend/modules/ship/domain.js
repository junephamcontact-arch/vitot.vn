'use strict';
const { addDaysKey } = require('../../shared/time');
const { POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED, shipPosCanceledDeleted, shipPosStatusMessage } = require('../../integrations/pos/contract');
/* Ship domain thuần: cửa sổ COD Hôm nay/Hôm qua (v101), trích nguyên văn v120.
   todayKey/TZ tiêm từ bootstrap legacy để không đổi hành vi. */
function createShipDomain({ todayKey, timezone }) {
  const SHIP_COD_KEEP_DAYS = 2;
  function shipCodWindow(today) {
    const to = /^\d{4}-\d{2}-\d{2}$/.test(String(today || '')) ? String(today) : todayKey();
    return { from: addDaysKey(to, -(SHIP_COD_KEEP_DAYS - 1)), to, days: SHIP_COD_KEEP_DAYS, timezone };
  }
  function shipCodDateInWindow(date, win) {
    const d = String(date || '').slice(0, 10), w = win || shipCodWindow();
    return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= w.from && d <= w.to;
  }
  function shipCodClampRange(from, to) {
    const win = shipCodWindow();
    let f = String(from || win.from), t = String(to || win.to);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || !/^\d{4}-\d{2}-\d{2}$/.test(t) || f > t) return null;
    const requestedFrom = f, requestedTo = t;
    f = f < win.from ? win.from : (f > win.to ? win.to : f);
    t = t > win.to ? win.to : (t < win.from ? win.from : t);
    if (f > t) f = t;
    return { from: f, to: t, requestedFrom, requestedTo, window: win,
      clamped: f !== requestedFrom || t !== requestedTo };
  }
  return { SHIP_COD_KEEP_DAYS, shipCodWindow, shipCodDateInWindow, shipCodClampRange };
}

/* Đợt 10 Ship: claim/gate/ghi chú POS thuần trích nguyên văn legacy. */
const SHIPNOTE_UNCLAIMED_LINE = 'Hủy giữ lúc';
function shipPosClaimKey(shopId, orderId) { return `${Number(shopId)}:${Number(orderId)}`; }
function shipClaimPicked(c) {
  if (!c) return false;
  if (String(c.pickedAt || '')) return true;
  return c.holdFromStatus === null || c.holdFromStatus === undefined;
}
function shipClaimStage(c) { return shipClaimPicked(c) ? 'picked' : 'reserved'; }
function shipClaimMethod(c) {
  if (!c) return '';
  const m = String(c.claimMethod || c.claim_method || '');
  if (m === 'scan' || m === 'reserve' || m === 'vandon-wait') return m;
  return shipClaimPicked(c) ? 'scan' : 'reserve';
}
function shipClaimHasProof(c) {
  return !!c && (c.proofPhotoId != null || !!String(c.proofFileId || '') || !!String(c.proofAt || ''));
}
function shipClaimProofRequired(c, posStatus) {
  /* v91 June: bỏ nút/cổng Chụp ảnh ở Đơn của tôi. Xác nhận chỉ
     theo trạng thái POS: Đã gửi hàng là ấn được. */
  return false;
}
function shipClaimProofPending(c) {
  /* v63: ảnh chỉ lưu máy Ship, proofAt (giờ chụp, tín hiệu nhẹ
     ghi) là mốc đã chụp xong — không còn chờ gắn file Drive. */
  return !!c && (shipClaimMethod(c) === 'reserve' || shipClaimMethod(c) === 'vandon-wait') && !!String(c.pickedAt || '')
    && !String(c.proofAt || '') && c.proofPhotoId == null && !String(c.proofFileId || '');
}
function shipClaimResultReady(c, posStatus) {
  /* v2.201226.48 June chốt đảo luật cũ: POS 8/9 chỉ giữ/quét/chụp,
     tuyệt đối chưa hiện/ghi kết quả. Chỉ POS 2 (Kho đã chuyển
     Đã gửi hàng) mới mở 4 nút và ghi ví/đối soát. */
  return !!c && Number(posStatus) === POS_ST_SHIPPED;
}
function shipClaimResultGate(c, posStatus) {
  if (!c) return { status: 409, error: 'Đơn chưa được bạn nhận — quét trực tiếp ở Chờ chuyển hàng hoặc bấm Giữ đơn trước.', code: 'CLAIM_REQUIRED' };
  if (Number(posStatus) === POS_ST_SHIPPED) return null;
  if ([POS_ST_PACKING, POS_ST_WAITING].includes(Number(posStatus)))
    return { status: 409, error: shipPosStatusMessage(posStatus), code: 'POS_NOT_SHIPPED', posStatus: Number(posStatus) };
  if (shipPosCanceledDeleted(posStatus))
    return { status: 409, error: shipPosStatusMessage(posStatus), code: 'POS_CANCELED_DELETED', posStatus: Number(posStatus) };
  return { status: 409, error: shipPosStatusMessage(posStatus), code: 'POS_WRONG_STATUS', posStatus: Number(posStatus) || null };
}
/* June chốt 22:03 24/12/2026: ghi chú POS Ship/Vận đơn có ngày giờ VN.
   Giữ:          Ship: Tên - SĐT - đã giữ dd/mm/yyyy HH:mm
   Quét:         Ship: Tên - SĐT - đã quét dd/mm/yyyy HH:mm
   Hủy giữ:      Ship: Tên - hủy giữ dd/mm/yyyy HH:mm
   Đã nhận:      Ship: Tên - xác nhận đã nhận dd/mm/yyyy HH:mm
   Vận đơn gán:  Tên - SĐT - vận đơn gán dd/mm/yyyy HH:mm
   Vận đơn hủy:  Tên - SĐT - vận đơn hủy dd/mm/yyyy HH:mm
   Dòng hủy/xác nhận vẫn là dòng trạng thái (thay tại chỗ)
   nhưng không phải chủ đang giữ, không ẩn hồ chung sau hủy. */
function shipNoteDateTime(at) {
  const base = at ? new Date(at) : new Date();
  const d = new Date((Number.isFinite(base.getTime()) ? base.getTime() : Date.now()) + 7 * 60 * 60 * 1000);
  const p2 = n => String(n).padStart(2, '0');
  return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}
function shipNoteHoldLine({ name, phone, method, at } = {}) {
  const n = String(name || '').trim(); if (!n) return '';
  const m = String(method || 'GIỮ').trim().toUpperCase() || 'GIỮ';
  const action = m === 'QUÉT' || m === 'SCAN' ? 'đã quét' : 'đã giữ';
  return 'Ship: ' + n + (String(phone || '').trim() ? ' - ' + String(phone).trim() : '')
    + ' - ' + action + ' ' + shipNoteDateTime(at);
}
function shipNoteVandonAssignedLine({ name, phone, at } = {}) {
  const n = String(name || '').trim(); if (!n) return '';
  return n + (String(phone || '').trim() ? ' - ' + String(phone).trim() : '')
    + ' - vận đơn gán ' + shipNoteDateTime(at);
}
function shipNoteVandonCanceledLine({ name, phone, at } = {}) {
  const n = String(name || '').trim(); if (!n) return '';
  return n + (String(phone || '').trim() ? ' - ' + String(phone).trim() : '')
    + ' - vận đơn hủy ' + shipNoteDateTime(at);
}
function shipNoteUnclaimedLine(name, at) {
  const n = String(name || '').trim();
  return n ? `Ship: ${n} - hủy giữ ${shipNoteDateTime(at)}` : SHIPNOTE_UNCLAIMED_LINE + ' ' + shipNoteDateTime(at);
}
function shipNoteConfirmedLine(name, at) {
  const n = String(name || '').trim(); if (!n) return '';
  return `Ship: ${n} - xác nhận đã nhận ${shipNoteDateTime(at)}`;
}
function shipNoteIsVandonAssignedLine(l) { return /^.+?(?:\s+-\s+[0-9+().\s]{8,})?\s+-\s+vận đơn gán\s+\d{2}\/\d{2}\/\d{4}\s+\d{1,2}:\d{2}$/i.test(String(l || '').replace(/\r$/, '').trim()); }
function shipNoteIsVandonCanceledLine(l) { return /^.+?(?:\s+-\s+[0-9+().\s]{8,})?\s+-\s+vận đơn hủy\s+\d{2}\/\d{2}\/\d{4}\s+\d{1,2}:\d{2}$/i.test(String(l || '').replace(/\r$/, '').trim()); }
function shipNoteIsUnclaimedLine(l) { return /^(Đã hủy giữ(\s+(\d{2}\/\d{2}\/\d{4}\s+)?\d{1,2}:\d{2})?|Hủy giữ lúc\s+(\d{2}\/\d{2}\/\d{4}\s+)?\d{1,2}:\d{2}|Ship:\s+.+?\s+-\s+hủy giữ\s+\d{2}\/\d{2}\/\d{4}\s+\d{1,2}:\d{2})$/i.test(String(l || '').replace(/\r$/, '').trim()) || shipNoteIsVandonCanceledLine(l); }
function shipNoteIsStateLine(l) { const t = String(l || '').replace(/\r$/, '').trim(); return /^Ship:\s+.+/i.test(t) || shipNoteIsUnclaimedLine(t) || shipNoteIsVandonAssignedLine(t); }
function shipNoteIsConfirmedLine(l) { return /^Ship:\s+.+?\s+-\s+xác nhận đã nhận\s+\d{2}\/\d{2}\/\d{4}\s+\d{1,2}:\d{2}$/i.test(String(l || '').replace(/\r$/, '').trim()); }
function shipNoteHasHoldLine(note, baseLine) {
  const base = String(baseLine || '').trim(); if (!base) return false;
  const assignedBase = base.replace(/^Ship:\s*/i, '');
  return String(note || '').split('\n').some(l => {
    const t = l.replace(/\r$/, '').trim();
    return (t.startsWith(base + ' - ') && /-\s+đã\s+(giữ|quét)\s+\d{2}\/\d{2}\/\d{4}\s+\d{1,2}:\d{2}$/i.test(t))
      || (t.startsWith(base + ' · ') && /·\s+(GIỮ|QUÉT)\s+\d{2}\/\d{2}\/\d{4}\s+\d{1,2}:\d{2}$/i.test(t))
      || (t.startsWith(assignedBase + ' - ') && /-\s+vận đơn gán\s+\d{2}\/\d{2}\/\d{4}\s+\d{1,2}:\d{2}$/i.test(t));
  });
}
function shipNoteHasVandonAssignedLine(note, baseLine) {
  const base = String(baseLine || '').trim().replace(/^Ship:\s*/i, ''); if (!base) return false;
  return String(note || '').split('\n').some(l => {
    const t = l.replace(/\r$/, '').trim();
    return t.startsWith(base + ' - ') && /-\s+vận đơn gán\s+\d{2}\/\d{2}\/\d{4}\s+\d{1,2}:\d{2}$/i.test(t);
  });
}
function shipInternalNoteHidesCommon(card) {
  if (!card || card.internalNoteKnown === false || typeof card.internalNote !== 'string') return false;
  const lines = String(card.internalNote || '').split('\n').map(x => x.replace(/\r$/, '').trim()).filter(Boolean);
  if (!lines.length) return false;
  const hasShipLine = lines.some(line => (/^Ship\s*:?\s+.+/i.test(line) || shipNoteIsVandonAssignedLine(line)) && !shipNoteIsUnclaimedLine(line));
  if (!hasShipLine && lines.some(shipNoteIsUnclaimedLine)) return false;
  return true;
}
function shipNoteUnclaimedLineNow(at, name) { return shipNoteUnclaimedLine(name, at); }
function shipNoteHasLine(note, line) {
  if (!line) return false;
  return String(note || '').split('\n').some(l => l.replace(/\r$/, '').trim() === line);
}
function shipNoteNormalize(note) {
  const lines = String(note || '').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines.join('\n');
}
function shipNoteHasBlankEdge(note) {
  const lines = String(note || '').split('\n');
  return !!lines.length && (!lines[0].trim() || !lines[lines.length - 1].trim());
}
function shipNoteAppend(note, line) {
  const cur = shipNoteNormalize(note);
  if (shipNoteHasLine(cur, line)) return cur;
  if (!cur) return line;
  return cur + '\n' + line;
}
function shipNoteRemove(note, line) {
  const cur = shipNoteNormalize(note);
  if (!shipNoteHasLine(cur, line)) return cur;
  return shipNoteNormalize(cur.split('\n').filter(l => l.replace(/\r$/, '').trim() !== line).join('\n'));
}
function shipNoteReplaceLines(note, olds, line) {
  const cur = shipNoteNormalize(note);
  const oldSet = new Set((olds || []).filter(Boolean));
  if (!oldSet.size) return shipNoteAppend(cur, line);
  let replaced = false;
  const out = [];
  for (const l of cur.split('\n')) {
    const t = l.replace(/\r$/, '').trim();
    if (oldSet.has(t)) { if (!replaced) { out.push(line); replaced = true; } continue; }
    if (t === line) continue;
    out.push(l);
  }
  if (!replaced) out.push(line);
  return shipNoteNormalize(out.join('\n'));
}
module.exports = { createShipDomain , SHIPNOTE_UNCLAIMED_LINE, shipPosClaimKey, shipClaimPicked, shipClaimStage, shipClaimMethod, shipClaimHasProof, shipClaimProofRequired, shipClaimProofPending, shipClaimResultReady, shipClaimResultGate, shipNoteDateTime, shipNoteHoldLine, shipNoteVandonAssignedLine, shipNoteVandonCanceledLine, shipNoteUnclaimedLine, shipNoteConfirmedLine, shipNoteIsVandonAssignedLine, shipNoteIsVandonCanceledLine, shipNoteIsUnclaimedLine, shipNoteIsConfirmedLine, shipNoteIsStateLine, shipNoteHasHoldLine, shipNoteHasVandonAssignedLine, shipInternalNoteHidesCommon, shipNoteUnclaimedLineNow, shipNoteHasLine, shipNoteNormalize, shipNoteHasBlankEdge, shipNoteAppend, shipNoteRemove, shipNoteReplaceLines };

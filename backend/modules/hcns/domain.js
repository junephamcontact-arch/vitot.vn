'use strict';
/* HCNS domain thuần: chuẩn hóa nội dung thông báo, trích nguyên văn v120. */
function cleanNotificationContent(content) {
  let t = String(content || '');
  t = t.replace(/\s*Ảnh:\s*https?:\/\/\S+/gi, '');
  t = t.replace(/\s*https?:\/\/\S+/gi, '');
  t = t.replace(/,?\s*mở app xem ảnh nhé/gi, '');
  t = t.replace(/\s*—\s*mở app xem số kg, ảnh đang lưu nền và xác nhận lấy nhé/gi, ' — ảnh đang lưu');
  t = t.replace(/\s*—\s*mở app xem ảnh và xác nhận lấy nhé/gi, ' — ảnh đã lưu');
  t = t.replace(/đã lưu xong/gi, 'đã lưu');
  t = t.replace(/\s+([.,;:])/g, '$1').replace(/[ \t]{2,}/g, ' ').trim();
  if (t && !/[.!?…]$/.test(t)) t += '.';
  return t;
}
module.exports = { cleanNotificationContent };

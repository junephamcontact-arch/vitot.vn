'use strict';
/* Integrations/POS contract — đóng băng trước Vận đơn/Ship (Backend Roadmap).
   POS là Source of Truth đơn/sản phẩm/trạng thái/partner_fee.
   Hồ Ship/Vận đơn đọc 8 Đang đóng + 9 Chờ chuyển (+2 Đã gửi, 6/7 loại đơn).
   Ship chỉ ấn Đã nhận khi POS Đã gửi hàng (2) → POS Đã nhận (3).
   Chỉ Đã nhận mới ghi trường partner_fee lượt riêng, không tạo khối ĐVVC,
   lỗi phí không chặn; Hủy/Hoàn không ghi phí. Hồ chung chỉ đơn không
   ghi chú nội bộ (luật lọc ở module Ship). Key chung ghi trước, key riêng
   Ship dự phòng; webhook tắt, hub poll 5 giây khi màn mở + SSE delta. */
const POS_ST_WAITING = 9;
const POS_ST_PACKING = 8;
const POS_ST_RECEIVED = 3;
const POS_ST_SHIPPED = 2;
const POS_ST_CANCELED = 6;
const POS_ST_DELETED = 7;
const POS_ST_PAID = 16;
const POS_TERMINAL_STATES = [POS_ST_RECEIVED, POS_ST_CANCELED, POS_ST_DELETED];
const POS_POOL_STATUSES = Object.freeze([POS_ST_PACKING, POS_ST_WAITING]);
const POS_READ_STATUSES = Object.freeze([POS_ST_PACKING, POS_ST_WAITING, POS_ST_SHIPPED, POS_ST_CANCELED, POS_ST_DELETED]);
function posCanConfirmReceived(status) { return Number(status) === POS_ST_SHIPPED; }
function posPartnerFeeWritable(outcome) { return outcome === 'received'; }
function shipPosCanceledDeleted(status) {
  return [POS_ST_CANCELED, POS_ST_DELETED].includes(Number(status));
}
function shipPosStatusMessage(posStatus) {
  /* v88 June: Đã gửi hàng là đúng, không hiện thông báo trạng
     thái. Đang đóng hàng báo chờ đóng; Chờ chuyển hàng báo liên
     hệ Kho chuyển Đã gửi hàng. Hủy/xóa báo đúng việc; trạng thái
     chưa rõ/khác vẫn cần Kho kiểm tra/chuyển để xác nhận. */
  if (Number(posStatus) === POS_ST_SHIPPED) return '';
  if (Number(posStatus) === POS_ST_PACKING) return 'Chờ đóng hàng.';
  if (Number(posStatus) === POS_ST_WAITING) return 'Liên hệ Kho chuyển trạng thái Đã gửi hàng.';
  if (Number(posStatus) === POS_ST_CANCELED) return 'Đơn đã hủy trên POS.';
  if (Number(posStatus) === POS_ST_DELETED) return 'Đơn đã xóa trên POS.';
  return 'Liên hệ Kho chuyển trạng thái Đã gửi hàng.';
}
function posMoneyOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
module.exports = { POS_ST_WAITING, POS_ST_PACKING, POS_ST_RECEIVED, POS_ST_SHIPPED, POS_ST_CANCELED, POS_ST_DELETED, POS_ST_PAID, POS_TERMINAL_STATES, POS_POOL_STATUSES, POS_READ_STATUSES, posCanConfirmReceived, posPartnerFeeWritable, shipPosCanceledDeleted, shipPosStatusMessage, posMoneyOrNull };

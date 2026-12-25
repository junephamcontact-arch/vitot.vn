'use strict';
/* Module Vận đơn — domain thuần đợt 09 (Backend Roadmap).
   POS contract đóng băng trước đợt này; gán/gỡ/claim handler còn legacy,
   không đổi luồng gán thẳng hố Ship + ghi tên Ship POS + kiểm chứng. */
const { POS_ST_RECEIVED, POS_ST_SHIPPED, POS_ST_CANCELED, POS_ST_DELETED, posMoneyOrNull } = require('../../integrations/pos/contract');
const { stripAcc } = require('../../shared/text');
const shipHistNum = v => posMoneyOrNull(v);
function vandonOutcomeOf(r) {
  /* .57 (June chốt 20:36 08/12/2026 — đặc tả
     dac-ta-v57-cot-huy-giu-va-chup-trang-thai-cuoi-2026-12-08.md):
     lượt HỦY GIỮ (Admin/Vận đơn gỡ nhận) có nhóm kết quả riêng
     'unclaimed', đếm + mở chi tiết theo NGÀY HỦY GIỮ — trước đây
     trả null nên các lượt này vô hình trong bảng Theo từng ship:
     Tổng đơn vốn đếm cả lượt sau đó bị hủy giữ (luật .33) mà
     không cột nào chứa chúng → tổng không bao giờ khớp khi có
     hủy giữ (ca thật 08/12: 46 tổng = 44 đã nhận + 2 hủy giữ).
     Các nhóm cũ giữ nguyên thứ tự phân loại + cơ sở ngày. */
  if (r.unclaimed_at) return { key: 'unclaimed', label: 'HỦY GIỮ', at: String(r.unclaimed_at || ''), date: String(r.unclaimed_date || '') };
  const ps = (r.pos_status === null || r.pos_status === undefined || r.pos_status === '') ? null : Number(r.pos_status);
  if (ps === 5) return { key: 'returned', label: 'HOÀN', at: String(r.ended_at || ''), date: String(r.ended_date || '') };
  if (ps === POS_ST_CANCELED || ps === POS_ST_DELETED) return { key: 'cancelled', label: ps === POS_ST_DELETED ? 'ĐÃ XÓA' : 'HỦY', at: String(r.ended_at || ''), date: String(r.ended_date || '') };
  if (ps === 15) return { key: 'partial', label: 'HOÀN 1 PHẦN', at: String(r.ended_at || ''), date: String(r.ended_date || '') };
  /* .75 B8 (June duyệt): đơn xác nhận thẳng trên POS (pos 3/16,
     không có ship_confirmed_date) đếm vào ĐÃ NHẬN theo ended_date
     — trước đây date rỗng nên vào Tổng đơn mà không vào cột nào,
     tổng lệch cộng các cột. COD/phí đi cùng nhánh success trong
     aggregate nên nhất quán. */
  if (r.ship_confirmed_at || ps === POS_ST_RECEIVED || ps === 16) return { key: 'success', label: 'ĐÃ NHẬN', at: String(r.ship_confirmed_at || r.ended_at || ''), date: String(r.ship_confirmed_date || r.ended_date || '') };
  /* .68 (June duyệt 16:18 + mở rộng 16:19 09/12/2026 — đặc tả
     dac-ta-v68-nhan-da-gui-hang-tren-pos-2026-12-09.md): nhóm
     'pos-shipped' ĐÃ GỬI HÀNG cho lượt ĐÃ KẾT THÚC (ended_at) mà
     trạng thái POS cuối là 2 — ĐÃ GỬI HÀNG và không thuộc nhóm
     nào khác (không xác nhận ship/Vận đơn, không hủy giữ, không
     thất bại): đơn đã rời kho trên POS nhưng ship chưa xác nhận
     trong app (ca 249865). Trước .68 các lượt này trả null → vô
     hình trong bảng Theo từng ship, Tổng đơn không khớp tổng các
     cột (đúng dạng lệch June cấm ở .57). Đếm theo ended_date như
     các nhóm kết quả kết thúc khác. COD: aggregate chỉ cộng ở
     'success' nên KHÔNG cộng (chưa giao xong). Phí book: CỘNG —
     đơn đã bàn giao ĐVVC, phí đã phát sinh trên POS (xem
     vandonAggregate + vandonDetailRows mục 'fee'). */
  if (ps === POS_ST_SHIPPED && r.ended_at && !r.ship_confirmed_at && !r.vandon_confirmed_at) return { key: 'pos-shipped', label: 'ĐÃ GỬI HÀNG', at: String(r.ended_at || ''), date: String(r.ended_date || '') };
  return null;
}
function vandonEffectiveFee(r) {
  const oc = vandonOutcomeOf(r);
  if (oc && oc.key === 'cancelled') return 0;
  return shipHistNum(r.partner_fee);
}
function vandonIsHolding(r) {
  return !!r.claimed_at && !r.ship_confirmed_at && !r.unclaimed_at && !r.ended_at;
}
function vandonIsHoldingAt(r, to) {
  if (!r.claimed_date || r.claimed_date > to) return false;
  const notYet = d => !d || d > to;
  return notYet(r.ship_confirmed_date) && notYet(r.ended_date) && notYet(r.unclaimed_date);
}
function vandonRowMatchesQ(r, q, qDigits) {
  if (!q) return true;
  const hay = stripAcc(`${r.pos_order_id} ${r.tracking_code || ''} ${r.ship_name || ''} ${r.ship_id || ''} ${r.customer_name || ''} ${r.customer_phone || ''}`);
  return hay.includes(q) || (!!qDigits && String(r.customer_phone || '').replace(/\D/g, '').includes(qDigits));
}
function vandonZeroBucket(shipId, shipName) {
  return {
    shipId: String(shipId || ''), shipName: String(shipName || shipId || ''), phone: '',
    received: 0, success: 0, cancelled: 0, returned: 0, partial: 0, 'pos-shipped': 0, unclaimed: 0, failed: 0, holding: 0,
    cod: 0, codMissing: 0, partnerFee: 0, feeMissing: 0
  };
}
module.exports = { vandonOutcomeOf, vandonEffectiveFee, vandonIsHolding, vandonIsHoldingAt, vandonRowMatchesQ, vandonZeroBucket };

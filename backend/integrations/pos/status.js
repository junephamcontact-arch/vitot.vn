'use strict';
/* Integrations/POS: nhãn trạng thái Pancake POS (trích nguyên văn v120). */
const POS_STATUS_LABELS = { 0: 'Mới', 1: 'Đã xác nhận', 2: 'Đã gửi hàng', 3: 'Đã nhận', 4: 'Đang hoàn', 5: 'Đã hoàn', 6: 'Đã hủy', 7: 'Đã xóa', 8: 'Đang đóng hàng', 9: 'Chờ chuyển hàng', 11: 'Chờ hàng', 12: 'Chờ in', 13: 'Đã in', 15: 'Hoàn một phần', 16: 'Đã thu tiền', 17: 'Chờ xác nhận', 20: 'Đã đặt hàng' };
function posStatusLabel(card) { return POS_STATUS_LABELS[Number(card && card.status)] || (card && card.statusName) || String(card && card.status); }
module.exports = { POS_STATUS_LABELS, posStatusLabel };

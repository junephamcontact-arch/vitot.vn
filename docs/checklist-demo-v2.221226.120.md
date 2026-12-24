# Checklist v2.221226.120 — Ship Đã nhận lỗi quyền kho POS

June 15:34 ngày 24/12/2026 gửi ảnh đơn Đã gửi hàng ấn
Đã nhận báo Pancake HTTP 404 "Không đủ quyền trên kho".

Nguyên nhân: đường Đã nhận chỉ ghi status bằng một key
(key chung v114), không thử key riêng của Ship như đường
ghi ghi chú. Key chung đọc/ghi ghi chú được nhưng thiếu
quyền kho khi đổi trạng thái.

Sửa đúng module Ship/đường POS: ghi status thử lần lượt
key chung -> key riêng của Ship (cả lượt bấm trực tiếp,
hàng đợi đồng bộ và xác nhận loạt Admin), chỉ gửi status,
partner_fee vẫn lượt riêng sau Đã nhận. Không động module
khác, không đổi giao diện/luồng đã chốt.

- [x] Đã nhận thử key chung rồi key riêng khi lỗi quyền.
- [x] Hàng đợi đồng bộ Đã nhận cùng đường thử key.
- [ ] Nghiệm thu máy thật: đơn Đã gửi hàng ấn Đã nhận,
  POS chuyển Đã nhận, ví tính COD/phí một lần.

# Checklist v2.221226.65 — Xóa mã cân trên phiếu cân

- [ ] Kho mở phiếu có mã cân: thấy nút Xóa mã cân; Sale/khách không thấy nút.
- [ ] Admin mở phiếu có mã cân: thấy nút Xóa mã cân.
- [ ] Bấm Xóa mã cân: hiện hộp xác nhận nêu mã/phiếu/sản phẩm, bắt nhập lý do.
- [ ] Hủy hộp xác nhận hoặc để trống lý do: mã cân còn nguyên, không gọi xóa.
- [ ] Xác nhận xóa: chỉ mã cân biến mất; phiếu, dòng, ảnh dự phòng, kg và trạng thái còn nguyên.
- [ ] Lịch sử phiếu ghi Xóa mã cân gồm mã đã xóa, phiếu, người xóa, thời gian và lý do.
- [ ] Sale hoặc tài khoản ngoài Kho/Admin gọi trực tiếp API xóa: bị chặn 403.
- [ ] Mã đã bị xóa/thay đổi trước lượt bấm: báo tải lại, không xóa nhầm mã mới.
- [ ] PC và Mobile: nút/hộp xác nhận không tràn, bấm đúp chỉ gửi một lượt.

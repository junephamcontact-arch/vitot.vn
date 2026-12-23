# Checklist v2.221226.66 — Sửa xóa mã cân chưa xóa được

- [ ] Kho/Admin bấm Xóa mã cân: nút mang đúng lineId/mã/phiếu, mở hộp xác nhận.
- [ ] Nhập lý do, bấm Xóa mã cân: nút khóa "Đang xóa…", chỉ gọi API một lần.
- [ ] Xóa xong mã biến mất ngay trên thẻ, không hiện lại sau delta/poll.
- [ ] Sale không thấy nút; ngoài quyền backend trả 403.
- [ ] Không xóa phiếu/dòng/ảnh dự phòng/kg/trạng thái.
- [ ] Lịch sử ghi mã đã xóa, phiếu, người xóa, thời gian, lý do.
- [ ] Mã đã bị xóa trước đó: bấm lại không lỗi, không ghi lịch sử trùng.
- [ ] PC và Mobile đều xóa được trên dữ liệu TEST.

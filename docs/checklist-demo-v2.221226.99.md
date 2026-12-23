# Checklist v2.221226.99 — Bỏ hộp xác nhận Đã nhận, ấn là ghi POS ngay

## June chốt 23/12/2026
- Đã test thành công; nguyên nhân lỗi trước do Key API POS không sửa được, June đã sửa key mới.
- Ấn Đã nhận là ghi ngay POS không cần xác nhận gì cả, đơn tính ngay.

## Đã sửa đúng điểm
- `shipResult` bỏ hộp xác nhận (khách/COD + nút Xác nhận), ấn Đã nhận gọi thẳng đường ghi hiện hành `/api/legacy/ship-pos/confirm`: máy chủ ghi trạng thái Đã nhận lên POS bằng Key riêng của Ship một lần, POS thành công mới lưu Neon sổ/ví/COD/đối soát như v98.
- Giữ khóa bấm đúp: nút khóa ngay khi ấn + `shipResultLocks` theo mã đơn; lỗi ghi POS mở lại nút để thử lại, hiện đúng lỗi POS như v98.
- Không đụng Hủy/Hoàn/Hoàn 1 phần (vẫn hộp nhập lý do), hồ đơn, claim, giữ/hủy giữ, gán/gỡ hay chức năng khác.

## Kiểm chứng
- Harness v99: 10 PASS, 0 FAIL — không mở hộp, ghi ngay một lượt, bấm đúp không gọi lượt hai, lỗi mở lại nút, Hủy/Hoàn giữ hộp lý do.
- `npm run check`; `npm run build`.
- [ ] Máy thật tài khoản Lê Tuấn Sơn: đơn Đã gửi hàng ấn Đã nhận ghi POS ngay không hộp xác nhận, đơn tính ngay.

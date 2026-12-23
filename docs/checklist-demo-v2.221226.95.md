# Checklist v2.221226.95 — Lỗi xác nhận Ship không che tab Đơn của tôi

## Nguyên nhân
- Bấm Đã nhận/Hủy/Hoàn/Hoàn 1 phần mở modal xác nhận. Khi POS trả lỗi trạng thái, nhánh lỗi chỉ hiện toast, không đóng modal.
- Modal phủ toàn màn hình còn mở nên tab Đơn của tôi phía sau không bấm được. Handler tab không hỏng.

## Đã sửa đúng điểm lỗi
- Mọi lỗi xác nhận Ship đóng modal trước, rồi mới hiện toast.
- Khóa xác nhận được xóa và nút được mở lại như cũ để thử lại.
- Không đụng hồ 250 đơn, phân loại đơn, claim, giữ/hủy giữ, gán/gỡ, ghi POS một lần hay lưu Neon sau POS.

## Kiểm chứng
- Harness v95: lỗi trạng thái/key/lỗi thường/đơn hủy đều đóng modal trước toast/loại thẻ; hồi quy khóa, nút, thành công và handler tab.
- `npm run check`; `npm run build`.
- [ ] Máy thật Ship: bấm Đã nhận gặp lỗi trạng thái, modal tự đóng, bấm Đơn của tôi/Đơn chờ lấy qua lại được.
- [ ] Xác nhận thành công và hủy giữ vẫn như hiện tại.

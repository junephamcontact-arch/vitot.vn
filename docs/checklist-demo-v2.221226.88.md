# Checklist v2.221226.88 — Thông báo trạng thái Ship theo POS

June chốt 23/12/2026: đơn Đã gửi hàng là đúng, không hiện thông báo trạng thái; Đang đóng hàng hiện **"Chờ đóng hàng."**; Chờ chuyển hàng hiện **"Liên hệ Kho chuyển trạng thái Đã gửi hàng."**

## Đã sửa
- Một chuẩn thông báo ở máy chủ và client: POS 2 trả rỗng, POS 8 "Chờ đóng hàng.", POS 9 "Liên hệ Kho chuyển trạng thái Đã gửi hàng.", POS 6/7 báo đã hủy/đã xóa trên POS.
- Rà mọi đường: giữ/quét/chụp, cổng bấm 4 nút xác nhận, lỗi claim/kết quả/hủy giữ, thẻ Admin/Vận đơn theo dõi, gate máy chủ và trạng thái chưa kiểm chứng.
- POS 2 không toast trống; hành động thành công vẫn báo đúng việc như đã nhận/chụp ảnh, không báo trạng thái.
- Thẻ Admin/Vận đơn POS 2 chỉ hiện "Chờ Ship xác nhận"; POS 8/9 hiện đúng câu theo trạng thái.
- Câu cũ từ máy chủ/đệm bản trước bị chặn ở cổng nhận lỗi và đổi theo trạng thái POS thật trong body lỗi.
- Đơn POS 2 không thuộc Ship/không còn ở Đơn chờ lấy báo đúng việc, không trả lỗi trống.

## Kiểm chứng
- Harness v88; `npm run check`; `npm run build`.
- [ ] Máy thật Ship: đơn POS 2 không hiện thông báo trạng thái.
- [ ] Đơn POS 8 hiện "Chờ đóng hàng."
- [ ] Đơn POS 9 hiện "Liên hệ Kho chuyển trạng thái Đã gửi hàng."
- [ ] Admin/Vận đơn theo dõi POS 8/9/2 hiện đúng ba trường hợp trên.

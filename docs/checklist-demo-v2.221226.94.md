# Checklist v2.221226.94 — Đã gửi hàng ấn Đã nhận không báo sai trạng thái

## Nguyên nhân
- Cổng xác nhận máy chủ lấy trạng thái client gửi lên trước nền/cache máy chủ. Thẻ đã sang Đã gửi hàng nhưng client còn mã Chờ chuyển hàng cũ thì cổng chặn oan và báo liên hệ Kho.
- Client cũng chặn theo mã cũ dù thẻ đang hiện Đã gửi hàng.

## Đã sửa
- Nền/cache máy chủ thắng trạng thái client cũ.
- Các nguồn trạng thái lệch nhau thì đọc trực tiếp đúng mã POS một lượt để chốt; đọc hụt thì dùng nền/cache máy chủ, không quay lại mã client cũ.
- Thẻ hiện Đã gửi hàng mà mã còn cũ không bị client chặn; máy chủ chốt trạng thái thật.
- Bình thường các nguồn khớp nhau: không đọc thêm, Đã nhận vẫn đúng một lần ghi POS, POS thành công mới lưu Neon.
- Đang đóng hàng báo `Chờ đóng hàng.`; Chờ chuyển hàng báo `Liên hệ Kho chuyển trạng thái Đã gửi hàng.`; Đã gửi hàng không báo trạng thái.

## Kiểm chứng
- Harness v94: 11 PASS, 0 FAIL.
- `npm run check`; `npm run build`.
- [ ] Máy thật Ship: đơn Đã gửi hàng ấn Đã nhận chuyển POS Đã nhận ngay, không báo liên hệ Kho.
- [ ] Đơn Đang đóng/Chờ chuyển ấn kết quả báo đúng câu theo trạng thái.

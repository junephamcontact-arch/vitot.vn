# Checklist v2.201226.58

- Nguyên nhân June test: hủy giữ xóa thẻ khỏi đệm hồ trước khi job xóa ghi chú chạy; đơn chưa gắn đối tác thường không đọc trực tiếp được bằng Key Ship/key Ship đọc hồ nên job không còn ghi chú hiện tại để xóa an toàn. Live `legacyBackground=false` nên job lỗi cũng không có vòng thử lại định kỳ.
- Hủy giữ giữ ảnh chụp ghi chú nội bộ trước khi xóa đệm; xóa dòng Ship bằng Key POS riêng, đọc lại POS kiểm chứng xong mới đáp API. Giao diện vẫn chuyển thẻ lạc quan ngay.
- Nếu đọc trực tiếp đơn không được, đọc list hồ tươi 8/9/2 bằng key Ship đọc hồ/key Ship (chỉ đọc) để lấy ghi chú hiện tại; không dùng key Admin, không xóa thay bằng key đọc hồ.
- Hàng chờ `clear_pending/clear_failed` ưu tiên tuyệt đối, không bị hàng pending/ok cũ chặn và không lọc mất Ship mới/ID đổi.
- Service chính `vitot.onrender.com` chạy vòng thử lại ghi/xóa ghi chú Ship mỗi 60 giây kể cả lịch nền chung tắt; không bật POS sync/key Admin, service phụ không chạy trùng.
- Job lỗi hẹn thử lại sau 20/60/180 giây; audit ghi mã lỗi quyền/đọc POS rõ, không báo `cleared` giả.

## Kiểm chứng local
- Logic/source: 10/10 đạt.
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.58`, `legacyReady=true`, `legacyError=""`.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Nghiệm thu
- [ ] Giữ đơn, POS có đúng 1 dòng Ship trong ghi chú nội bộ.
- [ ] Hủy giữ, mở POS ngay: dòng Ship tự biến mất, ghi chú cũ còn nguyên.
- [ ] Thoát/vào lại: đơn ở hồ 8/9, ghi chú không còn dòng Ship.

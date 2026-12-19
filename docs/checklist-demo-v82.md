# Checklist v1.201226.82

- Pancake POS có webhook đơn hàng, mỗi shop chỉ một Webhook URL; dán URL mới sẽ thay URL của phần mềm khác nếu đang dùng.
- App nhận webhook tại `/api/webhooks/pancake-pos/<VITOT_POS_WEBHOOK_SECRET>`; chưa đặt biến bí mật trên Render thì endpoint trả 503, không nhận sự kiện giả.
- Webhook gộp burst 500ms, xóa đệm hồ POS và đẩy delta qua SSE cho mọi màn Ship đang mở.
- Chưa có webhook: máy chủ poll status-only dùng chung 10 giây khi có Ship mở app; chỉ xin `id,status,status_name,updated_at` cho hồ 8/9 và trạng thái sau giữ cập nhật 48 giờ.
- Webhook hoạt động trong 10 phút gần nhất: poll dự phòng giãn 60 giây. Poll lỗi giãn 10→20→40→60 giây.
- Ship không còn tự poll toàn hồ 15 giây; SSE đứt mới poll dự phòng 15 giây, nối lại thì dừng. Lượt an toàn 5 phút.
- Delta áp ngay lên thẻ; Đã thu tiền (16) biến mất ngay, Đã gửi hàng (2) hiện nút kết quả sau lượt tải tươi gộp.
- Claim/confirm vẫn kiểm tra POS tươi ở máy chủ; webhook/delta không thay quyết định nghiệp vụ.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật và chưa cấu hình webhook trên Pancake POS.

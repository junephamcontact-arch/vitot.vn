# Checklist v1.201226.79

- Ship chỉ hoạt động ở Đang đóng hàng (8) và Chờ chuyển hàng (9), sau đó xác nhận kết quả.
- Poll hồ Ship nhẹ 15 giây; backend dùng đệm hồ 20 giây.
- Đơn đang giữ rời 8/9, kể cả sang Đã gửi hàng (2), tự nhả giữ và biến mất khỏi Đơn của tôi.
- Chỉ tự nhả khi đọc POS tươi xác nhận trạng thái khác; lỗi kết nối/stale giữ nguyên đơn, không nhả oan.
- Tự nhả ghi lịch sử hủy giữ, hủy hàng chờ ghi POS của lượt giữ và nhật ký hệ thống.
- Giao diện báo ngắn một lần: “Đơn … đã tự nhả giữ — POS đang …”.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

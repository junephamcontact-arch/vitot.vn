# Checklist v2.201226.95 — tối ưu lịch nền, tránh chạy trùng hai nhà

- Nhà chính duy nhất bật lịch nền: `VITOT_BACKGROUND=1`, `VITOT_LEGACY_BACKGROUND=1`, `VITOT_SHIPNOTE_BACKGROUND=1` theo phạm vi cần chạy.
- Nhà dự phòng để cả ba biến trên `0`/không đặt; lớp giao diện không còn mặc định bật Shopee/kiểm tra kết nối.
- Cổng kết nối khỏe kiểm lại mỗi 15 phút; cổng lỗi vẫn thử lại theo backoff 30 giây–15 phút.
- Hàng chờ POS vẫn quét mỗi phút; sửa đối soát kết quả hôm nay và cảnh báo chờ lâu giãn 5 phút; không quét ghi chú Ship trùng khi vòng ghi chú riêng đang bật.
- Kiểm chứng ghi chú Ship đã `ok` tối đa 1 đơn/phút; pending/clear vẫn ưu tiên như cũ.
- Đo truyền Neon gom 60 giây; bảo trì lưu trữ/dọn theo ngày tick 5 phút.
- Shopee vẫn kiểm lịch 30 giây ở nhà chính và chạy bù khi máy thức dậy; Ship hub chỉ poll POS khi có màn Ship mở.
- Chưa deploy/push; chờ June duyệt nhà chính và cấu hình biến môi trường.

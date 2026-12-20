# Checklist v2.201226.18

Local, chưa đẩy GitHub/deploy, June chưa nghiệm thu máy thật.

- Giám sát Ship bấm số: chi tiết lấy đúng `/vandon/detail` cùng nguồn `vandonAggregate` với bảng đếm, gộp `/ship-stats/orders` cho kết quả POS/Ahamove và hồ POS đang giữ; số đơn trên panel bằng đúng danh sách hiện.
- Theo ngày đối soát Asia/Bangkok: Đang giữ/Tổng chỉ gồm đơn nhận trong kỳ hoặc có kết quả trong kỳ; đơn giữ ngày khác không lẫn vào kỳ đang xem.
- Dữ liệu Ship/COD/ảnh bill/đối soát lưu **7 ngày** lịch gồm hôm nay và 6 ngày trước; đơn đang giữ chưa xác nhận và hàng chờ POS vẫn giữ ngoại lệ tới khi có kết quả.
- Bỏ chú thích trống “Nhóm này đang bằng 0.” và vị trí giả trong chi tiết Ship.

## Nghiệm thu máy thật chờ June
- Bấm Tổng đơn/Đang giữ từng ship và dòng TỔNG: danh sách hiện đủ, khớp số.
- Đơn giữ từ hôm qua không hiện trong số Đang giữ hôm nay; xem kỳ 7 ngày thì hiện đúng ngày nhận.
- Ảnh bill/dữ liệu Ship ngày thứ 6 còn xem được, ngoài 7 ngày tự dọn.

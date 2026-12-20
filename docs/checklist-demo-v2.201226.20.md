# Checklist v2.201226.20

Local, chưa đẩy GitHub/deploy, June chưa nghiệm thu máy thật.

- Kiểm tra dữ liệu/lưu trữ Neon hôm nay đủ 4 nguồn Sale/Kho/Ship/Nhân viên.
- Panel Cài đặt → Kết nối & đồng bộ hiện thêm số bản ghi lưu trữ thật, số bảng và 5 bảng lớn nhất từng Neon; đếm trực tiếp `count(*)` từng bảng, lỗi bảng nào báo riêng bảng đó.
- Số truyền hôm nay reset theo `day_key` Asia/Bangkok lúc 00:00, bền qua deploy trong `vitot_transfer_metrics`; báo cáo yêu cầu backend con flush bucket trước khi đọc để không thiếu tối đa 20 giây cuối.
- Sửa bucket flush lỗi bị ghi đè làm mất số đo; nay cộng dồn lại đúng khóa ngày/bộ phận/chức năng ở cả lớp ngoài và backend.
- Số app đo là byte SQL/tham số gửi + byte kết quả nhận, chưa gồm TLS/giao thức PostgreSQL/truyền nội bộ Neon; mốc 100 MB/ngày là cảnh báo Vitot, không phải hạn mức Neon Console.

## Nghiệm thu máy thật chờ June
- Admin mở Cài đặt → Kết nối & đồng bộ, bấm Cập nhật số đo: 4 thẻ Neon hiện bản ghi/bảng, gửi/nhận/tổng hôm nay, truy vấn, lỗi và chức năng tốn nhất.
- Đối chiếu một nguồn với Kiểm tra 4 Neon; số bản ghi panel là tổng mọi bảng của nguồn đó.

# Checklist v1.201226.42 — Mắt xem PIN + ghi thử 4 Neon

- Admin/Quản trị cờ Admin mở Nhân sự mọi bộ phận, bấm PIN rồi bấm mắt: hiện PIN thật ngay, không nhập lại PIN Admin.
- Copy PIN; PIN tự ẩn sau 10 giây và xóa khỏi bộ nhớ màn hình; nhật ký backend ghi ai xem PIN ai, không ghi giá trị.
- PIN vẫn mã hóa hai chiều trong database; danh sách nhân sự chỉ trả trạng thái, không trả PIN.
- Kiểm tra Ship/Sale/Kho bằng tài khoản Admin trên máy thật sau deploy.
- Cài đặt → Kết nối & đồng bộ → Kiểm tra 4 Neon: Sale/Kho/Ship/Nhân viên lấy từ env chuẩn, mỗi nguồn ghi thử bảng tạm trong giao dịch rồi hoàn tác, báo đạt/lỗi đích danh, không chạm bảng dữ liệu thật.

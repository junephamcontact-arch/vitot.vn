# Checklist v1.201226.32 — PIN đăng nhập + kiểm tra 4 Neon
- App mới không tự kiểm PIN/hash; chuyển PIN nguyên chuỗi sang app cũ upstream, app cũ quyết định đúng/sai, khóa thử và nguồn nhân sự.
- Chống gửi trùng: một lần bấm/Enter chỉ đốt một lượt thử upstream; request trùng cùng IP+thiết bị+PIN đang chạy/vừa sai 5 giây dùng lại kết quả.
- Còn 1 lần thử: giao diện cảnh báo dừng thử, bấm mắt kiểm tra từng số hoặc liên hệ Admin đối chiếu nguồn PIN trước lần cuối.
- Cài đặt → Kết nối & đồng bộ có nút Kiểm tra 4 Neon Sale/Kho/Ship/Nhân viên: trạng thái, độ trễ, database/schema/bảng/view, quyền đọc/thêm/sửa/xóa suy từ privilege, không ghi thử dữ liệu thật, không hiện chuỗi kết nối.
- Neon Nhân viên báo bảng nhân sự và số lượng định dạng PIN mã hóa/băm/rõ/thiếu, không đọc/hiện giá trị PIN.
- Nguồn PIN: app cũ kiểm từ nhân sự của nó — Neon Nhân viên khi nguồn hệ thống PostgreSQL, cầu tạm Sheets khi Neon Nhân viên lỗi/chưa migrated.
- Không reset/đoán PIN user thật.

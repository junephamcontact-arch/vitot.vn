# Checklist v1.201226.31 — Sửa lỗi PIN dữ liệu form quá lớn
- Mở PIN/Copy/Đóng không kích hoạt lưu snapshot; cấp PIN tạm không gửi PIN lên server.
- Payload snapshot cắt dần dưới trần client 140KB/server 180KB, không 413 oan.
- Trường pin/password/secret/token/key/keyLast bị loại cả client và server.

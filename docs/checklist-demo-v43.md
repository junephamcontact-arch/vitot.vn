# Checklist v1.201226.43 — Ghi Neon CRUD + tạo nhân sự vào database

- Nguyên nhân June tạo nhân sự không vào database: form Thêm/Sửa nhân sự trước đây chỉ lưu snapshot riêng của màn; tải lại, danh sách nhân sự thật từ Neon/backend ghi đè snapshot nên người mới biến mất. Chưa hề gọi ghi bảng `staff`.
- Nay form Thêm/Sửa nhân sự gửi `staff-upsert`: server ghi thật bảng `staff` Neon Nhân viên (env `DATABASE_URL_NHAN_VIEN`), chờ ghi Neon + hộp bền xong mới báo thành công; lỗi hiện toast đích danh. Tạo mới PIN để trống = Chưa đặt, Admin cấp PIN tạm sau; sửa không đụng cột PIN.
- Cờ Admin thắng ACL bộ phận khi ghi nhân sự (June Quản trị & Tối ưu + cờ Admin ghi được, không chỉ dept admin/HCNS).
- CRUD Neon full theo quyền khóa cho cả 4 nguồn env và cổng Admin gắn:
  `GET /api/connections/env-{sale|kho|ship|nhanvien}/db/rows?table=db.schema.bảng`,
  `POST .../db/rows/insert|update|delete` (delete bắt `confirm:true`).
  Chỉ Admin ghi, Giám đốc đọc. Cột PIN/password/secret/token/hash không trả trong đáp CRUD.
- Kiểm thử mock Neon HTTP (bản ghi TEST, xóa sạch sau test): Sale/Kho/Ship/Nhân viên thêm → sửa → liệt kê → xóa đều 200, sau xóa 0 dòng, không lộ PIN.
- Kiểm thử nhân sự TEST: tạo 201 ghi Neon Nhân viên, tải lại `/api/data hr.people` + workflow còn người; sửa tên/vai trò 200 đúng dòng; xóa có xác nhận 200, mock còn 0 người TEST. Không đụng dữ liệu thật.
- Sau deploy June nghiệm thu: tạo 1 nhân sự thật, tải lại trang còn người; Admin cấp PIN tạm để nhân sự đăng nhập.

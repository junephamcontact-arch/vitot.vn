# Module Giám đốc (`giamdoc`)

- Thứ tự tách: 1/13 (dependency thấp trước).
- Trạng thái: **registered**. Chung read-model Admin; không ghi riêng.
- Khóa dữ liệu: hr.people, hr.attendance, hr.schedule, ops.today.
- Tiền tố API sở hữu: không có API ghi riêng (read-model dùng chung).
- Phụ thuộc: modules/admin (chỉ đọc).
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

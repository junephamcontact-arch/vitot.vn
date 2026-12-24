# Module Quản trị & Tối ưu (`quantri`)

- Thứ tự tách: 4/13 (dependency thấp trước).
- Trạng thái: **registered**. Read-model tổng hợp; không sở hữu ghi dữ liệu.
- Khóa dữ liệu: ops.today, hr.people, hr.attendance, hr.schedule.
- Tiền tố API sở hữu: không có API ghi riêng (read-model dùng chung).
- Phụ thuộc: modules/hcns (chỉ đọc).
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

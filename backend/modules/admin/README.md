# Module Admin (`admin`)

- Thứ tự tách: 13/13 (dependency thấp trước).
- Trạng thái: **registered**. Toàn quyền/đọc chéo, dependency cao nhất, trích cuối cùng.
- Khóa dữ liệu: hr.people, hr.attendance, hr.schedule, ops.today.
- Tiền tố API sở hữu: /api/admin, /api/settings, /api/audit, /api/permissions.
- Phụ thuộc: core, shared.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

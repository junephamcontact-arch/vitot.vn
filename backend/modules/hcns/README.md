# Module HCNS (`hcns`)

- Thứ tự tách: 10/13 (dependency thấp trước).
- Trạng thái: **extracted-domain**. Đã trích cleanNotificationContent; hồ sơ/lịch/công/lương Neon Nhân viên còn legacy.
- Khóa dữ liệu: hr.people, hr.attendance, hr.schedule, hr.leave, hr.contracts, hr.payroll.
- Tiền tố API sở hữu: /api/hrm, /api/att, /api/attendance.
- Phụ thuộc: shared/time.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

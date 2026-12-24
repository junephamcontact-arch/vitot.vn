# Module Giám đốc (`giamdoc`)

- Thứ tự tách: đợt 13/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 13 Giám đốc). `domain.js`: isAdminLike/isTrueAdmin/isDirectorUser/isDirector/daysInMonthOf/saleOverviewWeeks trích nguyên văn; Giám đốc không tự thành Admin, read-model/handler còn legacy.
- Khóa dữ liệu: hr.people, hr.attendance, hr.schedule, ops.today.
- Tiền tố API sở hữu: không có API ghi riêng (read-model dùng chung).
- Phụ thuộc: modules/admin (chỉ đọc).
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 13: khôi phục file trong `/tmp/vitot-backend-dot13-checkpoint/`, xóa `backend/modules/giamdoc/domain.js`; chỉ đọc/duyệt theo quyền.
- Handler: `handlers.js`: handler thật 2 route trích nguyên văn từ legacy/root 24/12/2026, dependency tiêm, giữ nguyên API/database/giao diện/chức năng; helper dùng chung còn ở legacy/root làm dependency.

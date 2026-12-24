# Module Admin (`admin`)

- Thứ tự tách: đợt 01/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 01 Admin). `domain.js`: `adminTodayStatusRows`, `adminOnlineCountsFrom`, `adminAttentionItems` trích nguyên văn từ legacy, handler/settings/connections/db4 còn legacy. Toàn quyền/đọc chéo, dependency cao nhất.
- Khóa dữ liệu: hr.people, hr.attendance, hr.schedule, ops.today.
- Tiền tố API sở hữu: /api/admin, /api/settings, /api/audit, /api/permissions.
- Phụ thuộc: core, shared.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt 01 Admin: khôi phục `server.js`, `backend/app-cu/server.js`, `backend/modules/admin/index.js|README.md`, `tools/test-backend-modules.mjs`, `docs/backend-modular-monolith.md` từ checkpoint `/tmp/vitot-admin-dot01-checkpoint/` (SHA256.txt trong đó), xóa `backend/modules/admin/domain.js` + `backend/core/scheduler.js`; không migration database, không đổi API/giao diện.
- Handler: `handlers.js`: handler thật 91 route trích nguyên văn từ legacy/root 24/12/2026, dependency tiêm, giữ nguyên API/database/giao diện/chức năng; helper dùng chung còn ở legacy/root làm dependency.

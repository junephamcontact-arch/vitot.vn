# Module Quản trị & Tối ưu (`quantri`)

- Thứ tự tách: đợt 03/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 03 Quản trị & Tối ưu). `domain.js`: activity parts/window/clean/action/percentile + archiveShouldRun/retentionImportant/RETENTION_* trích nguyên văn; ops.today/read-model/handler còn legacy, không tạo nguồn số thứ hai.
- Khóa dữ liệu: ops.today, hr.people, hr.attendance, hr.schedule.
- Tiền tố API sở hữu: không có API ghi riêng (read-model dùng chung).
- Phụ thuộc: modules/hcns (chỉ đọc).
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 03: khôi phục `server.js`, `backend/app-cu/server.js`, `backend/modules/quantri/index.js|README.md`, `tools/test-backend-modules.mjs`, `docs/backend-modular-monolith.md` từ `/tmp/vitot-backend-dot03-checkpoint/`, xóa `backend/modules/quantri/domain.js`; không migration.
- Handler: `handlers.js`: handler thật 16 route trích nguyên văn từ legacy/root 24/12/2026, dependency tiêm, giữ nguyên API/database/giao diện/chức năng; helper dùng chung còn ở legacy/root làm dependency.

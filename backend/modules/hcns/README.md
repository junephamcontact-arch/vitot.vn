# Module HCNS (`hcns`)

- Thứ tự tách: đợt 02/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 02 HCNS). `domain.js`: cleanNotificationContent + hrmClean/hrmDate/hrmDays/hrmDates/hrmNum/hrmInsuranceMoney/hrmKpiAchievement/hrmKpiScore/hrmTrainingResult/hrmDaysUntil/hrmMaintenanceState trích nguyên văn; auth/PIN/chấm công/lương handler/Neon Nhân viên còn legacy, không đổi cách lưu PIN.
- Khóa dữ liệu: hr.people, hr.attendance, hr.schedule, hr.leave, hr.contracts, hr.payroll.
- Tiền tố API sở hữu: /api/hrm, /api/att, /api/attendance.
- Phụ thuộc: shared/time.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 02 HCNS: khôi phục `backend/app-cu/server.js`, `backend/modules/hcns/domain.js|index.js|README.md`, `tools/test-backend-modules.mjs`, `docs/backend-modular-monolith.md` từ `/tmp/vitot-backend-dot02-checkpoint/`; không migration, Neon Nhân viên/PIN không bị chạm.
- Handler: `handlers.js`: handler thật 37 route trích nguyên văn từ legacy/root 24/12/2026, dependency tiêm, giữ nguyên API/database/giao diện/chức năng; helper dùng chung còn ở legacy/root làm dependency.

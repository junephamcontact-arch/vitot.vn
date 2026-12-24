# Module Kế toán nội bộ (`ketoan`)

- Thứ tự tách: đợt 11/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 11 Kế toán nội bộ). `domain.js`: isAccountantU/hrmPayrollRound/hrmPayrollCalcLine + HRM_PAYROLL_ITEM_KINDS + quyền khóa ktDaily/ktShipPay/recon trích nguyên văn/đúng giá trị cũ; đối soát chỉ đọc không tự sửa khớp, handler còn legacy.
- Khóa dữ liệu: pos.today, db.ship, db.kho, db.tables.
- Tiền tố API sở hữu: /api/ketoan.
- Phụ thuộc: modules/ship, modules/kho.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 11: khôi phục file trong `/tmp/vitot-backend-dot11-checkpoint/`, xóa `backend/modules/ketoan/domain.js`; chỉ đọc/đối soát, không ghi ngược POS/Neon bộ phận khác.
- Handler: `handlers.js`: handler thật 4 route trích nguyên văn từ legacy/root 24/12/2026, dependency tiêm, giữ nguyên API/database/giao diện/chức năng; helper dùng chung còn ở legacy/root làm dependency.

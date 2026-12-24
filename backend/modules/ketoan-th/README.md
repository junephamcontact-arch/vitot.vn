# Module Kế toán tổng hợp (`ketoan-th`)

- Thứ tự tách: đợt 12/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 12 Kế toán tổng hợp). `domain.js`: hrmPayrollTotals/hrmPayrollReconcile/warehouseSummary/profitFeeDiff trích nguyên văn logic cũ; read-model tổng hợp handler còn legacy, doanh thu trường revenue, không nguồn số thứ hai.
- Khóa dữ liệu: pos.today, pos.shopee, db.ship, db.kho.
- Tiền tố API sở hữu: /api/ketoan-th.
- Phụ thuộc: modules/ketoan, modules/shopee.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 12: khôi phục file trong `/tmp/vitot-backend-dot12-checkpoint/`, xóa `backend/modules/ketoan-th/domain.js`; snapshot cũ giữ nguyên.
- Handler: `handlers.js`: handler thật 1 route trích nguyên văn từ legacy/root 24/12/2026, dependency tiêm, giữ nguyên API/database/giao diện/chức năng; helper dùng chung còn ở legacy/root làm dependency.

# Module Kho (`kho`)

- Thứ tự tách: đợt 07/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 07 Kho). `domain.js`: kg/cân + khoProposalPub/weighNote*/khoCatalog*/khoThresholdOf/khoInventoryCounts/khoSlipQty/khoGroupRows/khoSlipsSummary trích nguyên văn; phiếu/tồn/Neon Kho/Drive/handler còn legacy, tồn một nguồn asOf/rev giữ nguyên, không mặc định tự thêm.
- Khóa dữ liệu: db.kho, hr.attendance, hr.schedule.
- Tiền tố API sở hữu: /api/kho.
- Phụ thuộc: shared/number.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 07: khôi phục file trong `/tmp/vitot-backend-dot07-checkpoint/`; Neon Kho-2 giữ nguyên, không quay Kho cũ.
- Handler: `handlers.js`: trích GET /api/kho/summary (một nguồn asOf/rev); phiếu/tồn/cân còn legacy.

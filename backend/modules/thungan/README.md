# Module Thu ngân (`thungan`)

- Thứ tự tách: đợt 08/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 08 Thu ngân). `domain.js`: shipCodDepositPub/shipCodAgeDays/shipHistEffectiveCod/shipTodayEffectiveFee trích nguyên văn + quyền khóa tn*/ktCod/ktCashier đúng giá trị cũ; COD 100% phí riêng, chỉ sửa partner_fee, handler còn legacy.
- Khóa dữ liệu: pos.today, db.ship.
- Tiền tố API sở hữu: /api/thungan.
- Phụ thuộc: modules/ship, integrations/pos.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 08: khôi phục file trong `/tmp/vitot-backend-dot08-checkpoint/`, xóa `backend/modules/thungan/domain.js`; không sửa dữ liệu POS ngoài partner_fee theo quyền.
- Handler: `handlers.js`: handler thật 4 route trích nguyên văn từ legacy/root 24/12/2026, dependency tiêm, giữ nguyên API/database/giao diện/chức năng; helper dùng chung còn ở legacy/root làm dependency.

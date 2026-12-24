# Module Vận đơn (`vandon`)

- Thứ tự tách: đợt 09/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 09 Vận đơn). `domain.js`: vandonOutcomeOf/vandonEffectiveFee/vandonIsHolding/vandonIsHoldingAt/vandonRowMatchesQ/vandonZeroBucket trích nguyên văn theo POS contract; handler thật đã chuyển vào handlers.js 24/12/2026, hồ Vận đơn/Ship giữ nguyên.
- Khóa dữ liệu: pos.today, db.ship.
- Tiền tố API sở hữu: /api/vandon, /api/ship-history/vandon-confirm.
- Phụ thuộc: modules/ship, integrations/pos.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: khôi phục checkpoint `/tmp/vitot-ship-vandon-checkpoint/` (legacy + handlers trước chuyển); claim RAM khôi phục từ ghi chú POS.
- Handler: `handlers.js`: handler thật đủ 12 route Vận đơn (pool/assign/overview/detail/export-sheet/pos-queue/vandon-confirm/ships/ship-lag...), trích nguyên văn, dependency tiêm từ legacy, không còn route đóng băng.

# Module Vận đơn (`vandon`)

- Thứ tự tách: đợt 09/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 09 Vận đơn). `domain.js`: vandonOutcomeOf/vandonEffectiveFee/vandonIsHolding/vandonIsHoldingAt/vandonRowMatchesQ/vandonZeroBucket trích nguyên văn theo POS contract; gán/gỡ/claim handler còn legacy, hồ Vận đơn/Ship giữ nguyên.
- Khóa dữ liệu: pos.today, db.ship.
- Tiền tố API sở hữu: /api/vandon, /api/ship-history/vandon-confirm.
- Phụ thuộc: modules/ship, integrations/pos.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 09: khôi phục file trong `/tmp/vitot-backend-dot09-checkpoint/`, xóa `backend/modules/vandon/domain.js` + `backend/shared/text.js`; claim RAM khôi phục từ ghi chú POS.
- Handler: `handlers.js`: trích đọc GET /api/vandon/ships + /api/vandon/ship-lag; pool/assign đóng băng legacy, luồng giữ nguyên.

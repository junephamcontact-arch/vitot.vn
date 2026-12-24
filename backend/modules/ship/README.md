# Module Ship (`ship`)

- Thứ tự tách: đợt 10/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 10 Ship). `domain.js`: cửa sổ COD + claim stage/method/proof/result gate + ghi chú POS/hồ chung trích nguyên văn theo POS contract; claim/RAM/local/POS handler còn legacy, Ship lưu app không Neon, chỉ Đã gửi hàng mới Đã nhận.
- Khóa dữ liệu: db.ship, pos.today.
- Tiền tố API sở hữu: /api/ship-pos, /api/ship-history, /api/ship-stats, /api/ship-home, /api/emergency.
- Phụ thuộc: integrations/pos, shared/time.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 10: khôi phục file trong `/tmp/vitot-backend-dot10-checkpoint/`; Neon Ship cũ còn nguyên đọc lại sổ cũ.
- Handler: `handlers.js`: chỉ trích telemetry POST /api/ship-pos/lag-sample; claim/confirm/outcome đóng băng legacy, luồng giữ nguyên.

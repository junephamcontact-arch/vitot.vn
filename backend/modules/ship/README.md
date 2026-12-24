# Module Ship (`ship`)

- Thứ tự tách: đợt 10/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 10 Ship). `domain.js`: cửa sổ COD + claim stage/method/proof/result gate + ghi chú POS/hồ chung trích nguyên văn theo POS contract; handler thật đã chuyển vào handlers.js 24/12/2026, Ship lưu app không Neon, chỉ Đã gửi hàng mới Đã nhận.
- Khóa dữ liệu: db.ship, pos.today.
- Tiền tố API sở hữu: /api/ship-pos, /api/ship-history, /api/ship-stats, /api/ship-home, /api/emergency.
- Phụ thuộc: integrations/pos, shared/time.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: khôi phục checkpoint `/tmp/vitot-ship-vandon-checkpoint/` (legacy + handlers trước chuyển); Neon Ship cũ còn nguyên đọc lại sổ cũ.
- Handler: `handlers.js`: handler thật đủ 20 route Ship (orders/claim/unclaim/confirm/outcome/my-today/COD/holders/bill-photo/reorder/lag-sample...), trích nguyên văn, dependency tiêm từ legacy, không còn route đóng băng.

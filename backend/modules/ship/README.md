# Module Ship (`ship`)

- Thứ tự tách: 12/13 (dependency thấp trước).
- Trạng thái: **extracted-domain**. Đã trích cửa sổ COD; claim/RAM/POS handler còn legacy, không động luồng v119-v120.
- Khóa dữ liệu: db.ship, pos.today.
- Tiền tố API sở hữu: /api/ship-pos, /api/ship-history, /api/ship-stats, /api/ship-home, /api/emergency.
- Phụ thuộc: integrations/pos, shared/time.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

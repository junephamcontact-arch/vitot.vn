# Module Kế toán tổng hợp (`ketoan-th`)

- Thứ tự tách: 7/13 (dependency thấp trước).
- Trạng thái: **registered**. Mỏng nhất, snapshot dùng chung; trích sau Kế toán/Shopee.
- Khóa dữ liệu: pos.today, pos.shopee, db.ship, db.kho.
- Tiền tố API sở hữu: /api/ketoan-th.
- Phụ thuộc: modules/ketoan, modules/shopee.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

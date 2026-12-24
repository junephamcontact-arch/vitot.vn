# Module Kế toán nội bộ (`ketoan`)

- Thứ tự tách: 6/13 (dependency thấp trước).
- Trạng thái: **registered**. Đối soát chéo Ship/Kho; trích sau hai module nguồn.
- Khóa dữ liệu: pos.today, db.ship, db.kho, db.tables.
- Tiền tố API sở hữu: /api/ketoan.
- Phụ thuộc: modules/ship, modules/kho.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

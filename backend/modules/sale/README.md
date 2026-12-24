# Module Sale (`sale`)

- Thứ tự tách: 9/13 (dependency thấp trước).
- Trạng thái: **extracted-domain**. Đã trích promoStatusOf/promoPub/legacyProgramPub thuần; handler/Neon Sale còn legacy.
- Khóa dữ liệu: db.sale, inbox.pages, hr.attendance, hr.schedule.
- Tiền tố API sở hữu: /api/sale.
- Phụ thuộc: shared/time.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

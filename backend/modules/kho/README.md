# Module Kho (`kho`)

- Thứ tự tách: 11/13 (dependency thấp trước).
- Trạng thái: **extracted-domain**. Đã trích định dạng kg/ghi chú cân; phiếu/tồn/Neon Kho còn legacy.
- Khóa dữ liệu: db.kho, hr.attendance, hr.schedule.
- Tiền tố API sở hữu: /api/kho.
- Phụ thuộc: shared/number.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

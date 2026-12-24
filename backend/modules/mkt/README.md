# Module MKT Ads (`mkt`)

- Thứ tự tách: 2/13 (dependency thấp trước).
- Trạng thái: **registered**. Đọc Inbox/POS dùng chung; chưa trích handler.
- Khóa dữ liệu: inbox.pages, pos.today.
- Tiền tố API sở hữu: /api/mkt, /api/ads, /api/inbox.
- Phụ thuộc: integrations/pos.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

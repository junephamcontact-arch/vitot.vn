# Module Shopee (`shopee`)

- Thứ tự tách: 3/13 (dependency thấp trước).
- Trạng thái: **registered**. Snapshot Shopee còn trong legacy; chưa trích handler vì phụ thuộc POS sync dùng chung.
- Khóa dữ liệu: pos.shopee, pos.today, shopee.shop.
- Tiền tố API sở hữu: /api/shopee.
- Phụ thuộc: integrations/pos.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback đợt này: khôi phục `server.js` + `backend/app-cu/server.js` từ checkpoint v120 (hash trong `docs/backend-modular-monolith.md`), xóa thư mục module mới nếu cần; không có migration database.

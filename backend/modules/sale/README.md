# Module Sale (`sale`)

- Thứ tự tách: đợt 04/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 04 Sale). `domain.js`: promo + saleReport*/saleAgg*/saleCountFor/saleMirrorEmpty/saleKpiSpotCheck/saleScheduleParts trích nguyên văn; handler/Neon Sale còn legacy, Sale không kết nối POS, định nghĩa KH cũ không đổi.
- Khóa dữ liệu: db.sale, inbox.pages, hr.attendance, hr.schedule.
- Tiền tố API sở hữu: /api/sale.
- Phụ thuộc: shared/time.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 04: khôi phục file trong `/tmp/vitot-backend-dot04-checkpoint/`; không migration, Neon Sale giữ nguyên.
- Handler: `handlers.js`: trích GET /api/sale/version + GET /api/sale; handler ghi/Neon Sale còn legacy.

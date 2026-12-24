# Module Shopee (`shopee`)

- Thứ tự tách: đợt 06/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 06 Shopee). `domain.js`: shopeeCreds/bangkokParts/shiftDateKey/validScheduleTime/nextShopeeRunAt/normScopeId/isShopeeName/selectedScopeSnapshot + quyền khóa sp* trích nguyên văn/đúng giá trị cũ; cập nhật thủ công không kéo tự động 23:00, handler/snapshot còn legacy, không còn thư mục 14.
- Khóa dữ liệu: pos.shopee, pos.today, shopee.shop.
- Tiền tố API sở hữu: /api/shopee.
- Phụ thuộc: integrations/pos.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 06: khôi phục file trong `/tmp/vitot-backend-dot06-checkpoint/`, xóa `backend/modules/shopee/domain.js`; không xóa lịch sử Shopee cũ.
- Handler: `handlers.js`: handler thật 2 route trích nguyên văn từ legacy/root 24/12/2026, dependency tiêm, giữ nguyên API/database/giao diện/chức năng; helper dùng chung còn ở legacy/root làm dependency.

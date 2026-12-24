# Module MKT Ads (`mkt`)

- Thứ tự tách: đợt 05/13 (Backend Roadmap June chốt).
- Trạng thái: **extracted-domain** (Backend Roadmap đợt 05 MKT Ads). `domain.js`: inboxPageId trích nguyên văn + quyền khóa shared mktCampaigns/mktChannels/mktDaily/mktLeads đúng giá trị cũ; handler/Inbox/POS đọc còn legacy, chỉ đo/đề xuất không tự thao tác Ads, không còn thư mục 14.
- Khóa dữ liệu: inbox.pages, pos.today.
- Tiền tố API sở hữu: /api/mkt, /api/ads, /api/inbox.
- Phụ thuộc: integrations/pos.
- Quy tắc: không ghi dữ liệu module khác; trao đổi qua API/service dùng chung; giữ nguyên API/database/giao diện/chức năng khi trích handler.
- Rollback: đợt 05: khôi phục file trong `/tmp/vitot-backend-dot05-checkpoint/`, xóa `backend/modules/mkt/domain.js`; không chạm tài khoản quảng cáo.
- Handler: `handlers.js`: handler thật 7 route trích nguyên văn từ legacy/root 24/12/2026, dependency tiêm, giữ nguyên API/database/giao diện/chức năng; helper dùng chung còn ở legacy/root làm dependency.

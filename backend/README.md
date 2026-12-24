# Backend Modular Monolith — một Render server

```
backend/
  core/             khung vận hành 08:00-21:00 + scheduler Primary/secondary
  shared/           time/number/version/csv/text dùng chung
  integrations/pos/ trạng thái + contract Pancake POS (reader/writer legacy)
  modules/          đúng 13 module: index.js (descriptor) + domain.js
                    (logic thuần) + handlers.js (handler đã trích +
                    LEGACY_ENDPOINTS + ROUTES) + README.md
  api-gateway/      sổ đăng ký 13 module, routeOwner, loadHandlers,
                    dispatchHandlers (strangler)
  bootstrap/        nạp toàn bộ trong một tiến trình Render
  app-cu/           legacy handler còn lại, trích từng module một;
                    handler đã trích được gọi tại đúng vị trí dispatch cũ
```

13 module: Giám đốc, MKT Ads, Shopee, Quản trị & Tối ưu, Thu ngân,
Kế toán nội bộ, Kế toán tổng hợp, Vận đơn, Sale, HCNS, Kho, Ship, Admin.
Không module/thư mục thứ 14 (frontend cũng đúng 13 thư mục bộ phận).

Giữ nguyên API/database/giao diện/chức năng, không migration, chưa
push/deploy. Ship/Vận đơn giữ luồng hiện tại (chỉ trích đọc/telemetry).
Chi tiết/trạng thái từng module/rollback:
`docs/architecture/modular-monolith-handler-2026-12-24.md` và
`docs/backend-modular-monolith.md`.

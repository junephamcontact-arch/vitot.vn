# Backend Modular Monolith — một Render server

```
backend/
  core/             khung vận hành, hạ tầng lõi
  shared/           time/number/version/csv dùng chung
  integrations/pos/ trạng thái Pancake POS (reader/writer legacy trích dần)
  modules/          đúng 13 module nghiệp vụ, không module thứ 14
  api-gateway/      sổ đăng ký module + chủ sở hữu route (strangler)
  bootstrap/        nạp toàn bộ trong một tiến trình
  app-cu/           legacy handler còn lại, trích từng module một
```

Thứ tự tách dependency thấp trước: Giám đốc → MKT Ads → Shopee → Quản trị & Tối ưu → Thu ngân → Kế toán nội bộ → Kế toán tổng hợp → Vận đơn (đọc) → Sale → HCNS → Kho → Ship + Vận đơn (ghi) → Admin.

Đợt này giữ nguyên API/database/giao diện/chức năng, không migration, không push/deploy. Chi tiết/checkpoint/rollback: `docs/backend-modular-monolith.md`.

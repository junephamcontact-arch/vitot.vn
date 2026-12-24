# Checklist v2.221226.110 — Tách luồng Vận đơn/Ship, key POS chung

- [ ] Tất cả dùng chung 1 Key POS June đã cấu hình; Vận đơn gán ghi tên Ship lên POS bằng key chung, đọc lại kiểm chứng mới báo gán.
- [ ] Luồng Ship như v104–v106: reader hồ là Ship, Vận đơn không chen vào reader/snapshot hồ Ship.
- [ ] Vận đơn ở đường riêng `/api/vandon/pool` + `/api/vandon/assign`; gán lỗi hoàn claim ngay, đơn quay danh sách gán, không ẩn hồ Ship.
- [ ] Claim mồ côi Vận đơn gán (POS không có dòng Ship) tự hoàn như v109.
- [ ] Ship giữ/quét/Đã nhận/Hủy/Hoàn không đổi.

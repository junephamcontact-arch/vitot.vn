# Checklist v2.221226.111 — Hai luồng Vận đơn/Ship tách riêng, giữ đơn tức thì

- [ ] Luồng 1 Vận đơn: dùng Key POS chung ghi thông tin Ship lên POS, đọc lại kiểm chứng, đẩy đơn về Đơn của tôi đúng Ship để xác nhận; gán lỗi hoàn claim, đơn quay danh sách gán.
- [ ] Luồng 2 Ship: giữ/quét hiện Đơn của tôi ngay khi bấm, hồ chung mất đơn tức thì; máy chủ ghi thông tin Ship lên POS song song sổ Neon, lỗi dứt khoát hoàn thẻ về hồ chung.
- [ ] POS Đã gửi hàng (2) mới xác nhận Đã nhận lên POS; 8 Chờ đóng hàng, 9 Liên hệ Kho chuyển Đã gửi hàng.
- [ ] Ghi chú tên Ship đơn giản đứng riêng một dòng (vd "chiến") khớp duy nhất một Ship nhà thì vào Đơn của tôi đúng Ship đó; khớp nhiều/không khớp giữ luật ghi chú cũ.
- [ ] Vận đơn và Ship tách riêng luồng, key POS chung; reader hồ Ship không chen Vận đơn.
- [ ] Nghiệm thu máy thật: Ship giữ đơn tức thì như v104–v106, Vận đơn gán đơn thật POS hiện tên Ship.

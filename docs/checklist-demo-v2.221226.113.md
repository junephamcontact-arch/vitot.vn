# Checklist v2.221226.113 — Luồng Ship tức thì

- [ ] Ship lấy đơn POS tức thì ở Đơn chờ lấy (hồ 8/9, key chung reader v112).
- [ ] Giữ đơn/quét mã nhảy vào Đơn của tôi ngay, kể cả quét mã chưa có thẻ trong hồ; lỗi dứt khoát hoàn thẻ về hồ chung.
- [ ] Giữ/quét ghi trực tiếp thông tin Ship vào ghi chú nội bộ POS và đọc lại kiểm chứng; chưa ghi được thì hoàn claim, không ok giả.
- [ ] Ship thiếu key riêng vẫn giữ/quét/xác nhận bằng Key POS chung June đã cấu hình; có key riêng ưu tiên key riêng.
- [ ] POS Đã gửi hàng (2) mới xác nhận Đã nhận và chuyển trạng thái POS sang Đã nhận (3); POS 8 báo Chờ đóng hàng, POS 9 báo Liên hệ Kho chuyển Đã gửi hàng.
- [ ] Không động Vận đơn/chức năng khác.
- [ ] Nghiệm thu máy thật: giữ/quét đơn thật, POS hiện tên Ship, Kho chuyển Đã gửi hàng, Ship ấn Đã nhận POS chuyển Đã nhận.

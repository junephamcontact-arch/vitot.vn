# Checklist v2.221226.112 — Hồ Ship đọc bằng Key POS chung

- [ ] POS có đơn Đang đóng hàng/Chờ chuyển hàng partner rỗng thì app Ship hiện đủ ở Đơn chờ lấy, Vận đơn hiện đủ danh sách gán.
- [ ] Key POS chung June cấu hình ở đồng bộ POS là reader hồ chỉ-đọc; snapshot/probe/đọc bù đúng mã cùng key chung.
- [ ] Reader rỗng/lỗi vẫn fallback key Ship + key người xem trong cùng lượt.
- [ ] List mù rỗng vẫn probe dải mã từ mã đã biết gần nhất (nền RAM/đệm hồ/probe), không trống hồ im lặng.
- [ ] Không động luồng giữ/quét/gán/xác nhận, giao diện, lọc ghi chú hồ chung.
- [ ] Nghiệm thu máy thật: hồ Ship hiện 20 đơn chờ POS, giữ đơn tức thì, Vận đơn gán POS hiện tên Ship.

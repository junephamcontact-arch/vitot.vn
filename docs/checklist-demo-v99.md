# Checklist v1.201226.99 (local, chưa đẩy)

- [x] Đo truyền Neon reset mỗi ngày 00:00 Asia/Bangkok: `day_key` Bangkok, số Hôm nay chỉ tính ngày hiện tại, lưu bền `vitot_transfer_metrics` từng Neon qua deploy.
- [x] Panel ghi rõ reset 00:00 mỗi ngày, mốc cảnh báo 100 MB/ngày mỗi Neon.
- [x] Phiếu cân: cache máy chủ dùng chung 3,5 giây + single-flight theo revision; ghi cân xóa cache ngay.
- [x] Poll phiếu cân thích ứng: màn cân/Kho 4 giây, Sale màn khác 10 giây, Admin 20 giây.
- [x] Chính sách đăng kí lịch 15 giây khi tab hiện; thông báo 30 giây.
- [x] `/api/data?compact=1` bỏ `db.*.rows` trùng `rowsByTable`, client tự dựng lại.
- [x] Cache cột schema Neon 15 phút, không hỏi information_schema mỗi lượt tải.
- [ ] June/Admin mở Cài đặt → Kết nối & đồng bộ sau deploy để đọc số thật hôm nay từng Neon; phiên local không có quyền Admin live nên không bịa số.

# Checklist v2.221226.72 — Một đường xác nhận Ship duy nhất

June báo 23/12/2026: Ship không xác nhận đơn được. Sửa local, chưa push.

## Nguyên nhân chồng chéo đã gỡ

- Client chặn kết quả ba lớp theo trạng thái đệm: handler, fetch wrapper, record-now.
- Máy chủ chỉ tin đệm hồ/snapshot sổ, không đọc POS tươi lúc bấm nên POS 2 thật vẫn bị 409 chưa kiểm chứng.
- POS 2 bỏ qua cổng đã chụp ở client/máy chủ, trái đặc tả POS 2 + đã chụp.

## Một đường duy nhất

- [ ] Hồ chung không ghi chú → Vận đơn gán hố chờ hoặc Ship giữ/quét.
- [ ] Hố chờ/reserve chưa chụp: chỉ Chụp ảnh, kể cả POS Đã gửi hàng.
- [ ] Chụp xong ghi tên Ship lên POS bằng Key POS riêng; POS 8/9 chờ Kho, chưa mở kết quả.
- [ ] POS 2 + đã chụp (scan cầm hàng trực tiếp không qua ảnh): mở Đã nhận/Hủy/Hoàn/Hoàn 1 phần.
- [ ] Bấm kết quả: máy chủ đọc POS tươi một lượt bằng Key Ship riêng, ghi POS bằng đúng key đó, đọc lại kiểm chứng, app ghi sổ/ví/đối soát.
- [ ] Lỗi ngắn, mở nút thử lại; không hàng chờ, không cổng đệm client.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.72/harness.mjs`: xem báo cáo.
- `npm run check` + `npm run build`: xem báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

# Checklist v2.221226.116 — Ship đọc nhanh, giữ không nhả oan

- [x] Hồ Ship trả ngay nền RAM/lastGood; snapshot/probe chạy nền,
  delta lượt sau, không chặn payload đầu 8 giây.
- [x] Giữ/quét claim xong thành công ngay; ghi POS + kiểm chứng
  chạy nền thử lại 0/5/15/30 giây, không hoàn claim/nhả oan.
- [x] Đọc lại kiểm chứng bằng mọi key đã ghi (key chung + key
  riêng dự phòng + key đọc hồ).
- [x] Verified = có đúng dòng Ship của người giữ; dòng trống/
  dòng trạng thái cũ kèm theo không làm nhả oan.
- [x] Nhận diện ghi chú "anh hoàng" (bỏ xưng hô anh/chị/em/bạn)
  vào Đơn của tôi đúng Ship khớp duy nhất.
- [x] Không động Vận đơn/chức năng khác, không đổi giao diện.
- [x] Harness 10 PASS; `npm run check` 541 file/13 bộ phận;
  `npm run build` 200 lượt màn, 85 CSS + 456 JS.
- [ ] Nghiệm thu máy thật sau live: mở hồ nhanh, giữ/quét không
  chờ, POS hiện tên Ship, đơn "anh hoàng" vào đúng Hoàng.

File cần push: package.json, index.html, README.md,
backend/app-cu/server.js, src/config/app-config.js,
src/config/screen-registry.js, docs/cau-truc-man-route-quyen.md,
docs/checklist-demo-v2.221226.116.md.
Không đẩy dist/, không đẩy data/connections.enc.json.

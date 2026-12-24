# Checklist v2.221226.115 — Tách Ship thành thư mục riêng

- [x] `src/departments/ship/giao-dien/`: 7 màn Ship, mỗi màn một file
  (Đơn của tôi, Tiền của tôi, Ảnh bill, Thông báo, Tài khoản,
  Lỗi của tôi, Quy trình quy định) + CSS Ship chưa key chỉ xem.
- [x] `src/departments/ship/chuc-nang/`: mỗi chức năng một file
  (Key POS Ship, hồ POS 8/9/2 + giữ/quét/xác nhận, camera quét đơn,
  chỉ POS 2 mở kết quả, chưa key chỉ xem).
- [x] `src/departments/ship/README.md` mô tả cấu trúc.
- [x] Chỉ di chuyển file, giữ nguyên nội dung và thứ tự nạp như v114;
  không đổi giao diện, hành vi, luồng Ship/Vận đơn.
- [x] Máy chủ Ship vẫn trong `backend/app-cu/server.js` dùng chung,
  chưa tách đợt này để không động Vận đơn.
- [x] Harness 12 PASS; `npm run check` 541 file/13 bộ phận;
  `npm run build` 200 lượt màn, 85 CSS + 456 JS.
- [ ] Nghiệm thu máy thật sau live: Ship mở hồ, giữ/quét, Đã nhận.

File cần push: package.json, index.html, README.md,
src/config/app-config.js, src/config/screen-registry.js,
tools/build-static.mjs, tools/check-source.mjs,
docs/source-manifest.json, docs/screens.md,
docs/cau-truc-man-route-quyen.md, docs/checklist-demo-v2.221226.115.md,
toàn bộ src/departments/ship/, và xóa các file cũ đã di chuyển
(src/app/data/0412, 0415, 0444, 0445, 0446;
src/styles/layout/0075-ship-chua-key-chi-xem.css;
src/departments/ship/screens/*).
Không đẩy dist/, không đẩy data/connections.enc.json.

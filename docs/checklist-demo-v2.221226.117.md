# Checklist v2.221226.117 — Module Ship đồng bộ POS

Theo Hiến chương: chỉ module Ship + đường POS dùng chung,
không động module khác, giữ lọc ghi chú hồ chung, tên tab
hiện tại (Đơn chờ lấy/Đơn của tôi), poll hiện tại, không webhook.
Chốt June giữ nguyên: Ship chỉ ấn Đã nhận khi POS Đã gửi hàng.

- [x] Hàng đợi đồng bộ bền Neon Ship `ship_pos_sync_queue`:
  idempotency theo lệnh, CHỜ ĐỒNG BỘ, thử lại giãn dần,
  sống qua restart, xung đột không ghi đè + báo Admin.
- [x] Giữ/quét ghi dòng Ship kèm phương thức GIỮ/QUÉT + giờ
  vào ghi chú nội bộ POS, đọc lại kiểm chứng.
- [x] Đã nhận lỗi POS/chưa verified vào hàng đợi bền;
  phí chỉ ghi sau khi POS Đã nhận thật.
- [x] Đối soát nền POS–App báo Admin (audit + thông báo),
  không tự sửa dữ liệu POS.
- [x] Retention 48 giờ từ lúc App nhận lần đầu; giữ ngoại lệ
  chưa đối soát/chưa đồng bộ/đang giữ; tombstone chống lặp.
- [ ] Nghiệm thu máy thật sau live: giữ/quét, POS hiện tên
  Ship kèm GIỮ/QUÉT + giờ, Đã gửi hàng → Đã nhận, mất mạng
  CHỜ ĐỒNG BỘ rồi tự đồng bộ, panel Neon.

File cần push: package.json, index.html, README.md,
backend/app-cu/server.js, src/config/app-config.js,
src/config/screen-registry.js, docs/cau-truc-man-route-quyen.md,
docs/checklist-demo-v2.221226.117.md.
Không đẩy dist/, không đẩy data/connections.enc.json.
Rollback: commit v2.221226.116 trước đó trên GitHub.

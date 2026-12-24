# Checklist v2.221226.119 — Ship lưu trực tiếp trên app, không động Neon

June 15:23 ngày 24/12/2026: "Lưu trực tiếp trên app mà không
động gì đến Neon như đã trao đổi." Theo Hiến chương: chỉ dữ
liệu module Ship; không động module khác, không đổi giao diện,
không xóa dữ liệu Neon cũ.

Hiện trạng trước v119: claim bảng ship_claims, sổ/ví
ship_order_history, hàng đợi bền ship_pos_sync_queue (v117),
nộp COD ship_cod_deposits, deliveries/routes, metadata ảnh
ship_bill_photos, đối soát ship_stats_orders, probe/metrics/
nạp gương Neon Ship lúc khởi động.

Phương án: một kho RAM shipLocal119 trong tiến trình nhà
chính (claim nguyên tử kiểm tra+ghi đồng bộ, sổ lịch sử,
hàng đợi đồng bộ idempotency CHỜ ĐỒNG BỘ thử lại giãn dần,
nộp COD, deliveries, metadata ảnh, stats đối soát), bản
local trên máy Ship (ví 48 giờ, ảnh IndexedDB 3 ngày, xin
navigator.storage.persist), POS là nguồn gốc khôi phục claim
từ ghi chú "Ship: tên - SĐT · GIỮ/QUÉT giờ" + trạng thái.
Retention 48 giờ từ lúc nhận lần đầu; giữ ngoại lệ đang giữ/
chưa đồng bộ/xung đột; ví giao diện Hôm nay/Hôm qua giữ nguyên.

- [x] Giữ/quét/gán/hủy giữ: claim RAM, hồ chung mất đơn,
  ghi thông tin Ship POS qua hàng đợi RAM, không Neon.
- [x] Đã nhận chỉ khi POS Đã gửi hàng, ghi POS trực tiếp,
  chỉ Đã nhận ghi partner_fee; Hủy/Hoàn/Hoàn 1 phần như cũ.
- [x] Ví Hôm nay/Hôm qua + nộp COD + đối soát Vận đơn/Admin
  đọc sổ/stats RAM; ví local máy Ship giữ đủ 48 giờ.
- [x] Ảnh Ship trên máy 3 ngày; metadata server RAM;
  endpoint tải ảnh cũ vẫn 410, không xóa Drive/Neon cũ.
- [x] Probe/metrics/nạp gương/import/chuyển nguồn Neon Ship
  đã khóa; panel Neon Ship không còn truy vấn vận hành.
- [x] Bảng Neon Ship cũ giữ nguyên, không đọc/ghi/xóa.
- [x] Harness 17/17, npm run check đạt, npm run build đạt
  (13 bộ phận, 200 lượt màn).
- [ ] Nghiệm thu máy thật sau live: giữ/quét tức thì, POS
  hiện tên Ship + GIỮ/QUÉT giờ, Vận đơn gán, Đã nhận ở POS
  Đã gửi hàng, ví/COD 2 ngày, hai Ship giữ cùng đơn một
  người thắng, mất mạng CHỜ ĐỒNG BỘ rồi tự đồng bộ, restart
  app claim khôi phục từ ghi chú POS, PC/Mobile.

Giới hạn nói thẳng: RAM mất khi restart/deploy — claim khôi
phục từ ghi chú/trạng thái POS, ví còn bản local trên máy
Ship; sổ RAM/stats chỉ cửa sổ 48 giờ nên màn tổng hợp tháng/
7 ngày chỉ có dữ liệu trong cửa sổ đó. Chỉ một nhà primary
ghi; nhà phụ secondary không phân xử claim.

File cần push: package.json, index.html, README.md,
backend/app-cu/server.js, src/config/app-config.js,
src/config/screen-registry.js, docs/cau-truc-man-route-quyen.md,
docs/checklist-demo-v2.221226.119.md,
src/departments/ship/README.md,
src/departments/ship/chuc-nang/0415-ho-ship-pos-8-9.js,
src/app/data/0426-noi-neon-drive-that-sale-kho-ship.js.
Không đẩy dist/, không đẩy data/connections.enc.json.
Rollback: commit v2.221226.118 trước đó trên GitHub; dữ liệu
Neon cũ còn nguyên nên rollback đọc lại được sổ cũ.

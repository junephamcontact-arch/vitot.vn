# Checklist v2.221226.118 — Claim Ship trả ngay, hết timeout 20 giây

Theo Hiến chương: chỉ module Ship, không động module khác,
giữ nguyên luồng đã chốt (giữ/quét vào Đơn của tôi, ghi POS
qua hàng đợi bền v117, chỉ POS Đã gửi hàng mới ấn Đã nhận).

Nguyên nhân đơn 252796 timeout 20 giây sau v117: claim chờ
tuần tự tra sổ kết quả Neon (query_timeout 20 giây) + đọc
POS khi chưa có thẻ RAM (MCP trần 10 giây/lượt) + insert
claim Neon, client cắt chờ ở 20 giây và hoàn thẻ lạc quan.

- [x] Thẻ hồ đã có trong RAM (nền dùng chung/đệm hồ) dùng
  ngay cho claim, không chờ đọc POS.
- [x] Tra sổ kết quả: tombstone RAM thắng ngay, Neon chỉ
  chờ 600ms; tra muộn có kết quả tự dọn claim.
- [x] Chưa có thẻ RAM: đọc POS tối đa 4 giây, quá trần báo
  lỗi nhanh "Chưa giữ được, thử lại", không chờ 20 giây.
- [x] Insert claim nguyên tử chỉ chờ 2,5 giây; Neon chậm
  thì gương RAM giữ claim ngay, insert tiếp tục nền + thử
  lại một lần, Ship khác thắng ở Neon thì gương tự sửa.
- [x] Lưu claim cũ/quét lại, dọn đơn hủy, sổ phụ chuyển
  nền, không chặn đáp claim.
- [x] Client claim cắt chờ 10 giây thay vì 20 giây.
- [x] Hàng đợi đồng bộ bền v117, lọc ghi chú hồ chung,
  tên tab, poll giữ nguyên; không webhook.
- [ ] Nghiệm thu máy thật sau live: giữ đơn từ hồ trả ngay
  không timeout, quét đơn chưa có thẻ, POS hiện tên Ship
  kèm GIỮ/QUÉT + giờ, hai Ship giữ cùng đơn một người thắng.

File cần push: package.json, index.html, README.md,
backend/app-cu/server.js, src/config/app-config.js,
src/config/screen-registry.js, docs/cau-truc-man-route-quyen.md,
docs/checklist-demo-v2.221226.118.md,
src/departments/ship/chuc-nang/0415-ho-ship-pos-8-9.js.
Không đẩy dist/, không đẩy data/connections.enc.json.
Rollback: commit v2.221226.117 trước đó trên GitHub.

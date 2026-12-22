# CHECKLIST v2.221226.22 — Delta hồ Ship + phiếu cân, giãn fetchKey, bỏ SELECT * nóng (22/12/2026)

Dựng local, chưa push/deploy, không ghi POS/Neon thật. Khóa giao diện demo; giữ nguyên nghiệp vụ Ship v18–v21 (ghi thẳng POS bỏ hàng chờ, hủy giữ 8/9/2, lọc ghi chú tên Ship/SĐT ship ngoài, quét mã nhanh, một thao tác một lệnh), khung 08:00–21:00, cập nhật nền im lặng. Định dạng thẻ hồ Ship/phiếu cân không đổi.

## Cấu trúc cũ → mới

| Đường | Cũ (v21) | Mới (v22) |
|---|---|---|
| Hồ Ship `GET /api/ship-pos/orders` | Mỗi lượt fresh trả toàn bộ `packing/waiting/mine/exceptions`; client dựng lại toàn danh sách, sig chống render thừa; SSE + fresh gộp 4s | Máy chủ giữ snapshot hash từng thẻ trong RAM theo viewer+shop (hết hạn 10 phút, tối đa 4 snapshot/viewer, tối đa 200 viewer), trả `poolRev` mọi lượt. Client đã có bản đầy đủ gửi `since=<poolRev>` → máy chủ trả delta `upsert/remove` theo từng danh sách (+ `order` chỉ khi thứ tự đổi) cùng `counts/autoReleased/stale/viewer` đầy đủ, không gửi mảng đầy đủ. Rev lệch/không còn snapshot/lần đầu/`fresh=2` tay bấm → đầy đủ như cũ. Client 0415 gộp delta vào bản đầy đủ cuối (đúng tài khoản), kiểm `counts`, rồi `apply` như cũ giữ cuộn/thẻ; delta lỗi → bỏ rev, lượt sau tải đầy đủ |
| Phiếu cân `GET /api/weigh` | Rev unchanged trả vài chục byte + cache 3,5s single-flight + cột tối thiểu LIMIT 200/1000; rev đổi là trả toàn danh sách 7 ngày cho mọi máy poll | Tương tự theo id phiếu: client gửi kèm `rev` hiện tại + `weighSince` token; rev đổi trả delta `upsert/remove` requests + `counts/cfg/speaker/unackedCount` đầy đủ; unchanged giữ nguyên; lần đầu/token lệch → đầy đủ. Client 0404 gộp vào danh sách cuối rồi `mapWeigh` như cũ; delta lỗi → bỏ token + rev, lượt sau tải đầy đủ. Không chuyển bảng cân, không đổi Neon |
| Kiểm Key Ship 0446 `fetchKey` | Gọi mạng kiểm key mỗi 30s bất kể đã có key | Đã biết có key giãn 30s→120s; chưa có key/chưa rõ giữ 30s để Admin cài key xong nút mở sớm. Vẫn kiểm ngay khi vào màn Ship, `visibilitychange`, `focus` |
| `shipHistBackfill` | `SELECT * FROM ship_stats_orders` toàn bảng lịch sử | Chỉ `shop_id, pos_order_id, cod, shipping_fee, partner_fee, status` (đúng cột dùng) |
| `GET /api/admin/orders` nguồn B | `SELECT * FROM ship_order_history` theo ngày | Chỉ `pos_order_id, claimed_at, ship_confirmed_at, vandon_confirmed_at, ended_at, unclaimed_at, pos_status, pos_status_name, ship_name, customer_name, customer_phone, address, cod` (gồm cột `shipHistIsFailed` đọc: `pos_status`) |
| Kiểm chứng `error_catalog` | `SELECT * FROM error_catalog` | Chỉ 7 cột map: `code, name, group_name, note, fine_amount, level, dept_scope` |

Rev là hash nội dung ổn định (cùng nội dung cùng rev, nhiều máy dùng chung snapshot); snapshot chỉ ở RAM, không ghi POS/Neon, không thêm bảng.

## Đo payload + request/phút (harness `~/workspace/kiem-tra-vitot-vn-v22/harness.cjs`, ALL PASS 39)

| Đường | Trước | Sau |
|---|---|---|
| Hồ Ship 100 đơn đổi 1 thẻ | 47.816 B/lượt fresh | 924 B delta (giảm 98,1%) |
| Phiếu cân 50 phiếu đổi 1 | 41.264 B/lượt rev đổi | 1.063 B delta (giảm 97,4%) |
| Hồ Ship request/phút/máy | SSE + fresh gộp 4s (tối đa 15 fresh/phút khi đổi liên tục) + poll an toàn 5 phút (0,2/phút) | Không đổi số request; payload mỗi fresh giảm như trên. `fresh=2` tay bấm vẫn đầy đủ |
| Phiếu cân request/phút/máy | Kho 30s / Sale 60s khi SSE (2 / 1 request/phút), unchanged vài chục byte | Không đổi số request; lượt rev đổi giảm payload như trên |
| `fetchKey` request/phút/máy Ship | 2 (mỗi 30s) | 0,5 khi đã có key (mỗi 120s); 2 khi chưa có key; kiểm ngay khi vào màn/visibility/focus |

Harness cũng chứng minh: gộp delta ra đúng danh sách (4 list hồ Ship, phiếu cân), xóa thẻ/phiếu `remove` đúng id, thêm thẻ + đổi thứ tự Đơn của tôi gộp đúng, rev/token lệch và viewer khác → fallback đầy đủ, 3 `SELECT *` nóng đã hết, version đủ 5 chỗ. Hồi quy: harness client v18 ALL PASS; harness v19 ALL PASS 20; v20 ALL PASS 20 + pool ALL PASS 12; v21 ALL PASS 14. `npm run check` đạt 525 file/13 bộ phận; `npm run build` đạt 200 lượt màn. Chưa đo máy thật/camera thật — chờ June nghiệm thu.

## Điểm còn nghẽn chưa sửa + lý do

- Snapshot delta ở RAM từng tiến trình: máy chủ khởi động lại hoặc client quá 10 phút không poll thì lượt đầu đầy đủ một lần (đúng thiết kế fallback), không mất dữ liệu.
- `SELECT *` còn ở các đường theo khóa chính/`id` có giới hạn rõ (đọc 1 dòng lịch sử Ship); chưa chứng minh là điểm nghẽn đo được nên không refactor lan.
- Payload delta vẫn kèm `poolDiag`/`counts` đầy đủ để Admin chẩn đoán hồ; phần này nhỏ so với mảng thẻ đã cắt.

## Phiếu cân và Neon Kho — hiện trạng + lộ trình sau cắt chuyển tối 22/12

Theo code hiện tại bảng cân **đã ở Neon Kho**: `weigh_requests/weigh_lines/weigh_events` nằm trong nhóm bảng `kho` của backend, `weighListRows` đọc từ đó; v22 không chuyển bảng, không đổi Neon. Việc còn lại sau cắt chuyển Kho/Nhân viên-2 tối 22/12 là **xác minh phiếu cân chạy trên Neon Kho mới và không kéo chéo** sang Neon khác (panel truyền từng Neon + màn Kho/Sale thấy phiếu), không phải chuyển bảng lại.

Lộ trình nếu sau này vẫn phải chuyển/dọn dữ liệu cân (chỉ làm khi đủ điều kiện): cắt Kho/Nhân viên-2 xong + đối chiếu khớp + ngoài giờ vận hành + sao chép theo lô có checksum + ghi kép ngắn + giữ bản cũ chỉ đọc 7 ngày + June duyệt dọn bản cũ. Thiếu một điều kiện thì không chuyển.

## June nghiệm thu máy thật

1. Ship mở hồ, chờ đơn mới/đơn đổi trạng thái: thẻ cập nhật như cũ, không nhảy cuộn, Đơn của tôi giữ thứ tự chuyến.
2. Bấm Làm mới tay: hồ tải đầy đủ, số thẻ đúng POS.
3. Hủy giữ ở 8/9/2, giữ đơn, Đã nhận/Hủy/Hoàn: đúng nghiệp vụ v18–v21, một thao tác một lệnh.
4. Sale tạo phiếu cân, Kho cân xong: hai máy thấy đổi gần như ngay, loa nhắc đúng, không mất phiếu.
5. Ship đã có key để app mở 5 phút: nút vẫn mở; Admin gỡ/cài key thì vào lại màn hoặc chuyển tab là nút khóa/mở đúng; Ship chưa key vẫn mở nút sớm sau khi Admin cài.
6. Đã live ≠ đã nghiệm thu; June xác nhận trên máy thật mới đóng.

## File cần đẩy

- `backend/app-cu/server.js`
- `src/app/data/0415-ho-ship-pos-8-9.js`, `src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js`, `src/app/data/0446-ship-chua-key-chi-xem.js`
- `package.json`, `src/config/app-config.js`, `index.html`, `README.md`, `docs/cau-truc-man-route-quyen.md`, `docs/checklist-demo-v2.221226.22.md`
- `src/config/screen-registry.js` chỉ đẩy nếu khác bản GitHub. Không đẩy `dist/`.

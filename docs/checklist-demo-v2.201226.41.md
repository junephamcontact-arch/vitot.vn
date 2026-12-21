# CHECKLIST v2.201226.41 — ĐO TRUYỀN POS → APP (LOCAL, CHƯA ĐẨY)

Ngày đo: 21/12/2026 khoảng 08:19–08:25 Asia/Bangkok. Chỉ đọc POS,
không tạo/sửa/hủy đơn. June chưa nghiệm thu máy thật.

## Số đo thật POS API (5 mẫu, cùng phiên MCP, shop VITOT FOOD)
- Khởi tạo phiên MCP: 2,013 giây (app tái dùng phiên, không trả mỗi poll).
- Hồ trạng thái 8/9, 32 đơn, 5.136 byte: trung bình 1,220 giây;
  chậm nhất 1,495 giây.
- Trạng thái gần đây 2/3/5/15/6/16 trong 48 giờ, 3 trang tuần tự,
  300/421 đơn, 45.454 byte: trung bình 4,690 giây; chậm nhất 5,314 giây.
- Snapshot cũ song song hai danh sách vẫn bị danh sách gần đây chặn:
  trung bình 4,690 giây; chậm nhất 5,314 giây.
- Sau sửa, trạng thái gần đây chỉ 100 đơn mới nhất: trung bình
  1,403 giây; chậm nhất 1,494 giây. Snapshot song song đo lại:
  trung bình 1,403 giây; chậm nhất 1,494 giây.
- Hồ thẻ đầy đủ trạng thái 8, 32 đơn, 235.500 byte: trung bình
  2,088 giây; chậm nhất 2,343 giây. Trạng thái 9 lúc đo 0 đơn:
  trung bình 0,985 giây; chậm nhất 1,119 giây. Hai trạng thái song
  song bị trạng thái 8 chặn: trung bình 2,088 giây.

## Máy chủ → điện thoại
- Từ VM đo `vitot.onrender.com/healthz` 10 mẫu: TTFB trung bình
  0,584 giây, chậm nhất 1,400 giây; tổng trung bình 0,612 giây.
  Đây không phải số đo trên điện thoại/mạng của Ship.
- SSE là kết nối mở sẵn; frame delta nhỏ được ghi ngay sau snapshot.
  Không có phiên Ship/Admin nên không đo trực tiếp frame SSE thật.
- Điện thoại cũ chờ thêm 600ms trước khi nạp hồ đầy đủ; v41 còn 150ms.

## Ước tính đầu-cuối khi chưa webhook
- Trước sửa: chờ poll trung bình 5 giây + snapshot 4,690 + SSE/mạng
  + 0,600 + hồ đầy đủ 2,088 = khoảng 12,4 giây trung bình; trường
  hợp vừa lỡ poll và mẫu chậm khoảng 17,4 giây, chưa gồm Neon/bù chi tiết.
- Sau sửa local: chờ poll trung bình 2,5 giây + snapshot 1,403 +
  SSE/mạng + 0,150 + hồ đầy đủ 2,088 = khoảng 6,1 giây trung bình;
  vừa lỡ poll + mẫu chậm khoảng 8,9 giây, chưa gồm Neon/bù chi tiết.
- Nếu webhook Pancake đã bật và hoạt động: burst 0,500 + SSE/mạng +
  0,150 + hồ đầy đủ 2,088 = khoảng 2,7 giây sau khi POS gửi webhook.
  Chưa xác minh webhook thật đang bật vì cần phiên Admin/POS.

## Đã sửa local
- Poll status-only dùng chung 10 giây → 5 giây khi chưa webhook;
  jitter 750ms → 250ms. Webhook hoạt động vẫn poll dự phòng 60 giây.
- Trạng thái gần đây 3 trang/300 dòng → 100 dòng mới nhất; đơn đang
  giữ thiếu trong trang vẫn get status-only riêng.
- Phân trang status-only còn lại kéo song song thay vì tuần tự.
- Điện thoại nhận delta nạp hồ đầy đủ sau 150ms thay vì 600ms.

## Kiểm chứng
- `npm run check`: đạt 509 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 72 CSS + 438 JS.
- Healthz local đúng v2.201226.41, legacyReady=true, legacyError="".
- Chưa đẩy GitHub, chưa deploy, chưa nghiệm thu điện thoại thật.

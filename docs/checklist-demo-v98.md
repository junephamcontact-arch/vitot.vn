# Checklist v1.201226.98 (local, chưa đẩy)

## Lịch nhân viên đăng kí xong load lại về cũ (June 10:04 20/12/2026)
- Gốc 1: bấm ngày/ca trên lịch (0351/0292/0140) chỉ đổi state
  trình duyệt + toast, không qua handleAct nên snapshot 0394
  không hề lưu. pushActivity cũng không lưu.
- Gốc 2: snapshot dùng chung là một bản ghi toàn cục; lượt lưu
  của người/màn khác với state cũ ghi đè toàn bộ khóa lịch.
- Gốc 3: snapshot quá trần bị cắt khóa lịch lớn nhất; map lịch
  bị trần 300 ô trong clean() hai phía.
- Gốc 4: bản ghi workflow.schedule chỉ áp khi hr.schedule
  rỗng, nên nguồn cũ/snapshot thắng lịch vừa đăng kí.

## Đã sửa
- Lớp 0424: sau mỗi đăng kí trực tiếp trên lịch, đăng kí
  nhanh tháng, ngày mai, Admin sửa ô — ghi bản ghi riêng
  `schedule-register` (entries) + lưu snapshot ngay, không
  chờ debounce. Lỗi lưu báo rõ, không báo thành công giả.
- Server schedule-register: nhân viên chỉ ghi cho chính mình,
  Admin-like sửa hộ mọi nhân sự, khóa lịch chặn nhân viên ở
  server; upsert theo tên+ngày; chờ ghi bền Neon
  (connSaveAndWait) mới đáp thành công, lỗi bền đáp 503.
- Server record-upsert: khóa lịch trong snapshot gộp từng ô
  với giá trị máy chủ, ô vắng mặt giữ nguyên; cắt payload
  không còn xóa khóa lịch.
- Client 0394: bản ghi schedule-register áp sau snapshot,
  thắng đúng ô (kể cả xóa giờ ngày Off); clean() map lịch
  trần 3000 ô; cắt snapshot không xóa khóa lịch;
  vitotPersistSnapshot lưu ngay khi lớp lịch gọi.

## Kiểm thử local
- Mock 0424: bấm ca Off 21/12/2026 của Hà Thị Kim gọi đúng
  schedule-register entries + snapshot immediate; mô phỏng
  snapshot cũ thiếu ô vẫn giữ lịch đã đăng kí. PASS.
- npm run check đạt 488 file; npm run build đạt 200 lượt
  màn, 54 CSS + 419 JS; healthz local v1.201226.98,
  schedule-register chưa đăng nhập đáp 401.
- Chưa đẩy GitHub/deploy; June nghiệm thu máy thật: nhân
  viên đăng kí một ngày, tải lại trang, lịch vẫn giữ; Admin
  sửa ô lịch nhân sự khác, tải lại vẫn giữ.

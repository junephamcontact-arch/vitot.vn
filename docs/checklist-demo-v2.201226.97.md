# Checklist v2.201226.97 — khung vận hành 08:00–21:00, hủy Shopee tự động, chống nháy

## Khung giờ June chốt 21/12/2026
- App chỉ vận hành nền 08:00–21:00 hằng ngày Asia/Bangkok; 08:00 đánh thức, sau 21:00 dừng, không giữ ấm/kéo dữ liệu nền.
- Ngoài khung: server/backend không chạy lịch Neon/POS/Shopee, probe DB, đo truyền, SSE heartbeat, POS sync, conn-auto, archive/retention, xóa ảnh bill, hàng chờ POS, ghi chú Ship.
- Ngoài khung: client dừng poll cân/thông báo/loa, hồ Ship, SSE realtime + fallback, presence, health, lịch đăng ký, giám sát Ship, chấm công đội, ví/ảnh bill, hàng chờ kết quả Ship, Key POS, hồ sơ/cài đặt tự nạp.
- Người dùng chủ động mở app/thao tác ngoài khung vẫn vào được và gọi đúng dữ liệu của thao tác đó; không tự kéo nền thừa.
- 08:00 các tick trong khung chạy lại; hàng chờ POS/ghi chú Ship còn tồn được quét bù ở tick đầu trong khung, không bắn trùng ngoài khung.

## Shopee
- Hủy/khóa kéo Shopee tự động 23:00 theo lệnh June: bỏ timer kiểm lịch 30 giây, cấu hình cũ đang bật cũng bị ép tắt, API sửa lịch cũ không bật lại được.
- Giữ nút Cập nhật ngay thủ công, dữ liệu/lịch sử Shopee cũ không bị xóa.

## Chống nháy
- Nguyên nhân đo được: HTML nội dung giống hệt đã bị bỏ qua, nhưng renderNav + lớp tùy chỉnh menu/thẻ/chữ vẫn ghi lại thuộc tính, sắp xếp lại tabbar và trang trí lại toàn màn mỗi lượt poll; banner cân so innerHTML đã serialize nên ghi DOM lại dù chữ không đổi.
- Sửa gốc: nội dung giống hệt thì 0 render và bỏ qua trang trí sau render; ghi text/thuộc tính chỉ khi giá trị đổi; tabbar/menu/thẻ chỉ sắp xếp lại khi thứ tự thật sự đổi; banner so chuỗi nguồn; thẻ/dòng cân có data-key ổn định cho morph DOM; không set/clear min-height khi render giống hệt.
- Loa cân 5 giây vẫn chỉ đọc local trong khung giờ, không gọi Neon/POS, không tự render; banner không animate lặp.
- Giữ cuộn/focus theo cơ chế morph/preserve hiện có; chỉ node/text thay đổi mới cập nhật.

## Kiểm chứng local
- Giờ biên Asia/Bangkok: 07:59 ngoài, 08:00 trong, 20:59 trong, 21:00 ngoài.
- Harness 30 giây, Mobile 390, dữ liệu cân không đổi (trừ mốc phút “đã chờ”):
  - Phiếu cân: mutation 561 → 129; render thật 1 (đổi mốc phút) cả trước/sau; 2 lượt giống hệt bị bỏ qua; loa đọc 6 lần/30 giây; 0 lỗi JS, không tràn ngang.
  - Trang chủ Kho: mutation 479 → 20; render thật 0 cả trước/sau (3 lượt giống hệt bị bỏ qua); 0 lỗi JS, không tràn ngang.
- `npm run check` đạt: 521 file, registry 13 bộ phận.
- `npm run build` đạt: registry 200 lượt màn, 76 CSS + 444 JS.
- Chưa push/deploy trong nhiệm vụ này; June chưa nghiệm thu máy thật.

# Checklist v2.221226.56 — Nhân viên đang online hiện đủ ở Admin-HCNS

June báo 23/12/2026 nhân viên đang online không thấy hiện ở Admin-HCNS. Chưa push.

## Nguyên nhân gốc

- Màn **Nhân viên đang làm** trước đây chỉ dựa heartbeat giữ trong RAM lớp ngoài, TTL 75 giây; tab ẩn (v40 dừng heartbeat), Mobile đóng băng timer, hoặc máy chủ vừa khởi động lại là nhân viên biến mất khỏi danh sách dù phiên đăng nhập Neon Nhân viên còn hạn và đang làm việc thật.
- Chip lọc bộ phận không khớp khóa thật: Kế toán tổng hợp (`ketoan-th`) và Giám đốc (`giamdoc`) bị lọc mất khi chọn chip.
- Màn mở giãn kéo 25 giây khi realtime nối nên người vừa vào hiện chậm; lượt nạp Cài đặt về muộn có thể ghi đè danh sách online tươi hơn; bia mộ snapshot nhân sự đã xóa có thể ẩn oan người trùng tên/bộ phận đang online.

## Đã sửa

- Backend thêm endpoint nội bộ `POST /api/internal/presence-sessions` (secret nội bộ + loopback, không token/PIN): trả phiên còn hạn, nhân viên active, hoạt động trong hạn tự đăng xuất (tắt tự đăng xuất thì cửa sổ online 30 phút). Đọc Map phiên đã nạp từ Neon Nhân viên, không truy vấn Neon mỗi lượt xem.
- Lớp ngoài gộp heartbeat + phiên thật: heartbeat thắng màn/đang làm, phiên thật cứu người tab ẩn/Mobile/restart; trùng người một dòng, mốc hoạt động mới nhất, số phiên lấy max. Đệm 10 giây + single-flight; backend lỗi vẫn hiện heartbeat, không trắng màn.
- Quyền xem giữ nguyên: chỉ Admin/Giám đốc/HCNS (Admin-HCNS), người thường 403.
- Client: chip lọc khớp `ketoan-th`→Kế toán, `giamdoc`→Admin; màn đang mở kéo tối đa 8 giây/lượt; ẩn tab báo dấu cuối một lượt; mốc "hoạt động x phút trước" tự cập nhật; nạp Cài đặt về muộn không ghi đè màn online; snapshot nhân sự đã xóa không ẩn người đang online.
- Không đổi giao diện demo, không thêm menu/panel, không kéo POS/Neon thêm.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.56/harness.mjs`: **20 PASS, 0 FAIL** (endpoint nội bộ, hạn phiên/hoạt động, gộp trùng người, tab ẩn chỉ có phiên thật vẫn hiện, restart heartbeat trống vẫn đủ, lọc bộ phận, nhịp 8s, race Cài đặt, bia mộ snapshot, PC/Mobile cùng đường heartbeat).
- `npm run check`: đạt 541 file, registry 13 bộ phận.
- `npm run build`: đạt 13 bộ phận, 200 lượt màn, 85 CSS + 456 JS.
- Chưa push/deploy, chưa nghiệm thu máy thật/Neon thật.

## June nghiệm thu sau khi bản lên

1. Admin → HCNS → Nhân viên đang làm: nhân viên đang đăng nhập hiện đủ, kể cả người vừa ẩn tab/chuyển app Mobile trong hạn hoạt động.
2. Chọn chip từng bộ phận (gồm Kế toán, Admin): người thuộc bộ phận đó không bị mất.
3. Nhân viên đăng nhập mới hiện trong tối đa khoảng 8 giây khi màn đang mở; đăng xuất/hết hạn hoạt động thì rời danh sách.

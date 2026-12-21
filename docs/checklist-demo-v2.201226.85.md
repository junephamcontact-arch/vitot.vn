# Checklist v2.201226.85 — realtime delta, không nháy, không ẩn hiện

Ngày: 21/12/2026

## Rà toàn app
- Lõi vẽ màn: một số/thẻ đổi từng thay toàn bộ DOM #content.
- Realtime: delta bộ phận khác vẫn chạy hook, hook chặn muộn sau khi đã gọi API.
- Polling Ship/Kho/Sale/Admin đã có cổng màn/tab ẩn/realtime; đệm dataset đã sửa ở v84.

## Đã sửa
- Vẽ nền cùng màn dùng morph DOM: subtree giống hệt giữ nguyên, dòng/thẻ khớp khóa ổn định, chỉ chữ/thuộc tính đổi mới thay, giữ ô đang nhập và trạng thái mở/đóng, nút lớp phụ chèn sau vẽ không bị gỡ/chèn lại.
- Dữ liệu cũ giữ nguyên khi tải nền; danh sách không bị xóa chờ tải; HTML giống hệt bỏ qua vẽ như cũ.
- Realtime delta chỉ vào hàng chờ khi liên quan bộ phận/màn hiện tại; delta chéo bộ phận bị bỏ trước khi gọi API, đếm ở `window.__vtRealtimeDiag.skipped`.
- SSE vẫn theo scope, gộp 300ms, tab ẩn xếp hàng, đứt nối poll dự phòng giãn dần chỉ scope liên quan.

## Kiểm thử local PC + Mobile
- Ship/Kho/Sale/Admin ở 1440px và 390px: 8/8 mở màn, 0 lỗi JS, 0 tràn ngang.
- Vẽ lại nền dữ liệu giống hệt: morph không chạy thêm, nút DOM đầu tiên giữ nguyên.
- Morph đổi một chữ: chữ mới hiện, nút DOM còn lại giữ nguyên danh tính.
- Báo cáo: `~/workspace/kiem-tra-vitot-vn-v2.201226.85/report.json` + ảnh từng bộ phận PC/Mobile.

## Neon trước/sau
- Trước: panel 16:45 21/12/2026 Sale 971,5MB, Kho 718MB, Ship 1,14GB, Nhân viên 820,3MB.
- v84 cắt nguồn kéo thừa, v85 cắt delta chéo bộ phận. Số sau thật chờ June chụp panel sau ít nhất 1 giờ/sáng hôm sau, chưa kết luận đạt 100MB/ngày mỗi Neon.

## Nghiệm thu máy thật
- Ship/Kho/Sale/Admin mở màn, để yên 2 phút: không nháy, danh sách không ẩn hiện.
- Bộ phận khác thao tác: màn hiện tại không giật/không tải lại.
- Đúng bộ phận có dữ liệu mới: chỉ dòng/thẻ liên quan đổi, cuộn và ô đang nhập giữ nguyên.

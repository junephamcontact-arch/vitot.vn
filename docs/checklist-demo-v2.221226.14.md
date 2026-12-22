# Checklist v2.221226.14 — Hộp xác nhận sao chép Neon Kho trong trang

Kiểm kê Neon Kho thật đã chạy: nguồn 5.709 dòng, đích 0. Bấm Sao chép bị hộp xác nhận native trình duyệt tự hủy nên chưa chép được.

## Nguyên nhân gốc
- Nút Sao chép trong `src/app/data/0407-do-truyen-neon-100mb.js` dùng `window.confirm()` native; hộp native bị trình duyệt tự hủy (không bấm được) nên luồng dừng trước khi gọi API, đích vẫn 0 dòng.
- Rà toàn app: đây là chỗ duy nhất dùng `confirm()` native cho migration. `confirm()` trong `0426` là hàm cục bộ xác nhận lấy hàng cân, không phải hộp native. Hai nút Kiểm kê/Đối chiếu không dùng xác nhận.

## Đã sửa
1. `0407`: tách `run(mode)` gọi `/api/admin/migrate-kho`; bấm Sao chép mở hộp xác nhận trong trang bằng modal dùng chung `openModal` — tiêu đề "Sao chép Neon Kho sang Neon mới?", cảnh báo rõ: app vẫn chạy Neon cũ chưa cắt chuyển, sao chép dừng nếu Neon mới đã có dữ liệu, bản chụp tại thời điểm chạy, cắt chuyển ngoài khung 21:00–08:00.
2. Hủy/Đóng hộp: không gọi API. Bấm "Xác nhận sao chép": đóng hộp, gọi đúng mode `copy` một lượt (chặn bấm đúp bằng cờ busy). Kiểm kê/Đối chiếu giữ nguyên gọi thẳng.
3. Tăng version v2.221226.14 (package.json, app-config, README, index.html, cấu trúc màn).

## Kiểm chứng
- `npm run check` đạt: 525 file, registry 13 bộ phận. Build: 80 CSS + 448 JS.
- Harness mock PC 1280 + Mobile 390 (`workspace/kiem-tra-vitot-vn-v2.221226.14/report.json`, ảnh hộp xác nhận PC/Mobile): bấm Sao chép mở hộp trong trang đúng tiêu đề/cảnh báo/nút Xác nhận sao chép + Hủy; Hủy = 0 POST copy; Xác nhận = đúng 1 POST `{"mode":"copy"}`; Kiểm kê/Đối chiếu vẫn gọi đúng mode, khớp toàn bộ; 0 hộp native, 0 tràn ngang, 0 lỗi JS; non-admin không thấy nút, API 403.
- Chưa push/deploy, chưa June nghiệm thu máy thật. Sau deploy June bấm Sao chép lại; sao chép là bản chụp trong giờ vận hành, chưa cắt app sang Neon mới.

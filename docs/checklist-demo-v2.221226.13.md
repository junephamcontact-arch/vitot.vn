# Checklist v2.221226.13 — Route migration Neon Kho qua server chính

Lỗi thật 13:33 22/12/2026: Admin bấm Kiểm kê Neon Kho mới ở `vitot.onrender.click/admin/cai-dat-ket-noi` báo "Không có chức năng này" (app v2.221226.11 live, v12 chưa deploy).

## Nguyên nhân gốc
- Endpoint `POST /api/admin/migrate-kho` chỉ tồn tại ở backend cũ `backend/app-cu/server.js`, client `0407` gọi thẳng đường này.
- Server chính `server.js` chỉ chuyển tiếp `/api/legacy/*` sang backend cũ; `/api/admin/migrate-kho` không khớp route nào nên rơi vào 404 cuối "Không có chức năng này." trước khi chạm backend.
- Kèm theo: timeout upstream 25 giây quá ngắn cho lượt sao chép (client chờ 300 giây), và `DATABASE_URL_KHO_2` chưa có trong danh sách tên env chẩn đoán.

## Đã sửa
1. `server.js`: route rõ `POST /api/admin/migrate-kho` chuyển tiếp qua cầu legacy (`/api/legacy/admin/migrate-kho`, kèm token phiên phía server). Admin-only giữ nguyên do backend cũ kiểm `isAdmin`, server chính không mở thêm quyền, không lộ secret.
2. Timeout upstream riêng đường migrate-kho: 290 giây; các đường khác giữ 25 giây.
3. Thêm `DATABASE_URL_KHO_2` vào `LEGACY_ENV_NAMES` (chỉ tên + có/không, không giá trị). Backend con vốn kế thừa toàn bộ env Render nên biến đích June đã thêm tới được backend.

## Kiểm chứng
- `npm run check` đạt: 525 file, registry 13 bộ phận. Build: 80 CSS + 448 JS.
- Harness mock qua server chính (`workspace/kiem-tra-vitot-vn-v2.221226.13/report.json`): đăng nhập Admin/Sale mock, gọi `POST /api/admin/migrate-kho` đủ 3 mode inventory/copy/verify đều 200 đúng mode, non-admin 403 "Chỉ Admin mới sao chép Neon Kho.", version v2.221226.13.
- Chưa push/deploy, chưa June nghiệm thu máy thật. Sau deploy June bấm Kiểm kê lại; sao chép vẫn là bản chụp trong giờ vận hành, chưa cắt app sang Neon mới.

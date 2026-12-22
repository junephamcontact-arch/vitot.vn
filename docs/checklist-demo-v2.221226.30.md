# Checklist v2.221226.30 — Cắt liên kết Neon Kho cũ, Kho chạy vitot-kho-2

June lệnh 16:36 22/12/2026 cắt liên kết Neon Kho cũ. Local, chưa push/deploy. Nền v29. June đã đổi `DATABASE_URL_KHO` sang `vitot-kho-2` (kiểm kê 15:29 nguồn = đích 5.754 dòng, 18/18 bảng).

## Đã cắt
- App chỉ chạy Kho-2 qua `DATABASE_URL_KHO` duy nhất: backend `DB4_ENV.kho`, server chính `ENV_NEON_SOURCES.kho` và danh sách env Neon đều chỉ `DATABASE_URL_KHO`. Phiếu cân/tồn/phiếu Kho cùng nhóm bảng `kho` nên chạy trên Kho-2.
- Gỡ công cụ sao chép/đồng bộ/kiểm kê Kho: client bỏ khối nút Neon Kho mới, backend bỏ cấu hình migration Kho, API `/api/admin/migrate-kho` với `dept=kho` trả lỗi rõ "Kho đã chạy vitot-kho-2, công cụ sao chép Kho đã cắt".
- Không còn đọc biến dự phòng Kho trong vận hành thường: gỡ khỏi danh sách env chẩn đoán healthz, panel truyền, lịch nền, fallback. Grep code vận hành không còn tham chiếu biến dự phòng Kho (chỉ còn trong checklist lịch sử v7/v13/v17).
- Không xóa dữ liệu Neon Kho cũ. Nhân viên-2 giữ nguyên công cụ sao chép/đồng bộ/đối chiếu vì chưa cắt chuyển.
- Panel Kết nối & đồng bộ hiện rõ thẻ "Neon Kho · vitot-kho-2 — Đang chạy qua DATABASE_URL_KHO"; thẻ truyền Neon Kho gắn tên project `vitot-kho-2`. Không hiện chuỗi kết nối.

## Kiểm chứng
- Harness `~/workspace/kiem-tra-vitot-vn-v2.221226.30/harness.mjs` ALL PASS 15: không tham chiếu biến dự phòng Kho trong code, migration chỉ còn Nhân viên-2, API chặn dept=kho, Kho/phiếu cân/tồn đọc ghi giả lập Kho-2, panel hiện vitot-kho-2 không chuỗi kết nối, version/healthz.
- `npm run check` đạt 525 file/13 bộ phận; build đạt 200 lượt màn.
- Chạy local healthz: `version v2.221226.30`, legacyReady true, danh sách env không còn biến dự phòng Kho. Chưa nghiệm thu máy thật/Neon thật.

## Bước June trên Render (sau khi xác nhận app chạy Kho-2)
1. Xác nhận màn Kho/phiếu cân/tồn hiện dữ liệu và healthz Neon Kho khỏe sau deploy v30.
2. Render → Environment: xóa biến dự phòng `DATABASE_URL_KHO_2` nếu còn (app v30 không đọc nữa). Giữ `DATABASE_URL_KHO` trỏ vitot-kho-2, giữ `DATABASE_URL_NHAN_VIEN_2` cho cắt chuyển Nhân viên tối nay.
3. Nếu còn biến dự phòng rollback Kho cũ (`DATABASE_URL_KHO_CU`): giữ tới khi nghiệm thu xong rồi mới xóa; không xóa project Neon Kho cũ trên Neon Console khi chưa chốt riêng.
4. Save → chờ deploy Live → mở lại Kho/phiếu cân xác nhận bình thường.

## Nghiệm thu thật (June)
1. Cài đặt → Kết nối & đồng bộ: thấy thẻ Neon Kho · vitot-kho-2 đang chạy, không còn nút sao chép/đồng bộ Kho; khối Nhân viên mới còn nguyên.
2. Kho tạo phiếu nhập/xuất thử, phiếu cân chờ hiện, tồn khớp trước deploy.
3. Panel truyền: thẻ Neon Kho · vitot-kho-2 có số đo mới.

## File đẩy
server.js, backend/app-cu/server.js, src/app/data/0407-do-truyen-neon-100mb.js, package.json, src/config/app-config.js, index.html, README.md, docs/cau-truc-man-route-quyen.md, docs/checklist-demo-v2.221226.30.md (+ src/config/screen-registry.js nếu khác GitHub). Không đẩy dist/.

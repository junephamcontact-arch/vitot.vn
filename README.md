# VITOT FOOD — App nội bộ (vitot.onrender.com) v2.221226.103

Demo `giao-dien-admin-vitot-xem-truoc` nguyên văn (SHA-256
`038682b49134c432f30aa2c24eeb77e552262bcc371786e8f0f7f1bce7bad2d7`, bản v24)
tách từng màn thành file/component/route độc lập. Giao diện demo khóa 100%
PC/Mobile: không đổi màu, font, sidebar, thẻ, nút, khoảng cách, bố cục.

## Cơ chế

- Mỗi màn một file trong `src/departments/<bộ-phận>/screens/`, CSS/JS nạp
  đúng thứ tự gốc demo theo `docs/source-manifest.json`.
- Route từng màn: `/<bộ-phận>/<màn>` (ví dụ `/kho/phieu-can`,
  `/hcns/nhan-su`). Danh mục đầy đủ: `docs/cau-truc-man-route-quyen.md`,
  sinh tự động từ `DEPTS` nguyên văn demo bằng
  `node tools/gen-screen-registry.mjs` → `src/config/screen-registry.js`.
- Đăng nhập PIN thật qua `/api/auth/*` tới backend app cũ gộp nội bộ
  (`backend/app-cu/server.js` chạy tiến trình con 127.0.0.1 trong cùng
  service, token giữ phía server, cookie `HttpOnly`). Bộ phận lấy từ
  tài khoản; chỉ thấy màn của bộ phận mình. Không thanh chuyển bộ phận demo.
- Một Render service/repo duy nhất tại `vitot.onrender.com` chạy cả
  giao diện + backend cũ nội bộ, không gọi chéo `vitot-vn`. Env cũ
  `VITOT_UPSTREAM` trỏ vitot/vitot-vn bị bỏ qua (không xóa cấu hình);
  upstream ngoài khác chỉ khi `VITOT_ALLOW_EXTERNAL_UPSTREAM=1`.
  Đăng nhập chờ `legacyReady` khi backend nội bộ khởi động lạnh. `/api/legacy/*` đọc/ghi mặc định mở,
  quyền do backend cũ quyết định; khóa khẩn cấp `VITOT_WRITES=0`.
  Lịch nền backend cũ mặc định tắt (`VITOT_LEGACY_BACKGROUND=1` mới
  bật) để chạy song song service cũ không trùng lịch. Kế hoạch chuyển
  `vitot.onrender.com`: `docs/ke-hoach-chuyen-vitot-onrender-v35.md`,
  nghiệm thu ngày mai: `docs/checklist-demo-v35.md`.
- Không lớp phủ chèn panel: chuẩn chức năng/bảng/form là 13 file độc lập
  June gửi 19/12/2026 (`01-admin.html` … `13-thu-ngan.html`, cùng mã demo,
  khác bộ phận mở đầu). Dữ liệu thật đổ vào đúng
  state demo (`src/app/data/0394-dien-du-lieu-dung-o-demo.js`) để bảng
  demo tự vẽ đúng cột, lọc/tìm/phân trang; nút/modal/form demo chạy
  logic gốc rồi lưu bền qua `/api/workflow`: snapshot vận hành dùng chung
  liên bộ phận (`shared-state`) + phần riêng bộ phận tách phía server,
  kèm workflow cân hàng/chấm công/gán ship/COD và nhật ký.
  Thiếu nguồn giữ khung demo, giá trị `—`, không bịa số.
- Dữ liệu/logic phía sau: `server.js` giữ API `/api/auth/*`, `/api/data`,
  `/api/workflow`, `/api/actions`, `/api/settings`, `/api/connections`
  (kết nối POS/Neon/Sheets/Drive/Inbox/Shopee do Admin gắn, khóa phía
  server). Chỉ lấy dữ liệu khi mở màn, đệm 15 phút.

## Chạy local / build / kiểm tra

```bash
npm run build   # sinh registry + ghép CSS/JS đúng thứ tự demo vào dist/
npm run check   # kiểm tra nguồn, registry 13 bộ phận, không lớp phủ cũ
npm start       # node server.js (PORT mặc định 3000)
```

Kiểm tra sức khỏe: `GET /healthz` trả `version: v2.221226.103`,
`mergedBackend: true`, `writesEnabled`, `legacyReady`, `legacyBackground`.
Khóa thật chỉ đặt trên Render phía server (xem `.env.example` — danh sách
tên biến sao chép từ service cũ), không vào Git. Root `package.json` có
`pg` cho backend cũ; Render build `npm ci && npm run build`.
- Màn 04 Kết nối & đồng bộ khôi phục kết nối nền tảng thật trong form
  demo: Thêm kết nối chọn nền tảng, tên + API Key/chuỗi kết nối; POS
  quét shop rồi Admin tick shop; Neon full quyền của chuỗi, không tick
  bảng; kiểm tra/sửa/tắt/xóa, trạng thái thành công/lỗi. Không tự nối
  lại POS đã gỡ. Chi tiết: `docs/checklist-demo-v28.md`.

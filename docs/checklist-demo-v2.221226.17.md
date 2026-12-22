# Checklist v2.221226.17 — Đồng bộ phần phát sinh Neon Kho + sao chép Neon Nhân viên

## Bối cảnh
- Sao chép Neon Kho sang `vitot-kho-2` xong 13:49 22/12/2026:
  5.722 dòng, đối chiếu khớp 18/18 bảng. App vẫn chạy Neon Kho
  cũ, dữ liệu phát sinh tiếp; Neon cũ 4,5/5 GB truyền.
- June chốt thứ tự: Kho-2 → Nhân viên-2 → Sale-2/Ship-2 để sau.
  Cắt chuyển tối 22/12/2026 sau 21:00, sau lượt đồng bộ cuối.

## Việc 1 — Đồng bộ phần phát sinh (mode `sync`)
- Nút **Đồng bộ phần phát sinh** trong Cài đặt → Kết nối & đồng
  bộ → Neon Kho mới, xác nhận trong trang như Sao chép (hủy =
  không gọi API).
- Upsert mọi dòng nguồn sang đích theo khóa chính
  (`ON CONFLICT DO UPDATE`), xóa dòng đích không còn ở nguồn,
  theo lô 500, transaction từng bảng, dùng lại `migrateKhoParam`
  theo kiểu cột đích của v16 (json/jsonb/array/timestamp/null).
- Bảng không khóa chính: so checksum nguồn/đích, khớp thì bỏ
  qua, lệch thì thay toàn bảng trong 1 transaction (chỉ bảng đó).
- Upsert vướng khóa duy nhất phụ (23505, ví dụ `legacy_id`,
  `endpoint` đổi chéo): thay toàn bảng trong transaction, vẫn
  nguyên tử, chỉ bảng đó; kết quả ghi rõ method từng bảng.
- Sync xong tự đối chiếu checksum (+ tổng tồn với Kho), trả
  `allOk`, số dòng đồng bộ/xóa thừa từng bảng.
- Không đổi `DATABASE_URL_KHO`, không cắt app. Nguồn phát sinh
  giữa lượt sync thì đối chiếu báo lệch, chạy sync lại ngoài
  giờ vận hành trước cắt chuyển.

## Việc 2 — Sao chép Neon Nhân viên
- Tổng quát hóa `migrateKhoRun` thành `migrateDeptRun(dept, mode)`
  theo cấu hình phòng `MIGRATE_DEPT_CFG` (kho / nhan_vien);
  `migrateKhoRun` giữ làm wrapper. Endpoint cũ
  `POST /api/admin/migrate-kho` nhận thêm `dept`
  (`kho` mặc định | `nhan_vien`), mode
  `inventory | copy | sync | verify`, Admin-only, route qua cầu
  legacy như v13, audit ghi rõ phòng + kết quả.
- Bảng Neon Nhân viên theo code thật `DB4_TABLES.nhan_vien`
  (12 bảng): `staff`, `audit_log`, `login_log`, `notifications`,
  `attendance`, `settings`, `sessions`, `account_devices`,
  `reminders`, `error_catalog`, `emergency_ledger`,
  `push_subscriptions`. DDL đích: `SYS_PG_DDL` +
  `SYSTEM_PG_DDL` + `REMINDERS_PG_DDL` + `emergency_ledger`.
  Phiếu cân nằm Neon Kho (`weigh_*`), không nằm Nhân viên.
  `vitot_transfer_metrics` là bảng đo truyền, app tự tạo lại,
  không sao chép (như Kho trước đây).
- Nguồn `DATABASE_URL_NHAN_VIEN`, đích
  `DATABASE_URL_NHAN_VIEN_2` — **June thêm biến đích này trên
  Render** (chuỗi Neon `vitot-nhan-vien-2`, nhập thẳng Render,
  không gửi qua chat). Tên biến đã vào danh sách env chẩn đoán
  `LEGACY_ENV_NAMES` ở `server.js`, chỉ hiện có/không.
- Khối **Neon Nhân viên mới** cạnh khối Kho trong cùng màn Cài
  đặt, cùng component: Kiểm kê / Sao chép / Đồng bộ phần phát
  sinh / Đối chiếu. Chặn copy khi đích có dữ liệu, chặn
  nguồn = đích. Khóa giao diện: chỉ thêm nút/khối sẵn có.

## Kiểm chứng local (chưa push, chưa chép thật)
- Harness PGlite thật `~/workspace/kiem-tra-vitot-vn-v2.221226.17/`
  chạy chính code migration, FakePool áp `prepareValue` thật của
  node-postgres + `connect()` cho transaction: **PASS 19/19**.
  - Kho: copy 610 dòng → nguồn thêm/sửa/xóa (+ dòng thừa ở đích)
    → sync khớp checksum 18/18, xóa 6 dòng thừa; bảng không khóa
    chính thay toàn bảng, sync lần 2 nhận diện khớp không thay,
    deleted = 0; copy lần 2 bị chặn.
  - Nhân viên: inventory 12 bảng đích 0 → copy 16 dòng đủ kiểu
    json/jsonb/array/timestamp/numeric → verify khớp → phát sinh
    thêm/sửa/xóa → sync khớp 12/12, xóa 2 dòng thừa; sync lần 2
    deleted = 0; copy lần 2 bị chặn.
- `npm run check` đạt (525 file); `npm run build` đạt
  (13 bộ phận, 200 lượt màn).

## File cần đẩy khi June duyệt
- `backend/app-cu/server.js`, `server.js`,
  `src/app/data/0407-do-truyen-neon-100mb.js`, `package.json`,
  `src/config/app-config.js`, `index.html`, `README.md`,
  `docs/cau-truc-man-route-quyen.md`,
  `docs/checklist-demo-v2.221226.17.md`.
- Không đẩy `dist/`, không đẩy `data/connections.enc.json`.

## Trình tự tối 22/12/2026 (sau 21:00)
1. Đẩy v17, chờ `/api/version` = `v2.221226.17`.
2. Kho: bấm **Đồng bộ phần phát sinh** → đối chiếu khớp toàn bộ.
3. Cắt chuyển Kho: đổi `DATABASE_URL_KHO` trên Render sang chuỗi
   `vitot-kho-2`, giữ Neon cũ làm dự phòng.
4. Nhân viên: June thêm `DATABASE_URL_NHAN_VIEN_2` trên Render →
   Kiểm kê (đích 0) → Sao chép → Đối chiếu khớp; cắt chuyển
   Nhân viên ngoài khung sau lượt sync cuối.

# CHECKLIST v2.201226.38 — BẬT THÔNG BÁO / PUSH_SUBSCRIPTIONS (LOCAL, CHƯA ĐẨY)

Ngày: 21/12/2026. June chưa nghiệm thu máy thật. Không đẩy GitHub,
không deploy theo lệnh.

## Lỗi June báo
- Bật thông báo: quyền đã mở nhưng hộp báo máy chủ chưa lưu được
  đăng ký, kèm lỗi kỹ thuật `relation "push_subscriptions" does
  not exist`.

## Nguyên nhân gốc
- DDL tạo bảng chạy đúng ở Neon Nhân viên (`dbEnsureSystemSchema`
  truyền deptHint `nhan_vien`).
- Nhưng `push_subscriptions` chưa nằm trong `DB4_TABLES`, nên
  INSERT/SELECT/DELETE không có deptHint bị `db4DeptOfSql` trả
  null và `dbQuery` rẽ sang Neon đầu tiên đã cấu hình (Ship) —
  nơi bảng không tồn tại.

## Đã sửa
- Khai báo `push_subscriptions` thuộc Neon Nhân viên trong
  `DB4_TABLES`.
- Tự migrate riêng bảng trước mỗi lượt đọc/ghi đăng ký
  (`dbEnsurePushSchema`: tạo bảng + index + bổ sung cột thiếu),
  không phụ thuộc cờ migrated/nguồn hệ thống; chỉ cần biến Neon
  Nhân viên có mặt và không đang cầu tạm.
- Mọi truy vấn push chỉ rõ dept `nhan_vien`; gặp 42P01 (bảng bị
  xóa/đổi schema sau lúc ensure) migrate lại và thử lại đúng
  một lần.
- Đọc đăng ký gộp Neon Nhân viên + settings cũ (trùng endpoint
  bản Neon thắng); xóa endpoint xóa cả hai nơi.
- Lỗi gọn: máy chủ trả "Chưa lưu được đăng ký thông báo. Bấm
  Thử lại sau ít phút."; client không còn nối lỗi kỹ thuật thô
  (tên bảng/SQL/mã lỗi) vào hộp thông báo. Lỗi quyền/iPhone chưa
  cài app vẫn giữ hướng dẫn cụ thể.

## Kiểm chứng local
- `npm run check`: đạt 509 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 72 CSS + 438 JS.
- Stub kiểm tra định tuyến/migrate/lỗi gọn: 8/8 đạt, report tại
  `~/workspace/kiem-tra-vitot-vn-v2.201226.38/report.json`.
- Healthz local đúng v2.201226.38, `legacyReady=true`,
  `legacyError=""` (local không có Neon env).

## Chưa làm / chờ June
- Chưa đẩy GitHub/deploy. Khi đẩy: backend riêng trước
  (`backend/app-cu/server.js`, `backend/app-cu/package.json`),
  sau đó `src/`, `docs/`, `tools/`, `index.html`, `server.js`,
  `package.json`, `package-lock.json`, `render.yaml`,
  `.env.example`, `.gitignore`, `README.md`; kiểm `/healthz`
  đúng v2.201226.38 rồi June bấm Bật/Thử lại thông báo nghiệm thu.

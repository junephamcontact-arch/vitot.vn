# Checklist v1.201226.37 — một địa chỉ chính vitot.onrender.com

- June chốt ngừng một bên, chỉ chạy `vitot.onrender.com` duy nhất.
- Backend đăng nhập nội bộ cùng service; không gọi chéo `vitot-vn`,
  không tự gọi vòng chính mình.
- Env cũ còn `VITOT_UPSTREAM` trỏ vitot/vitot-vn.onrender.com hoặc
  `VITOT_LEGACY_INTERNAL=0` được tự chữa về backend nội bộ; không xóa
  cấu hình/dữ liệu. Upstream ngoài khác cần
  `VITOT_ALLOW_EXTERNAL_UPSTREAM=1`.
- `/api/auth/*` chờ `legacyReady` tối đa ~20 giây khi khởi động lạnh/
  spawn lại, thử lại một lần nếu backend vừa đổi tiến trình; không báo
  "Chưa kết nối máy chủ đăng nhập" ngay.
- `/healthz`: `version v1.201226.37`, `legacyMode internal`,
  `legacyReady`, `canonicalHost vitot.onrender.com`, `upstreamIgnored`.
- Kiểm thử mock PIN mẫu (không PIN thật): env upstream tự vòng +
  legacy internal tắt vẫn đăng nhập được qua backend nội bộ giả lập,
  `/api/auth/me` đúng bộ phận; build/check đạt. Chưa đẩy GitHub/deploy.

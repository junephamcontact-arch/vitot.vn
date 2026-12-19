# Báo cáo xem trước gộp backend — v1.201226.34

- Giao diện: app mới demo tách màn độc lập.
- Backend: app cũ qua `VITOT_UPSTREAM`; tài khoản/PIN/Neon/POS giữ nguyên phía backend cũ.
- Mã backend cũ nguyên bản: `backend/app-cu/` để chuyển GitHub `vitot.vn` khi June chốt.
- An toàn xem trước: cầu `/api/legacy/*` mặc định chỉ đọc, ghi bị chặn 423; không đổi `vitot.onrender.com`; chưa đẩy GitHub/deploy.
- Kiểm thử mock backend cũ: đăng nhập + dữ liệu đầu mối + route PC/Mobile đạt 13/13 bộ phận; healthz `v1.201226.34`, `previewWritesEnabled:false`.
- Chạy xem local: `npm run build && VITOT_UPSTREAM=https://vitot.onrender.com PORT=4188 npm start`, mở `http://localhost:4188`.
- Caveat: chưa nghiệm thu PIN/dữ liệu thật trên máy June; mở ghi cần June chốt riêng (`VITOT_PREVIEW_WRITES=1`) sau khi đối chiếu từng luồng ghi.

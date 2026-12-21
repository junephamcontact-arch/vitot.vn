# Checklist v2.201226.46 — Bảng Chấm công gọn PC/Mobile

- June 21/12/2026: Chấm công thiết kế theo bảng, nhiều nhân sự không thành thẻ dài.
- Nguyên nhân: bảng cũ 10 cột gồm Vị trí/Lỗi dài nên cơ chế tự thích nghi chuyển từng dòng thành thẻ.
- Bảng chính mỗi nhân sự một dòng: Nhân viên, Hình thức, Ca đăng kí, Vào, Ra, Giờ làm, Trạng thái, Lỗi rút gọn, Thao tác sửa của Admin.
- Bỏ cột Vị trí và nội dung lỗi dài khỏi bảng chính; cột Lỗi chỉ hiện Không lỗi/Có lỗi/số lỗi.
- Bấm dòng mở chi tiết ngay dưới dòng: bộ phận, vai trò, hình thức, ca, vào/ra, giờ làm, trạng thái, vị trí/thiết bị và lỗi/cờ gian lận đầy đủ.
- Mobile giữ dạng bảng một dòng/người: Nhân viên, Vào, Ra, Trạng thái, Lỗi và nút sửa; ẩn Hình thức/Ca đăng kí/Giờ làm khỏi bảng chính nhưng vẫn có trong chi tiết.
- CSS riêng chống cơ chế `vt-cards` và CSS mobile biến bảng chấm công thành thẻ; chi tiết inline không bị cắt chữ.
- Kiểm chứng local: logic/source/bundle 11/11 đạt; `npm run check` đạt 511 file, registry 13 bộ phận; `npm run build` đạt 200 lượt màn, 73 CSS + 439 JS; healthz local đúng v2.201226.46, `legacyReady=true`, `legacyError=""`.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật. Khi đẩy gồm `src/`, `docs/`, `tools/`, `index.html`, `server.js`, `package.json`, `package-lock.json`, `render.yaml`, `.env.example`, `.gitignore`, `README.md` (backend không đổi); deploy xong kiểm `/healthz` đúng v2.201226.46.

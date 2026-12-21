# Checklist v2.201226.47 — Ship chụp ảnh hiện 4 nút ngay

- June chốt 21/12/2026: Ship chụp ảnh xong hiện 4 nút Đã nhận/Hủy/Hoàn/Hoàn 1 phần ngay, không xác nhận lưu ảnh; ảnh nền lỗi không khóa.
- Nguyên nhân còn sót: handler ảnh chung tải trùng ảnh proof Ship và hiện khay Đang lưu/Chưa lưu được; luồng cũ còn xem lại ảnh/chụp lại rồi bấm Đóng mới mở nút.
- Handler ảnh chung bỏ qua input proof Ship; chỉ còn một lượt tải nền riêng gắn Drive/Neon.
- Chụp/tải ảnh xong: mở nút trước, đóng hộp và vẽ lại ngay; không xem lại, không chụp lại, không nút xác nhận lưu ảnh.
- Mất mạng, tín hiệu proof lỗi, nén/tải/gắn ảnh nền lỗi: giữ `resultReady`, 4 nút vẫn bấm được; ảnh tự gửi lại khi có mạng theo hàng nền hiện có.
- Luồng cũ ủy quyền sang luồng nền thật; dự phòng cũng đóng hộp hiện nút ngay.
- Gộp v2.201226.46 local bảng Chấm công gọn PC/Mobile chưa đẩy.
- Kiểm chứng local: logic/source/bundle 7/7 đạt; `npm run check` đạt 511 file, registry 13 bộ phận; `npm run build` đạt 200 lượt màn, 73 CSS + 439 JS; healthz local đúng v2.201226.47, `legacyReady=true`, `legacyError=""`.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật. Khi đẩy gồm `src/`, `docs/`, `tools/`, `index.html`, `server.js`, `package.json`, `package-lock.json`, `render.yaml`, `.env.example`, `.gitignore`, `README.md` (backend không đổi); deploy xong kiểm `/healthz` đúng v2.201226.47.

# Checklist v2.201226.49 — Ship chưa key chỉ xem, mẫu thông báo ngắn

- June chốt 21/12/2026: Ship chưa có Key POS riêng chỉ xem hồ đơn bằng key đồng bộ; mọi nút Giữ đơn, Quét mã, Chụp ảnh, Đã nhận/Hủy/Hoàn/Hoàn 1 phần và Hủy giữ mờ, không bấm được. Kéo/sắp xếp và Chụp ảnh bill cũng khóa.
- Chặn ở giao diện trước mọi thay đổi cục bộ/lạc quan và chặn máy chủ `403 SHIP_POS_KEY_REQUIRED` cho claim, unclaim của chính Ship, proof-captured, bill-photo, reorder, confirm, outcome; đơn không biến mất khỏi hồ/Đơn của tôi.
- Vận đơn không gán được cho Ship chưa key; Admin/Vận đơn vẫn gỡ hộ đơn đã giữ từ trước. Admin cài key xong, app tự kiểm tra lại và mở nút không cần đăng nhập lại.
- Mẫu ngắn toàn Ship:
  - `Chưa có Key POS, liên hệ quản lí.`
  - `Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển.`
  - `Sai trạng thái, liên hệ Kho.`
- POS 8/9 chưa mở kết quả dùng mẫu chưa chuyển; trạng thái khác/không thấy đơn dùng mẫu sai trạng thái; thiếu key dùng mẫu liên hệ quản lí ở banner, nút mờ, toast và lỗi máy chủ.
- Kiểm chứng local: logic/source/bundle 17/17 đạt; `npm run check` đạt 516 file, registry 13 bộ phận; `npm run build` đạt 200 lượt màn, 74 CSS + 441 JS; healthz local đúng v2.201226.49, `legacyReady=true`, `legacyError=""`.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật. Khi đẩy gồm backend riêng trước (`backend/app-cu/server.js`, `backend/app-cu/package.json`), sau đó `src/`, `docs/`, `tools/`, `index.html`, `server.js`, `package.json`, `package-lock.json`, `render.yaml`, `.env.example`, `.gitignore`, `README.md`; deploy xong kiểm `/healthz` đúng v2.201226.49.

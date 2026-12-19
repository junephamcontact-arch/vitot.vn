# Kiểm tra đối chiếu demo gốc

- `npm run check`: 434 file nguồn, không thiếu, JS đúng cú pháp.
- `npm run build`: 49 file CSS + 384 file JS ghép đúng thứ tự thành `dist/assets/app.css` và `dist/assets/app.js`.
- Chromium headless PC 1440×900 và Mobile 390×844: ảnh chụp bản gốc và bản build trùng SHA-256 từng cặp (PC `a22607a6767bc42ca0fb080cbcf1b632b0d5892431231b91cc9b613a05bf36bb`, Mobile `e9164307e234248cf68d35ef67d51ea380afee498b5cb562b7719405c14f4d43`); file ảnh chụp không đưa vào repo (binary), chỉ giữ hash đối chiếu.
- Ảnh assets lưu `.b64` text trong source, build giải mã vào `dist/assets/` đúng đường dẫn gốc; SHA-256 ảnh sau giải mã: favicon `fdc82abd76fc0686151084e5dd62b8720ccac06e4b1294e0c23eda5df5dfb1de`, logo `ce3c7f8ee0c9d6ee1a51763937496e442f3f12d62718c1b3ed3304c52cb50f50`, hero `2bacd70e29b7f6e2cd4c6aa46b04792b0390c2df491b40ebd87f8f22ff30e4e8`.
- Runtime: 13 bộ phận, 283 khóa màn ở cả bản gốc và bản build; không lỗi trang.
- Đã mở trang chủ 13 bộ phận và 12 màn đại diện Admin/Sale/Kho/Vận đơn/Ship/HCNS/Kế toán/Kế toán tổng hợp/Thu ngân/Quản trị/MKT/Shopee; tiêu đề và độ dài nội dung khớp bản gốc.
- Sau chuyển ảnh assets sang `.b64`: `npm run check` + `npm run build` đạt; ảnh giải mã trong `dist/assets/` trùng SHA-256 ảnh gốc (hash ở trên); chụp lại Chromium headless PC 1440×900 (`a22607a6…`) và Mobile 390×844 (`97b48dbd…`) từ `dist/` trùng SHA-256 từng cặp với chụp trực tiếp file demo gốc cùng cách. Toàn bộ source ngoài `dist/` là text UTF-8, không còn file binary.

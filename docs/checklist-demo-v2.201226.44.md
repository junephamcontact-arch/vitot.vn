# Checklist v2.201226.44 — truy vết key Ship POS

- Ship chưa key riêng đọc hồ bằng key đồng bộ chung Admin cài; Ship có key đọc gộp key riêng + key đồng bộ.
- Xác nhận trong app ghi trách nhiệm theo tài khoản Ship đăng nhập bấm; POS ghi key riêng trước, lỗi/thiếu key mới ghi key đồng bộ chung theo chốt không chặn xác nhận.
- Nhật ký Đã nhận/Hủy/Hoàn/Hoàn 1 phần, chuyển Đã gửi hàng và ghi bù ghi rõ người bấm + POS ghi bằng key riêng hay key đồng bộ chung.
- App không lưu tên chủ tài khoản POS của key đồng bộ nên không xác định đích danh chủ key từ code/live; không lộ giá trị key.
- Kiểm chứng local: npm run check đạt 509 file/13 bộ phận; npm run build đạt 200 lượt màn, 72 CSS + 438 JS.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.
- Camera quét đơn: thay khung giả bằng camera sau thật, tự mở khi bấm Quét mã, đọc QR/mã vạch bằng ZXing nạp lười, Ship chỉ nhận mã POS 6 số rồi tự vào luồng nhận đơn; Kho dùng cùng camera; đóng hộp/ẩn tab dừng camera; lỗi quyền/camera bận hiện rõ và giữ nhập tay.
- Kiểm chứng camera local: build có 439 JS, healthz v2.201226.44, file ZXing HTTP 200 đúng 441.121 byte. Chưa nghiệm thu camera trên điện thoại thật/quyền camera của June.
- Khi đẩy phải gồm thêm `assets/vendor/zxing-browser.min.js` và `assets/vendor/ZXING-LICENSE.txt` ngoài danh sách src/docs/tools/file gốc.

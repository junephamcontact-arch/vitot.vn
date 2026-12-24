# SHIP — thư mục riêng

Mọi giao diện và chức năng Ship phía trình duyệt nằm trong thư mục này,
mỗi màn/chức năng một file riêng. Thứ tự nạp giữ nguyên như v114
(khai báo trong `tools/build-static.mjs` và `tools/check-source.mjs`).

## giao-dien/
- `0072-don-cua-toi.js` — màn Đơn của tôi / Đơn chờ lấy.
- `0073-tien-cua-toi.js` — màn Tiền của tôi (ví COD).
- `0074-anh-bill.js` — màn Ảnh bill.
- `0075-thong-bao.js` — màn Thông báo.
- `0076-tai-khoan.js` — màn Tài khoản.
- `0079-loi-cua-toi.js` — màn Lỗi của tôi.
- `0084-quy-trinh-quy-dinh.js` — màn Quy trình quy định.
- `0075-ship-chua-key-chi-xem.css` — CSS Ship chưa key chỉ xem.

## chuc-nang/
- `0412-key-pos-ship-luu-ben.js` — lưu/kiểm tra Key POS Ship.
- `0415-ho-ship-pos-8-9.js` — hồ POS 8/9/2, giữ/quét/hủy giữ,
  ghi thông tin Ship lên POS, xác nhận Đã nhận.
- `0444-camera-quet-don-that.js` — camera quét đơn.
- `0445-ship-chi-pos2-mo-ket-qua.js` — chỉ POS 2 mở kết quả.
- `0446-ship-chua-key-chi-xem.js` — chưa key chỉ xem.

Máy chủ Ship vẫn nằm trong `backend/app-cu/server.js` dùng chung.
Từ v119 (June 24/12/2026): claim/sổ/ví/hàng đợi đồng bộ/nộp COD
lưu trực tiếp trên app (RAM máy chủ nhà chính) + local trên máy
Ship (ví 48 giờ, ảnh 3 ngày), POS là nguồn gốc khôi phục claim
từ ghi chú/trạng thái; không đọc/ghi Neon Ship trong vận hành,
bảng Neon cũ giữ nguyên để rollback.

# Checklist v2.201226.43 — dữ liệu hiện ngay khi đăng nhập + hồ Ship có key

- Ảnh màn cũ lưu bền trên máy theo đúng tài khoản + bộ phận + màn, tối đa 7 ngày; chỉ hiện sau khi máy chủ xác nhận đúng tài khoản/quyền. Tài khoản khác không khôi phục được.
- Đăng nhập lại/tải lại/đóng mở app: dữ liệu cũ hiện ngay, dữ liệu mới nạp nền và thay khi sẵn sàng; không trắng/0.
- Đăng nhập mới không còn xếp thêm lượt tải cưỡng bức toàn bộ sau lượt đầu.
- Dữ liệu chính/workflow nguồn nào về trước áp/hiện trước, không chờ nguồn chậm nhất.
- Máy chủ có đệm là trả ngay kể cả đệm cũ, kéo mới chạy nền một lần dùng chung; nguồn lỗi/trả rỗng không xóa dữ liệu đang hiện.
- Hồ Ship đọc gộp key đồng bộ + key Ship riêng; key riêng lỗi/rỗng không làm mất hồ key đồng bộ. Lỗi bổ sung thẻ/lọc kết quả không làm trắng hồ. Payload có poolDiag đếm đơn/lỗi riêng từng nguồn key.
- Kiểm chứng local: npm run check đạt 509 file/13 bộ phận; npm run build đạt 200 lượt màn, 72 CSS + 438 JS; healthz local v2.201226.43, legacyReady=true, legacyError rỗng.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật. Nghiệm thu: đăng xuất rồi đăng nhập lại đúng tài khoản thấy dữ liệu ngay; Ship có key và Ship chưa key cùng thấy hồ 8/9.

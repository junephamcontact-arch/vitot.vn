# Checklist v2.221226.91 — Bỏ Chụp ảnh ở Đơn của tôi

June chốt 21:20 23/12/2026: bỏ nút Chụp ảnh, làm đúng yêu cầu không thêm bớt; đơn Đã gửi hàng phải xác nhận được; hủy giữ phải hồi về hố đơn.

## Đã sửa
- Đơn của tôi chỉ còn 4 nút Đã nhận/Hủy/Hoàn/Hoàn 1 phần, chữ một dòng trong nút.
- Bỏ cổng ảnh ở client + máy chủ: đơn giữ/quét/Vận đơn gán ở POS Đã gửi hàng xác nhận được ngay; POS Đang đóng hàng báo “Chờ đóng hàng.”, Chờ chuyển hàng báo “Liên hệ Kho chuyển trạng thái Đã gửi hàng.”
- Hủy giữ: thẻ quay Đơn chờ lấy ngay trên máy; máy chủ phân loại dòng “Hủy giữ lúc…”/“Đã hủy giữ” không còn dòng Ship là hồ chung kể cả còn ghi chú thường.

## Kiểm chứng
- Harness v91; `npm run check`; `npm run build`.
- [ ] Máy thật: Đơn của tôi không còn Chụp ảnh, 4 nút không tràn chữ.
- [ ] Đơn Đã gửi hàng bấm Đã nhận/Hủy/Hoàn/Hoàn 1 phần ghi được.
- [ ] Hủy giữ đơn Đang đóng/Chờ chuyển thấy ngay ở Đơn chờ lấy.

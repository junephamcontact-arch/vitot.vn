# Checklist v2.221226.102 — Ghi trường phí ĐVVC ngay sau Đã nhận

## June chốt 23/12/2026
- Chỉ ghi trường Phí (`partner_fee`) trên POS, không tạo khối đối tác ĐVVC.
- Chỉ khi chuyển trạng thái Đã nhận mới ghi phí ship.
- Cập nhật ngay: phí không chờ Neon/sổ/đối soát, ví tính phí ngay.

## Đã sửa đúng điểm
- Nguyên nhân cũ: lượt ghi `partner_fee` xếp sau xóa claim Neon, lưu deliveries, ghi sổ lịch sử và đối soát nên chậm khoảng 68 giây ở đơn test; lỗi nền/restart còn có thể mất lượt ghi phí vì đánh dấu xong trước khi biết kết quả.
- Nay POS ghi Đã nhận xong là job ghi phí khởi động song song ngay, vẫn là lượt POS riêng sau status (không gộp `status + partner_fee`), update chỉ gửi đúng trường `partner_fee`, không ghi `partner_name`/`delivery_name`/`total_fee`, không tạo khối ĐVVC.
- Job phí dedupe một job/đơn, thử lại giãn 0/5/15/30/60 giây tới `filled`/`skipped`; POS đã có `partner_fee` thì giữ nguyên số cũ, không ghi đè. Bấm lại Đã nhận (already) hoặc mở Ví đều kích hoạt lại nếu phí còn thiếu.
- Phí filled trước khi dòng sổ Neon kịp tạo thì kết quả phí được vá vào đúng dòng sổ vừa ghi + đối soát, không mất số.
- Ví tính phí ngay: Đã nhận mà `partner_fee` chưa có/0 thì tính bằng `shipping_fee` dự kiến sẽ điền, cả bản ghi trên máy lẫn dòng ví từ Neon; Hủy/Hoàn phí vẫn 0.
- Admin/Vận đơn xác nhận loạt Đã nhận cũng ghi phí song song ngay sau status.
- Không đụng giữ/hủy giữ/gán/gỡ/Hủy/Hoàn/hồ chung/ảnh bill/giao diện ngoài số phí Ví.

## Đường truyền
- Không thêm lượt kéo POS mới ngoài lượt ghi phí vốn đã có; thử lại chỉ khi ghi phí lỗi/chưa khớp, giãn dần, dedupe theo mã đơn.
- Mở Ví chỉ kích hoạt job cho dòng Đã nhận còn thiếu phí; job đang chạy không nhân đôi.

## Kiểm chứng
- Harness v102: 14 PASS, 0 FAIL — thử lại tới filled, dedupe, skipped giữ số cũ, phí song song trước Neon/sổ, vá sổ, chỉ `partner_fee`, Hủy/Hoàn không ghi phí, ví tính ngay, mở Ví kích hoạt lại.
- `npm run check`: đạt 541 file/13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 85 CSS + 456 JS.
- [ ] Máy thật Ship: Đã nhận một đơn phí 50.000đ, kiểm tra POS `partner_fee` có số ngay sau trạng thái, khối ĐVVC vẫn trống, Ví hiện phí ngay không chờ tải lại.

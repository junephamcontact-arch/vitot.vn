# CHECKLIST v2.201226.8 — CHỤP ẢNH MỞ LUÔN NÚT POS + GIÁM SÁT SHIP + TÌM SẢN PHẨM CÂN (20/12/2026)

Trạng thái: **local, chưa đẩy GitHub/deploy** theo nhiệm vụ. Live vẫn v2.201226.7. June chưa nghiệm thu máy thật.

## 1. Ship chụp ảnh là mở luôn nút xác nhận POS (June 11:00 20/12/2026)

- Giữ đơn (nút Giữ) → Chụp ảnh → 4 nút Đã nhận/Hủy/Hoàn/Hoàn 1 phần hiện NGAY khi chụp xong, không chờ ảnh lưu Drive.
- Ảnh nén + tải Drive chạy nền, thẻ hiện "Ảnh đang tải nền", xong báo "Ảnh đơn … đã lưu Drive".
- Bấm xác nhận trong lúc ảnh còn tải nền: chỉ chờ tín hiệu "đã chụp" nhẹ (`POST /api/ship-pos/proof-captured`), không chờ upload; POS đổi trạng thái ngay.
- Ảnh về sau khi Ship đã xác nhận xong vẫn gắn đúng dòng sổ lịch sử + Ảnh bill, giữ giờ chụp gốc.
- Kho chưa đóng xong (POS Đang đóng hàng 8) hoặc không còn giữ đơn: máy chủ từ chối tín hiệu, nút khóa lại + báo rõ, không xác nhận oan.
- Quét trực tiếp đơn Chờ chuyển hàng: giữ nguyên, mở 4 nút ngay không cần ảnh.
- Caveat: chế độ emergency (không Neon) sau khi xác nhận xong, ảnh tải nền về muộn có thể bị từ chối gắn bằng chứng (claim đã xóa, không có dòng sổ chờ ảnh); ảnh vẫn vào Ảnh bill nếu tải thành công trước xác nhận. Cần June quyết có sửa thêm không.

## 2. Giám sát Ship: Đang giữ 14 nhưng chi tiết trống, Ship không xác nhận được

- Nguyên nhân chi tiết trống: số Đang giữ đếm cả lượt giữ từ trước kỳ + đơn hồ POS, nhưng chi tiết chỉ lấy 100 dòng lịch sử trang 1 có sự kiện trong kỳ và xếp cột theo snapshot `pos_status` cũ.
- Sửa: lịch sử kéo thêm mọi dòng đang giữ hoạt động; chi tiết Đang giữ lấy riêng `status=holding`; xếp cột theo trạng thái máy chủ; chi tiết gộp cả đơn hồ POS chưa vào sổ.
- Thẻ Đơn của tôi khi POS sang trạng thái khác 8/9/2: hiện rõ "POS: <trạng thái> — báo Vận đơn", không hiện nút Chụp ảnh bấm vào mới lỗi; dấu X hủy giữ vẫn còn.
- Kiểm tra chức năng xác nhận: quét trực tiếp ở 9 mở nút; giữ đơn chụp ảnh mở nút (mục 1); xác nhận ghi POS bằng key riêng của Ship, key lỗi thì dự phòng key đồng bộ và đọc lại kiểm chứng. Thiếu hẳn key riêng vẫn bị chặn theo luật key riêng — Admin nhập lại key từng Ship rồi bấm Kiểm tra 5 Ship.

## 3. Sale Tâm tìm "Tôm hùm bông" phiếu cân không ra

- Nguyên nhân: ô tìm chỉ hỏi sổ Kho (hàng đã nhập sổ), sản phẩm có trong danh mục Neon snapshot nhưng chưa nhập sổ thì không ra.
- Sửa: tìm song song sổ Kho (kèm tồn) + danh mục Neon snapshot (blind che tồn), gộp trùng tên+mã, gợi ý kèm mã mẫu/ĐVT/kho. Không gọi POS.
- Quyền: Sale/Kho luôn tra được danh mục cho phiếu cân kể cả quyền tùy chỉnh thiếu `weigh`.

## Nghiệm thu máy thật (June/Ship/Sale)

1. Ship: Giữ đơn → Chụp ảnh → 4 nút hiện ngay → bấm Đã nhận, POS đổi trạng thái trong lúc ảnh còn tải nền → ảnh vào Ảnh bill/Drive gắn đúng đơn.
2. Admin/Vận đơn: Giám sát Ship bấm số Đang giữ → danh sách đơn khớp số đếm, gồm đơn giữ qua ngày.
3. Sale Tâm: tạo phiếu cân, gõ "tom hum bong" không dấu → ra gợi ý Tôm hùm bông kèm mã, chọn được, gửi phiếu Kho nhận.

# Checklist v2.201226.13

Rà tổng quan Ship · Vận đơn · Kho · Sale: dữ liệu đồng nhất giữa giao diện, thao tác mượt, tối ưu đường truyền POS/Neon/Drive, gỡ đường cũ chồng chéo. Local, chưa đẩy GitHub/deploy, June chưa nghiệm thu máy thật.

## Ship · Vận đơn
- Vận đơn gán/đổi/hủy gán gọi thật backend, Ship thấy ngay trong Đơn của tôi; gán hụt báo rõ từng đơn, không hiện gán giả.
- SSE báo proof-captured và vandon/assign cho mọi màn đang mở.
- Admin/Vận đơn xem hồ thấy đúng người giữ và ảnh bằng chứng của Ship giữ đơn.
- Snapshot dùng chung không còn orders/SĐT/địa chỉ khách ghi đè hồ POS thật.
- Hồ POS burst guard, retry giãn, tab ẩn dừng; Ví/Ảnh bill chỉ nạp đúng màn; ảnh proof chặn cứng ≤450KB.

## Kho · phiếu cân
- Sản phẩm danh mục Neon snapshot chưa nhập sổ tạo phiếu cân được, không gọi POS.
- Đã đặt hàng khi hết hàng lưu bền Neon, không nút thao tác; hủy/gọi lại từ Hết hàng chạy thật.
- Chống race cân/báo hết/ack; ảnh gắn muộn sau xác nhận lấy vẫn nhận, gắn trùng không ghi event trùng.
- Snapshot bỏ khóa Kho/cân; raw DB không ghi đè API chuẩn; banner bấm đi thẳng đúng phiếu.
- Phiếu nhập/xuất chờ ảnh Drive xong mới tạo kèm ảnh; kho mặc định Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân mọi loại phiếu; tạo phiếu xong lịch sử/tồn nạp lại ngay.

## Sale · dùng chung
- Gộp ghi hộp bền 700ms, cache khóa mã hóa; đăng ký lịch/cải tiến vẫn flush ngay.
- Đáp snapshot/đăng ký lịch slim, bỏ gửi snapshot không đổi, tuần tự hóa không ghi đè ngược.
- Kéo /api/data đồng thời dùng chung một lượt; bỏ đếm bảng thừa; đệm cột bảng Neon.
- Báo cáo Sale cập nhật màn ngay không cộng dồn; lịch Sale bỏ ghi kép, giữ Parttime/Partner.

## Nghiệm thu máy thật chờ June
- Vận đơn gán loạt/đổi/hủy gán → Ship thấy đơn, chụp ảnh mở 4 nút, xác nhận POS đổi trạng thái.
- Sale tạo phiếu cân sản phẩm chưa nhập sổ; Kho loa/banner đúng phiếu; hết hàng → Đã đặt hàng/Hủy/Gọi lại.
- Phiếu nhập/xuất kèm ảnh đang tải; Sale báo cáo/lịch hiển thị ngay, tải lại giữ.

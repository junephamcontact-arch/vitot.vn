# Checklist v1.201226.75

- Kéo xuống làm mới nạp tuần tự; hồ Ship cập nhật sau cùng, không bị dữ liệu chung về muộn ghi đè mất đơn.
- Payload hồ Ship lỗi/stale/thiếu mine, packing, waiting hoặc exceptions thì giữ nguyên đơn đang hiện.
- Payload mới thiếu khách/SĐT/địa chỉ/sản phẩm/COD thì bù từ thẻ cũ cùng mã, không xóa thông tin đang hiện.
- Ship chỉ nhận mới đơn POS status 8 Đang đóng hàng hoặc 9 Chờ chuyển hàng.
- Đơn ngoài 8/9 báo rõ trạng thái hiện tại; đơn Ship khác giữ báo rõ tên Ship đang giữ.
- Nút Giữ đơn và quét mã Ship gọi máy chủ kiểm tra trước khi đổi trạng thái trên màn hình.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

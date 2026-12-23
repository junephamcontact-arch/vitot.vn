# Checklist v2.221226.80 — một classify Ship/Vận đơn/search

- POS thật 23/12/2026 (connector chỉ-đọc): 252587 trạng thái 2 Đã gửi hàng, ghi chú rỗng, chưa đối tác — ở Đơn của tôi là đúng, không phải đơn hủy. 252622 trạng thái 9 Chờ chuyển hàng, ghi chú rỗng, chưa đối tác — hồ chung + Vận đơn gán được.
- Claim POS 2 đọc trực tiếp đúng mã (đệm 15 giây): POS chuyển 6/7 thì rời Đơn của tôi/hồ/gán, không Chụp ảnh/xác nhận.
- Snapshot hợp key chờ tối đa 8 giây ở cả hồ Ship và Vận đơn; mã snapshot thấy mà thẻ mù/timeout vẫn hiện Vận đơn dạng thẻ tối thiểu để tìm/gán, không vào hồ chung Ship.
- Client gộp thẻ trùng theo classify máy chủ: Vận đơn chưa gán, hồ chung và tìm mã cùng một nguồn state.orders.
- Nghiệm thu máy thật: Vận đơn tìm 252622 ra 1; số chưa gán = assignable, hồ chung = common; Ship chụp/xác nhận 252587 theo POS 2.

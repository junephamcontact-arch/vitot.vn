# Checklist v2.201226.94 — dọn mã NGHI cũ còn sót

Ngày: 21/12/2026

## June chỉ ra
- Sau v91 vẫn còn ô Nghỉ trên lịch tuần.

## Nguyên nhân
- Ô đó mang mã ca NGHI của mặc định cũ. V91 mới dọn mode off, chưa dọn mã NGHI nên ô lịch tuần/tháng và hàng TỔNG vẫn coi là nghỉ.

## Đã sửa
- Mã NGHI được chuẩn hóa thành chưa đăng kí ngay tại nguồn đọc mã ca: hiện giờ làm mặc định, tính Đang làm ở lịch tuần, lịch tháng và hàng TỔNG.
- Chỉ P Nghỉ phép và Đ Nghỉ đột xuất mới là nghỉ thật.

## Nghiệm thu
- Không còn ô Nghỉ thường trên lịch; ô P/Đ giữ nguyên.

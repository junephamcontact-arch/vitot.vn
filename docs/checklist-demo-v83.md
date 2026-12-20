# Checklist v1.201226.83

- Hà Thị Kim chấm vào khoảng 08:00 ngày 20/12/2026 nhưng hiện 00:58: mốc workflow lưu ISO UTC, giao diện cũ cắt nguyên `00:58` thay vì đổi sang Asia/Bangkok.
- Mốc ISO có `Z`/offset nay đổi sang Asia/Bangkok khi hiển thị và khi xác định ngày công; `00:58Z` hiện `07:58`.
- Giờ trần `HH:mm` và datetime không offset giữ nguyên vì đó là giờ Bangkok đã lưu; không cộng 7 giờ oan, không sửa dữ liệu thật.
- Hôm nay/hôm qua, lịch tháng và giờ chấm tức thời trên giao diện dùng Asia/Bangkok, không phụ thuộc múi giờ thiết bị/máy chủ.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

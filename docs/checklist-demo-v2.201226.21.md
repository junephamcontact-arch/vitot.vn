# Checklist v2.201226.21

Local, chưa đẩy GitHub/deploy, June chưa nghiệm thu máy thật.

- Ship vẫn song song POS: hồ 8/9, SSE trạng thái POS, webhook nếu Admin bật, poll status-only dùng chung khi chưa webhook.
- Kho, Sale và bộ phận khác độc lập Neon; thao tác thành công phát tín hiệu delta nhỏ theo scope, màn đang mở chỉ nạp đúng phần đổi.
- Thêm kênh `/api/realtime/events`: auth mọi bộ phận, lọc audience/Admin, gộp burst 300ms, phát lại delta lỡ khi nối lại, payload không chứa khách/SĐT/tiền/PIN/key.
- Client một EventSource, debounce theo scope, tab ẩn xếp hàng, đứt kênh nối lại giãn dần và poll dự phòng chọn lọc.
- `vitotReloadData(scope)` chỉ kéo dataset liên quan; thao tác Ship/Kho/Sale/chấm công không còn kéo toàn bộ dữ liệu sau mỗi lần lưu.
- Khi realtime nối, poll cân/thông báo/lịch/online/giám sát Ship giãn; đứt realtime tự về nhịp cũ.

## Nghiệm thu máy thật chờ June
- Hai máy Sale/Kho: Sale tạo phiếu cân, Kho thấy/loa gần như ngay; Kho cân xong Sale thấy kg/ảnh.
- Hai máy Ship/Vận đơn: gán/giữ/xác nhận đơn, màn còn lại cập nhật không tải lại trang; POS đổi trạng thái.
- Sửa lịch/báo cáo/phiếu Kho: máy còn lại thấy phần đổi, không mất cuộn/bộ lọc/ô đang nhập.
- Tắt mạng một máy rồi mở lại: dữ liệu bù đúng phần liên quan, không tải toàn bộ.

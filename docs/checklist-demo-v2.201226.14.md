# Checklist v2.201226.14

Cài đặt thi hành thật phía client. Local, chưa đẩy GitHub/deploy, June chưa nghiệm thu máy thật.

## Hồ sơ cá nhân (P0)
- Lưu hồ sơ gửi body trực tiếp qua vitotApiFetch, máy chủ nhận đúng họ tên/SĐT/ngày sinh/Gmail/địa chỉ.
- Cache hồ sơ theo đúng tài khoản; đăng xuất/hết phiên/đổi user xóa cache và hồ sơ đang hiện, đáp về muộn của user cũ không áp lên user mới.
- Chỉ áp hồ sơ khớp mã nhân sự (hoặc tên + bộ phận) của tài khoản đang đăng nhập.

## Lưu Cài đặt
- Vận hành đủ khóa wifiRequire/wifiName/wifiIp/otCapMonthHours/companyLat/companyLng; Bảo mật có ipAllowlist.
- Nạp Cài đặt ghi state.ipAllowlist và công đoạn/định mức vào khoSettings; bỏ định mức mẫu mặc định.
- Lưu từng mục chỉ gửi khóa Admin đã chạm; Phân quyền chạm permLevels thì gửi cả levels.
- Thêm/xóa IP sửa nháp ipAllowlist + hiện Chưa lưu, bấm Lưu bảo mật mới áp dụng; Thêm IP hiện tại lấy myIp thật từ máy chủ.

## Thi hành cho mọi tài khoản
- Nạp GET /api/runtime-policy cho mọi user; tự đăng xuất khi không dùng có cảnh báo 60 giây kèm nút Tiếp tục sử dụng.
- Tắt Cập nhật ngay thì có bản mới không tự tải lại giữa ca (0387 đọc runtime policy, chờ policy nạp tối đa ~10 giây).
- Tắt Loa Kho báo phiếu cân thì loa cân im hẳn, banner/toast phiếu cân vẫn hiện.
- Giao diện sáng/tối nhớ theo máy, tải lại trang giữ nguyên.

## Bảo mật thật (chỉ Admin thật)
- Mở Cài đặt nạp yêu cầu quên PIN, thiết bị, tài khoản đang online và IP hiện tại từ máy chủ; bỏ dữ liệu mẫu.
- Cấp/từ chối PIN tạm và cấp PIN tạm trực tiếp gọi legacy thật, PIN hiện một lần kèm Sao chép.
- Thiết bị bị chặn: Duyệt = đổi sang thiết bị chính; thiết bị chính: Thu hồi = gỡ thiết bị, đều qua att/devices/decide.
- Đăng xuất phiên gọi force-logout thật; Kiểm tra đọc số cân gọi weigh/read-scale/test thật và hiện đúng kết quả máy chủ.
- Phân quyền từng người chỉ chọn Quản lí bộ phận/Nhân viên.
- Thêm công đoạn/định mức lưu business stages/norms qua /api/settings, tải lại giữ nguyên.
- Đổi tên mục menu chỉ Admin thật; Giám đốc/nhân viên không mở được menu đổi tên.

## Nghiệm thu máy thật chờ June
- Sửa hồ sơ cá nhân, tải lại và đăng nhập tài khoản khác trên cùng máy kiểm tra không lẫn hồ sơ.
- Lưu từng mục Cài đặt, tải lại kiểm tra wifi/tọa độ/IP/phân quyền giữ đúng; sửa một khóa không ghi đè khóa khác.
- Để app không thao tác tới cảnh báo 60 giây, bấm Tiếp tục; tắt cập nhật ngay/loa cân rồi kiểm tra bản mới và phiếu cân.
- Duyệt PIN tạm, đổi/thu hồi thiết bị, đăng xuất phiên, thêm IP hiện tại tại văn phòng, thêm công đoạn/định mức.

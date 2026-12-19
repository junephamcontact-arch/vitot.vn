# Checklist v1.201226.30 — Đăng nhập user + diff M1 Jensen Huang V005

- Nguồn: Drive `03_CHO_DUYET/M1-JENSEN-HUANG_DANG-NHAP_DIFF-V005.patch` + báo cáo V005 (00:00 20/12/2026), đã duyệt và gộp vào nền v29.
- Nguyên nhân gốc nặng nhất: `/api/auth/loc-verify` chỉ chuyển `{status}` lên app cũ, cắt tọa độ — user bị cổng vị trí đăng nhập đúng PIN vẫn kẹt màn Cần bật vị trí. Đã chuyển đủ lat/lng/acc/ts.
- Thêm alias bộ phận: `quantritoiuu` (Quản trị & Tối ưu), fallback `deptLabel`, `giaohang` (Giao hàng → Ship).
- Cookie phiên hỏng không còn 500; lỗi kỹ thuật upstream làm sạch trước khi hiện nhân viên, giữ code/attemptsLeft/lockMinutesLeft.
- Đổi PIN kiểm tra phía server: PIN hiện tại 4–6 số, PIN mới đúng 6 số, khác PIN hiện tại.
- deviceId dự phòng cookie 1 năm khi localStorage bị chặn; hâm nóng upstream khi mở màn PIN (chỉ đọc danh sách bộ phận, không gửi PIN).
- Kiểm mock upstream local: 18/18 PASS — đăng nhập + /me Admin/Sale/Quản trị/Ship/HCNS/Kế toán tổng hợp đúng bộ phận, cổng vị trí chuyển tọa độ 200, mustChangePin, PIN mới yếu 400, PIN sai 401 + attemptsLeft, cookie hỏng 401, healthz v1.201226.30.
- `npm run build` đạt 13 bộ phận/187 lượt màn, 54 CSS + 390 JS.
- Chưa đẩy GitHub/deploy theo lệnh; June chưa nghiệm thu máy thật. PIN thật/thiết bị/vị trí phía app cũ vẫn do app cũ quyết định.

# Checklist v2.221226.46 — Thiết bị, sidebar, breadcrumb, biểu đồ, Sale

June chốt 08:15 23/12/2026, sửa một đợt, chưa push.

## Đã sửa

1. **Thiết bị:** bỏ duyệt thiết bị chấm công; đăng nhập đúng PIN tự ghi nhận thiết bị đang dùng, đổi trình duyệt cùng máy không tạo việc duyệt Admin; đăng nhập nơi mới đá phiên cũ nên không đăng nhập 2 thiết bị cùng lúc; Ship miễn đăng ký. API chỉ trả thiết bị đang dùng, `pendingDevices/blockedDevices` rỗng; approve/replace/reject bị từ chối. Admin còn Thu hồi thiết bị đang dùng khi cần bảo mật.
2. **Sidebar HCNS:** chỉ một mục con đang chọn + một nhóm cha chứa nó; trùng route ưu tiên nhóm đang mở; cấp con bỏ icon, chuẩn cha/con PC/Drawer; tabbar mobile một mục.
3. **Cài đặt/Bảo mật & thiết bị:** bỏ biểu đồ đo ở mọi màn `cai-dat*`, giữ chức năng và cảnh báo gọn PIN/IP/kết nối.
4. **Breadcrumb:** từng cấp là nút bấm quay lại, ví dụ Admin > Kinh doanh > Sale: Admin về trang chủ Admin, Kinh doanh về Sale (`kd-sale`), cấp cuối ở màn hiện tại.
5. **Sale:** form tự tính Tỉ lệ chốt = Đơn lead mới ÷ Lead × 100 và GTTB = Doanh thu ÷ Tổng đơn, mẫu số 0 hiện —; bảng Admin thêm hai cột, dòng TỔNG tính lại từ tổng tử/mẫu khi lọc; biểu đồ Sale hiện doanh thu từng Sale theo % tổng doanh thu đã nộp, bỏ tỉ lệ chưa nộp.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.46/harness.mjs`: **32 PASS, 0 FAIL** (gồm PC1280/mobile390 layout guards, ví dụ 19/64 = 29,7%, GTTB 18.400.000/21 = 876.190đ).
- `npm run check` đạt 528 file/13 bộ phận.
- `npm run build` đạt 200 lượt màn, 80 CSS + 450 JS.
- Chưa push/deploy, chưa nghiệm thu máy thật.

## June nghiệm thu sau khi bản lên

1. Nhân viên đổi trình duyệt cùng máy đăng nhập đúng PIN: vào thẳng, Admin không có việc duyệt thiết bị; máy/trình duyệt cũ bị đăng xuất.
2. Ship đăng nhập máy khác: không bị đăng ký/duyệt thiết bị, phiên cũ bị đá.
3. HCNS PC/mobile chuyển các mục trùng route: chỉ một mục sáng, một nhóm cha sáng.
4. Cài đặt > Bảo mật & thiết bị: không biểu đồ đo, cảnh báo PIN/IP còn gọn.
5. Admin > Kinh doanh > Sale bấm từng cấp breadcrumb quay lại đúng cấp.
6. Sale nhập Lead/Đơn lead mới/Doanh thu/Tổng đơn: tỉ lệ chốt + GTTB tự nhảy; bảng Admin và biểu đồ % tổng khớp số.

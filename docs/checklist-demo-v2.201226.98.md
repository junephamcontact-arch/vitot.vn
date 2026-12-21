# Checklist v2.201226.98 — cập nhật nền im lặng tuyệt đối

## June chốt 21/12/2026
- Cập nhật nền, màn hình người dùng không thấy gì hết, áp dụng mọi người dùng kể cả Admin.
- Không overlay, banner, toast, loading, màn “Đang cập nhật/Đã cập nhật”, không nháy/trắng màn trên màn đang dùng.
- Không tự reload giữa thao tác, camera, form đang nhập, modal hoặc ghi dữ liệu đang bay.

## Cơ chế
- Kiểm bản mới bằng `GET /api/version` thật nhẹ, không kéo health/Neon/POS; lần đầu sau 45 giây, sau đó 15 phút/lần, focus/quay lại tab tối thiểu 5 phút/lượt, chỉ trong khung 08:00–21:00 Asia/Bangkok.
- Có bản mới chỉ xếp hàng chờ + tải index/asset JS/CSS có hash vào cache nền và `registration.update()` cho service worker; không chạm DOM màn đang dùng.
- Chỉ kích hoạt khi người dùng tự chuyển màn, tab ẩn đủ 30 giây và không bận, màn đăng nhập trống, đăng nhập lại/mở app lần sau. Màn đang nhìn không tự reload.
- Camera live, ghi dữ liệu đang bay chặn kích hoạt; form focus/nháp/modal chặn kích hoạt nền.
- Kích hoạt tại đích chuyển màn, ẩn overlay ngay từ head trước khi body vẽ, khôi phục route/cuộn/nháp/focus; nháp phiên được giữ qua chuyển màn SPA và áp lại tối đa 10 giây nếu render dữ liệu ghi đè, dừng khi người dùng chạm/gõ.
- Kiểm version lỗi hoặc máy chủ đang restart: im lặng thử lại sau 5 phút, không overlay/toast.
- Cài đặt đổi nhãn thành “Cập nhật nền im lặng”; tắt công tắc thì không tải/kích hoạt nền, bản mới chỉ vào khi mở app tự nhiên. Admin chỉ xem version ở sidebar/Cài đặt như hiện có, không màn cập nhật chắn.

## Kiểm chứng local
- Harness Mobile 390 mô phỏng trang đầu v97, bản mới v98 xuất hiện giữa form đang focus/nháp: asset tải nền, 0 overlay, 0 toast cập nhật, 0 reload, nháp/focus giữ nguyên.
- Thêm camera live + ghi dữ liệu đang bay rồi bấm chuyển màn: 0 document reload, kích hoạt bị chặn; chuyển màn SPA bình thường, pending giữ nguyên.
- Hết camera/ghi, người dùng tự chuyển về Phiếu cân: đúng 1 document load tại đích, overlay thấy 0 mẫu, toast cập nhật 0, version thành v2.201226.98, pending xóa, nháp tìm kiếm khôi phục `CAN-211226`, 0 lỗi JS.
- Báo cáo: `~/workspace/kiem-tra-vitot-vn-v2.201226.98/report.json`; ảnh sau chuyển màn cùng thư mục.
- `npm run check` và `npm run build` đạt ở lượt kiểm cuối.
- Chưa push/deploy trong nhiệm vụ này; June chưa nghiệm thu máy thật.

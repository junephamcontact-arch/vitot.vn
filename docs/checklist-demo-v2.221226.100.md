# Checklist v2.221226.100 — Đã nhận ghi/ẩn ngay, POS đổi trạng thái app tự cập nhật

## June chốt 23/12/2026
- POS đã chuyển Đã nhận nhưng app chờ 20 giây báo lỗi, ví 0, đơn không ghi nhận.
- Muốn ghi luôn và ẩn luôn không phải chờ dữ liệu.
- POS thay đổi trạng thái là app thay đổi ngay, không ấn load lại/chuyển tab, tự động cập nhật.

## Đã sửa đúng điểm
- Ấn Đã nhận: ẩn thẻ + tính COD/phí vào ví ngay trên máy trước khi API trả; bản ghi bền theo tài khoản/ngày để tải lại không hiện lại/cộng trùng.
- Timeout/mất đáp: giữ ẩn/ví, không báo lỗi 20 giây, thử lại confirm idempotent nền; mở Ví/app còn pending thì gọi lại. Lỗi POS dứt khoát (chưa Đã gửi/thiếu key/kết quả khác) mới hoàn tác thẻ/ví và báo đúng lỗi.
- Máy chủ confirm: không ensure/backfill/đọc Neon trước POS; ghi status một lần bằng Key riêng Ship, POS xong trả ngay. Xóa claim Neon/deliveries/sổ/đối soát/partner_fee chạy nền một job/đơn, thử lại 0/5/15/30/60 giây, idempotent theo mã đơn. POS đã Đã nhận do lượt trước timeout/restart trả already + kích hoạt ghi sổ nền.
- Ví gộp bản ghi máy với sổ Neon theo mã đơn; sổ có dòng thì bỏ bản máy, không cộng trùng.
- Realtime: màn Ship/Vận đơn/Admin-màn-Ship đang mở thì SSE + hub poll POS 5 giây dùng chung chạy cả ngoài 21:00; tab ẩn/đóng màn dừng. SSE đứt poll dự phòng 15 giây. Restart/chữ ký lạ nạp tươi; snapshot đầu sau restart phát delta; đơn removed/rời 8/9/2 hẹn tải delta; probe đơn 8/9/2 đệm 15 giây.
- Không đụng Hủy/Hoàn/Hoàn 1 phần, giữ/hủy giữ, gán/gỡ, hồ chung ghi chú, giao diện.

## Đường truyền
- Hub: một lượt snapshot POS trường tối thiểu/5 giây dùng chung khi có màn Ship/Vận đơn mở, không nhân theo người xem, không qua Neon. Ngoài 21:00 chỉ phát sinh khi màn còn mở; đóng màn/tab ẩn dừng.
- Điện thoại: SSE delta thẻ thay đổi + delta hồ theo poolRev sau 150ms, không tải lại toàn 250 đơn/load lại trang.
- Probe đọc bù: đệm 8/9/2 rút 60→15 giây, chỉ mã key list mù trong cửa sổ 240 mã; cache hit không gọi POS, mã active mù có thể phát sinh thêm lượt get nhỏ máy chủ–POS, không qua Neon.
- Confirm retry chỉ khi timeout/mất mạng, tối đa 3 lượt giãn 5/15 giây trong phiên + lượt mở Ví/app nếu còn pending; server idempotent không ghi POS/sổ trùng.

## Kiểm chứng
- Harness v100: 19 PASS, 0 FAIL — optimistic trước API, bấm đúp, timeout giữ ví không toast, lỗi dứt khoát hoàn tác, server trả ngay/sổ nền, SSE ngoài 21:00, restart/removed/probe.
- `npm run check`: đạt 541 file/13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 85 CSS + 456 JS.
- [ ] Máy thật Lê Tuấn Sơn ngoài 21:00: mở Đơn của tôi, POS đổi 8→9→2 app tự nhảy không chạm tab; ấn Đã nhận ẩn + ví cộng ngay, POS Đã nhận, sổ đối soát có một dòng.
- [ ] Vận đơn/Admin màn Ship mở ngoài 21:00 thấy cùng thay đổi; đóng màn không còn poll.

# Checklist v2.221226.69 — Hố chờ Vận đơn khi POS đã Đã gửi hàng

June báo 23/12/2026 ảnh Đơn của tôi 252558/252517/252229: hiện “Trạng thái không đúng, liên hệ Kho”, chưa chụp đã hiện 4 nút kết quả, POS thực tế Đã gửi hàng. Sửa local, chưa push.

## Nguyên nhân

- Quét thẻ Đã gửi hàng giới hạn 3 trang/timeout phụ có thể hụt claim đang giữ; máy chủ dựng thẻ snapshot `status: null` + nhãn trạng thái không đúng.
- Client suy `stage: sent` thành POS 2, nên claim không còn `vandon-wait` mở 4 nút dù trạng thái thẻ chưa chắc chắn/chưa chụp.
- Sổ lịch sử còn `vandon-wait` chưa `proofAt` nhưng claim hiển thị có thể bị dựng thành `reserve` qua đối chiếu ghi chú.

## Luồng đúng

- [ ] POS 2 Đã gửi hàng hiện nhãn **Đã gửi hàng**, không hiện “Trạng thái không đúng, liên hệ Kho”.
- [ ] Hố chờ Vận đơn chưa chụp (`vandon-wait`, chưa `proofAt`) chỉ hiện **Chụp ảnh**, kể cả POS đã Đã gửi hàng.
- [ ] Ship chụp ảnh xong, ghi POS bằng Key POS riêng và chuyển `reserve`; POS 2 mới hiện 4 nút Đã nhận/Hủy/Hoàn/Hoàn 1 phần.
- [ ] Luồng cũ giữ nguyên: giữ/quét/chụp ở POS 8/9 không hiện 4 nút; POS 2 theo claim hợp lệ mới xác nhận.
- [ ] Thẻ snapshot không biết trạng thái không tự suy ra Đã gửi hàng và không mở kết quả.
- [ ] Claim thiếu thẻ POS được bù trạng thái 8/9/2 từ snapshot trạng thái dùng chung; không tăng polling.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.69/harness.mjs`: 10 PASS, 0 FAIL.
- `npm run check` + `npm run build`: xem kết quả chạy kèm báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

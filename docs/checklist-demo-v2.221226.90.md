# Checklist v2.221226.90 — Nền 250 đơn, đẩy ngay, khóa hủy giữ Đã gửi hàng

June chốt 21:14 23/12/2026: app thao tác gần như trực tiếp POS, nền máy chủ giữ tối đa 250 đơn (5 Ship × ~50), Neon chỉ claim giữ/gán + kết quả/COD sau POS.

## Đã sửa
- Một nền RAM máy chủ dùng chung Ship/Vận đơn tối đa **250 đơn POS 8/9/2**; snapshot/assemble/thẻ hồ/client cache đều khóa trần, ưu tiên đơn đang claim/hố chờ rồi mã mới nhất. Đơn claim ngoài 250 vẫn đọc trực tiếp đúng mã khi dựng Đơn của tôi/xác nhận; claim bền ở Neon không mất.
- Hub SSE một lượt kéo POS dùng chung mỗi **5 giây** khi có màn Ship/Vận đơn mở trong khung 08:00–21:00, không giãn 15/30 giây, không nhân theo người xem. Delta gồm trạng thái/ghi chú/đối tác/mốc cập nhật; client tải delta `since=poolRev` ngay sau 150ms, bỏ gộp 12 giây cho lượt SSE, không cần ấn tab.
- Neon không lưu nền hồ: snapshot không ghi Neon. Neon Ship chỉ claim giữ/gán/hố chờ và sổ/ví/COD/đối soát sau khi POS ghi kết quả thành công.
- Đơn của tôi POS **Đã gửi hàng** không hủy giữ/thay đổi/đổi Ship được ở client Ship, Vận đơn và backend; ấn báo đúng **“Trạng thái Đã gửi hàng không hủy giữ được.”** Backend chặn trước xóa claim/ghi ghi chú/Neon, claim giữ nguyên.
- Hồ chung chuyển **Đã gửi hàng** ẩn ngay ở delta client và classify máy chủ; chỉ đơn có Ship giữ mới ở Đơn của tôi.

## Đường truyền
- Máy chủ–POS: một lượt snapshot trường tối thiểu dùng chung/5 giây khi có màn Ship/Vận đơn mở; incremental theo mốc cập nhật, probe dải mã chỉ khi anchor đổi/quá 60 giây. Không qua Neon, không nhân theo 5 Ship/Vận đơn.
- Máy chủ–điện thoại: SSE tín hiệu/delta nhỏ + tải delta hồ theo `poolRev`, chỉ thẻ thay đổi; không tải lại toàn 250 đơn mỗi lượt.
- Ngoài khung 08:00–21:00 hub/SSE nền vẫn dừng; mở/bấm tab vẫn đọc chủ động như v89.

## Kiểm chứng
- Harness v90 17 PASS; `npm run check`; `npm run build`.
- [ ] Máy thật: đơn POS 8/9 mới tự nhảy Đơn chờ lấy/Vận đơn trong vài giây, không ấn tab.
- [ ] Đơn hồ chung chuyển Đã gửi hàng tự ẩn; đơn đang giữ chuyển Đã gửi hàng ở Đơn của tôi, ấn Hủy giữ báo đúng câu và đơn không rời.
- [ ] Vận đơn hủy gán/đổi Ship đơn Đã gửi hàng bị chặn cùng câu.
- [ ] Panel truyền Neon sau live so mốc 100 MB/ngày.

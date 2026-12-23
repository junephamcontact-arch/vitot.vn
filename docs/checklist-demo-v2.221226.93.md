# Checklist v2.221226.93 — Nút hành động thực hiện luôn

June chốt tối 23/12/2026: tất cả nút hành động Ship/Vận đơn thực hiện luôn, không chờ; Đã nhận chỉ một lần gọi POS.

## Đã sửa
- Đã nhận: dùng trạng thái/phí client, nền 250 đơn hoặc cache đã biết; đúng một `pos_order_write` chuyển Đã gửi hàng -> Đã nhận, kèm `partner_fee` còn thiếu trong cùng lượt. POS thành công mới lưu Neon sổ/ví/COD/đối soát và xóa claim song song. Không đọc cổng thừa, đọc lại, ghi phí/ghi chú lượt riêng, race timeout hay hàng ghi bù.
- Hủy/Hoàn/Hoàn 1 phần: một lượt ghi lý do vào ghi chú POS bằng Key Ship riêng; thành công mới lưu Neon/đối soát/báo Vận đơn song song.
- Giữ/quét: kiểm tra kết quả cũ và thẻ POS song song; thẻ nền/cache dùng ngay; ghi tên Ship một lượt POS, không đọc lại/thử lại/hàng đợi khóa đơn.
- Hủy giữ/gỡ: trạng thái đã biết dùng ngay; ghi đè `Hủy giữ lúc HH:mm` một lượt POS; bỏ race 2,5 giây, đọc sổ 20 dòng, hẹn kiểm chứng 5/20/60 giây, retry ghi bù. Đã gửi hàng vẫn báo `Trạng thái Đã gửi hàng không hủy giữ được.`
- Vận đơn gán: bỏ reconcile toàn bộ và đọc POS thừa khi thẻ nền/cache đã có; đơn độc lập xử lí song song, claim vẫn chèn nguyên tử. Hộp gán mở ngay, danh sách Ship nạp song song.
- Admin/Vận đơn xác nhận loạt Đã nhận và xác nhận lịch sử: xử lí song song; Đã nhận một lượt POS/đơn, không đọc lại/ghi phí riêng.
- Giữ khóa bấm đúp client và backend; lượt trùng báo `Đang xử lí, thử lại.` ngay, không xếp hàng chờ. Lỗi POS giữ nguyên đơn, mở nút thử lại; lỗi Neon sau POS báo chưa lưu đủ sổ, thử lại.

## Kiểm chứng
- Harness v93: 19 PASS, 0 FAIL.
- `npm run check`; `npm run build`.
- [ ] Máy thật Ship: Đã nhận đơn Đã gửi hàng chuyển POS Đã nhận ngay một lượt, phí ĐVVC có trong cùng lượt nếu còn thiếu, ví/COD hiện sau.
- [ ] Hủy/Hoàn/Hoàn 1 phần ghi lý do POS và rời Đơn của tôi ngay.
- [ ] Giữ/quét vào Đơn của tôi; hủy giữ quay Đơn chờ lấy và giữ lại được; Đã gửi hàng không hủy giữ.
- [ ] Vận đơn gán một/nhiều đơn, đổi Ship, gỡ đơn; bấm đúp không tạo hai kết quả.

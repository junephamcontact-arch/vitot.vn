# Checklist v2.221226.77 — Chuẩn trạng thái Ship theo POS

Test v76: tab/tải lại/Vận đơn đạt, nhưng 252587 POS Đã gửi hàng
app hiện Đang đóng hàng, không thấy Chụp ảnh. Sửa local, chưa push.

## Nguyên nhân gốc

- Claim thiếu thẻ trong lượt quét POS 8/9/2: đơn partner rỗng có
  thể ngoài tầm nhìn list của Key Ship/key đọc hồ, quét POS 2 giới
  hạn trang/timeout cũng có thể hụt.
- Khi thiếu thẻ, máy chủ lấy `holdFromStatus` lúc nhận hoặc
  snapshot sổ cũ làm trạng thái hiện tại. 252587 giữ từ POS 8 nên
  POS đã sang 2 vẫn hiện Đang đóng hàng.
- Admin/Vận đơn xem Đơn của tôi bị nhánh watch nuốt toàn bộ nút,
  không hiện bước Chờ Ship chụp ảnh nên test không phân biệt được
  thiếu nút thật với chỉ-theo-dõi.

## Luồng chuẩn 8/9/2

- [ ] POS là nguồn trạng thái duy nhất; claim/holdFromStatus/
      snapshot chỉ là lịch sử, không suy trạng thái hiện tại.
- [ ] Hồ chung: POS 8/9, chưa claim, không ghi chú nội bộ.
- [ ] Hố chờ Vận đơn/reserve chưa chụp: Đơn của tôi đúng Ship,
      chỉ Chụp ảnh kể cả POS 2; chụp xong ghi tên Ship POS bằng
      Key POS riêng.
- [ ] POS 8 đã chụp: Chờ đóng hàng xong, chưa mở kết quả.
- [ ] POS 9 đã chụp: Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển.
- [ ] POS 2 + đã chụp hoặc scan cầm hàng trực tiếp: mở Đã nhận/
      Hủy/Hoàn/Hoàn 1 phần; bấm kết quả đọc POS tươi bằng Key
      Ship riêng, ghi POS, app ghi sổ/ví/đối soát.
- [ ] Claim thiếu thẻ quét: đọc trực tiếp đúng mã bằng Key POS
      riêng của Ship đang giữ, rồi key đọc hồ; đệm 15 giây, gộp
      lượt đang bay, lô tối đa 5, không tăng polling nền.
- [ ] Đọc trực tiếp không thấy: snapshot trạng thái dự phòng;
      vẫn không biết thì status null + Trạng thái không đúng,
      liên hệ Kho, reserve/hố chờ vẫn hiện Chụp ảnh cho Ship.
- [ ] Cùng mã ở đệm 8/9/2: mốc POS mới nhất thắng; thiếu mốc thì
      thứ hạng 2 > 9 > 8.
- [ ] Admin/Vận đơn chỉ theo dõi: Chờ Ship chụp ảnh / chờ Kho /
      Đã gửi hàng — chờ Ship xác nhận, không thao tác thay Ship.
- [ ] Diag `poolDiag.flows.mineStatusById` +
      `mineStatusSourceById` phân biệt direct-pos/status-snapshot.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.77/harness.mjs`:
  16 PASS, 0 FAIL, gồm 252587 POS 2 reserve chưa chụp phải
  proofRequired, POS 9 hố chờ, POS 8 đã chụp chờ Kho, POS 2 đã
  chụp mở kết quả, status null không suy nhãn.
- `npm run check` + `npm run build`: xem báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

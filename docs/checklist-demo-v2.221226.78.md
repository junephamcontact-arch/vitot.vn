# Checklist v2.221226.78 — Chụp ảnh mở xác nhận Ship

Ảnh June 15:47 ngày 23/12/2026: 252587 Đã gửi hàng, Ship chụp
báo "Chưa ghi được ảnh đơn 252587, thử lại sau", không nút xác
nhận. Sửa local, chưa push.

## Nguyên nhân gốc

- Đơn partner rỗng có thể ngoài tầm nhìn Key POS riêng của Ship
  đang giữ. Đường ghi tên Ship chỉ đọc ghi chú/đọc lại kiểm chứng
  bằng chính key đó; không đọc được thì trả
  `SHIP_KEY_CANNOT_READ_ORDER`/`SHIP_KEY_WRITE_UNVERIFIED`, máy chủ
  không ghi `proofAt`, client không mở xác nhận.
- Client chỉ nhận diện một phần mã lỗi POS; các mã đọc/ghi/kiểm
  chứng còn lại rơi nhánh chung, thẻ kẹt `proofPending`, không
  hiện lại Chụp ảnh rõ ràng và không mở kết quả.
- Cổng xác nhận/ghi trạng thái cũng chỉ đọc kiểm chứng bằng key
  người giữ; key alias ID/tên ở chụp và xác nhận chưa đồng nhất.

## Luồng chuẩn không kẹt

- [ ] Hồ chung POS 8/9 không ghi chú -> Vận đơn gán hố chờ hoặc
      Ship giữ/quét -> Đơn của tôi đúng Ship.
- [ ] Hố chờ/reserve chưa chụp chỉ Chụp ảnh kể cả POS 2.
- [ ] Chụp: ảnh lưu máy Ship 3 ngày, không Drive; máy chủ ghi
      đúng một dòng Ship bằng Key POS riêng của Ship đang giữ.
- [ ] Key riêng không đọc được đơn partner rỗng: key Ship đọc hồ
      chỉ đọc ghi chú hiện tại + đọc lại kiểm chứng; tuyệt đối
      không ghi POS bằng key đọc hồ/Admin/key chung.
- [ ] Ghi tên kiểm chứng xong mới ghi `proofAt`; đáp máy chủ trả
      `posStatus` + `resultReady`, client áp ngay và vẽ lại.
- [ ] POS 8 đã chụp chờ đóng hàng; POS 9 đã chụp chờ Kho chuyển;
      POS 2 + đã chụp mở Đã nhận/Hủy/Hoàn/Hoàn 1 phần.
- [ ] Bấm kết quả: cổng đọc POS tươi key riêng, key đọc hồ chỉ
      đọc dự phòng; ghi trạng thái/lý do bằng key riêng, đọc lại
      kiểm chứng key riêng rồi key đọc hồ; app ghi sổ/ví/đối soát.
- [ ] Mọi mã lỗi key/POS/claim: hiện lại Chụp ảnh + Thử lại,
      không báo chụp xong giả, không kẹt proofPending.
- [ ] Key POS theo đúng người (alias ID/tên) dùng thống nhất ở
      chụp, Đã nhận, Hủy/Hoàn/Hoàn 1 phần.
- [ ] Không tăng polling/truyền nền; chỉ thêm lượt đọc đúng một
      đơn tại thao tác khi key riêng không thấy đơn.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.78/harness.mjs`.
- `npm run check` + `npm run build`: xem báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

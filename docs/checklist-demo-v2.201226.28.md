# Checklist v2.201226.28 — Ship xác nhận ghi luôn, không chờ POS

June 20/12/2026: Ship xác nhận ghi luôn không chờ POS. Giữ đơn chụp ảnh mới hiện nút, quét hiện luôn. Có nút xác nhận không khóa. Giữ/quét ghi Ship vào ghi chú nội bộ, hủy giữ xóa.

## Đã sửa

- Đã nhận/Hủy/Hoàn/Hoàn 1 phần khi nút đã hiện: ghi sổ Ship + đối soát COD/phí ngay, trả kết quả ngay; POS ghi trạng thái/ghi chú Ship/phí ở nền qua hàng chờ, Ship không chờ POS.
- Xác nhận một loạt đơn Đã gửi hàng cũng ghi sổ ngay từng đơn, POS ghi nền, không đọc/ghi POS tuần tự trong lượt bấm.
- Giữ đơn bằng nút: chưa chụp ảnh chỉ hiện Chụp ảnh; chụp xong hiện luôn 4 nút, ảnh lưu nền.
- Quét trực tiếp: hiện luôn 4 nút, kể cả đơn trước đó đang Giữ bằng nút chưa chụp ảnh.
- Nút đã hiện không bị khóa lại vì mất mạng, ảnh chưa gắn Drive/Neon, POS chậm/lỗi, thiếu Key POS hoặc trạng thái POS lệch.
- Giữ/quét/Vận đơn gán ghi đúng một dòng `Ship: <tên> - <SĐT>` vào ghi chú nội bộ POS ở nền, giữ ghi chú cũ, không trùng.
- Hủy giữ: đơn rời Đơn của tôi ngay; dòng Ship trong ghi chú nội bộ POS được xóa nền và tự thử lại nếu POS lỗi.
- Bản này gồm cả v2.201226.27 local: tải lại trang giữ màn/dữ liệu cũ tới khi dữ liệu mới sẵn sàng.

## June/Ship nghiệm thu máy thật

- [ ] Giữ đơn Chờ chuyển hàng: chưa ảnh chưa có 4 nút; chụp ảnh xong 4 nút hiện ngay.
- [ ] Quét trực tiếp đơn Chờ chuyển hàng: 4 nút hiện ngay, không cần ảnh.
- [ ] Quét lại đơn đang Giữ bằng nút chưa ảnh: 4 nút hiện ngay.
- [ ] Bấm Đã nhận/Hủy/Hoàn/Hoàn 1 phần: thẻ rời Đơn của tôi ngay, đối soát COD/phí có dòng; POS tự đổi trạng thái ở nền.
- [ ] Mất mạng lúc chụp/tải ảnh: nút xác nhận vẫn hiện và bấm được, không còn Chờ gắn ảnh.
- [ ] Giữ/quét: ghi chú nội bộ POS có đúng một dòng Ship tên + SĐT.
- [ ] Hủy giữ bằng dấu X: đơn quay về hồ và dòng Ship trong ghi chú nội bộ POS bị xóa.

## Bổ sung rà soát toàn luồng Ship

- Nút đã hiện là chốt dính: POS đổi trạng thái, nạp lại hồ, SSE, mất mạng hoặc ảnh chưa gắn không khóa/mất 4 nút.
- Quét/Giữ đơn hiện ngay trên màn hình; xác nhận từng đơn và một loạt rời Đơn của tôi ngay, gửi máy chủ nền.
- Kết quả Ship mất mạng được giữ trong hàng chờ bền trên máy, tự gửi lại khi có mạng/tải lại; chỉ lỗi dứt khoát mới báo và nạp lại hồ.
- POS sập/thiếu key vẫn Giữ đơn được, chụp ảnh mới hiện nút; ghi chú Ship xếp hàng ghi nền.
- Hủy giữ rời màn hình ngay; xóa dòng Ship trong ghi chú nội bộ chạy nền và tự thử lại.
- Ghi/xóa ghi chú Ship tự thử lại cả sau khi đơn đã có kết quả hoặc đã hủy giữ.
- COD Hoàn 1 phần lưu dạng số, đối soát dùng đúng số đã thu; ghi bù POS bổ sung COD/phí xong đối soát lại bằng số mới.
- Hàng chờ POS chưa tới lượt ghi chỉ chờ thử lại, không tính lỗi thành conflict; conflict đã chốt không tự hồi sinh.

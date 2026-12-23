# Checklist v2.221226.103 — Quét POS 8/9 vào thẳng Đơn của tôi

## June chốt 23/12/2026
- Quét đơn ở ĐANG ĐÓNG HÀNG (8) hoặc CHỜ CHUYỂN HÀNG (9) đều vào hố Đơn của tôi luôn.
- Quay về luồng cũ: đúng trạng thái Đã gửi hàng (2) mới xác nhận được.
- POS 8 báo "Chờ đóng hàng.", POS 9 báo "Liên hệ Kho chuyển trạng thái Đã gửi hàng."

## Đã sửa đúng điểm
- Máy chủ claim nhận mới POS 8+9 (quét = claimMethod scan, pickedAt ngay, ghi tên Ship POS bằng Key riêng như cũ); mọi nhánh claim thành công trả `flow: mine` + `mine: true`, `resultReady` chỉ đúng khi POS 2.
- Phân loại hồ: claim quét ở POS 8/9/2 đều flow mine — Đơn của tôi đúng Ship, không ở hồ chung.
- Client quét thành công gắn thẻ `mine/flow mine`, bỏ dispatchOnly, chuyển thẳng tab Đơn của tôi; stage thẻ cũ lệch mã POS 8/9 không còn chặn quét (máy chủ chốt POS thật).
- Xác nhận giữ nguyên cổng cũ: client + máy chủ chỉ mở kết quả ở POS 2; POS 8 bấm nút báo "Chờ đóng hàng.", POS 9 báo "Liên hệ Kho chuyển trạng thái Đã gửi hàng.", POS 2 không hiện thông báo trạng thái.
- Không đụng giữ/hủy giữ/gán/gỡ/Hủy/Hoàn/ví/phí ĐVVC/ảnh bill/giao diện.

## Đường truyền
- Không thêm lượt kéo POS/Neon: quét dùng đúng lượt claim hiện hành, delta hồ như cũ.

## Kiểm chứng
- Harness v103: 20 PASS, 0 FAIL — gate/message/flow máy chủ thật (8/9 chặn + đúng câu, 2 mở), claim nhận 8+9 trả flow mine, client quét vào Đơn của tôi, thẻ 8/9 resultReady=false, thẻ 2 resultReady=true.
- `npm run check` + `npm run build`: xem báo cáo bàn giao.
- [ ] Máy thật Ship: quét một đơn Đang đóng hàng và một đơn Chờ chuyển hàng, cả hai vào Đơn của tôi ngay; bấm Đã nhận ở 8 báo Chờ đóng hàng, ở 9 báo Liên hệ Kho; Kho chuyển Đã gửi hàng xong xác nhận được ngay không load lại.

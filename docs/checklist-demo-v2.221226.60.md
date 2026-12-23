# Checklist v2.221226.60 — Hố chờ Vận đơn đẩy riêng cho Ship

June chốt 23/12/2026: luồng cũ giữ nguyên. Chỉ thêm hố chờ Vận đơn đẩy riêng + chụp ảnh xong ghi key; Ship tự giữ/quét/hủy/xác nhận cũ không đổi. Sửa local, chưa push.

## Cách hoạt động

- Vận đơn chọn Ship + đẩy đơn Đang đóng hàng (8)/Chờ chuyển hàng (9): app tạo claim `vandon-wait` nguyên tử trên Neon Ship. Đơn vào Đơn của tôi của đúng Ship được chọn với nút **Chụp ảnh**; Ship khác không thấy đơn trên 2 tab chung Đang đóng hàng/Chờ chuyển hàng vì hồ chung lọc mọi claim.
- Trước khi chụp **không ghi POS**: không ghi dòng Ship, không dùng Key POS của Ship nhận, không ghi ĐVVC/partner. Vận đơn đẩy được cả khi Ship chưa có key dùng được; key chỉ xét lúc chụp.
- Ship được chọn bấm **Chụp ảnh** như khi giữ đơn (kể cả đơn còn Đang đóng hàng). Chụp xong máy chủ mới ghi dòng `Ship: tên - SĐT` vào ghi chú nội bộ POS bằng **Key POS riêng của Ship đó**, đọc lại kiểm chứng; thành công mới chuyển claim sang `reserve`, vào Đơn của tôi theo luồng giữ cũ, báo Kho chuyển Đã gửi hàng. Ảnh Drive tải nền gắn sau như cũ; ảnh tải tới trước tín hiệu chụp cũng kích hoạt cùng đường.
- Ghi POS lỗi (chưa key/không giải mã được, key 401, lỗi ghi): đơn giữ nguyên hố chờ, hiện lại nút Chụp ảnh, báo rõ nguyên nhân; không hiện đã nhận giả.
- Quét mã/giữ đơn không lách được hố chờ; chưa chụp thì chưa hiện/chưa ghi 4 nút kết quả kể cả POS đã Đã gửi hàng (2).
- Hủy trước chụp (Ship/Vận đơn/Admin): chỉ nhả claim, không cần Key POS, không ghi POS, đơn 8/9 quay hồ chung. Hủy sau chụp: luồng cũ, dùng Key POS riêng của Ship ghi đè `Đã hủy giữ`.
- Không tăng polling/truyền: dùng delta hồ Ship hiện có (`poolRev`/`since`), đọc thẻ khi đẩy bằng key đọc hồ 1 lượt/đơn như v59.

## Luồng cũ giữ nguyên

- Ship tự giữ đơn từ hồ chung, quét mã, chụp ảnh, hủy giữ, xác nhận Đã nhận/Hủy/Hoàn/Hoàn 1 phần ở POS 2: không đổi.
- Chỉ POS 2 mới mở kết quả/ví như cũ; đơn hố chờ phải chụp kích hoạt trước.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.60/harness.mjs`: 27 PASS, 0 FAIL (hố chờ ẩn hồ chung, trước chụp không ghi POS, chụp + key đạt chuyển reserve, key lỗi giữ hố chờ, hủy trước/sau chụp, thẻ mobile Chụp ảnh, delta giữ nguyên, version).
- `npm run check`: 541 file/13 bộ phận. `npm run build`: 200 lượt màn, 85 CSS + 456 JS.
- Chưa push/deploy, chưa đẩy đơn thật, chưa nghiệm thu máy thật.

## June nghiệm thu sau khi bản lên

1. Vận đơn đẩy 1 đơn Chờ chuyển hàng cho Sơn: Sơn thấy ở Đơn của tôi nút Chụp ảnh; Dần/Ship khác không thấy ở Đang đóng/Chờ chuyển; ghi chú POS chưa có dòng Ship.
2. Sơn chụp ảnh: ghi chú POS có dòng Ship của Sơn, đơn ở Đơn của tôi theo luồng cũ; Kho chuyển Đã gửi hàng mới hiện 4 nút.
3. Đẩy cho Chiến/Bảo/Hoàng trước khi nhập lại key: đơn nằm hố chờ đúng người, Ship khác không thấy; chụp báo chưa có key/key hết hiệu lực, đơn vẫn hố chờ. Nhập lại key rồi chụp lại được.
4. Hủy hố chờ trước chụp: đơn quay hồ chung, POS không có dòng Đã hủy giữ. Hủy sau chụp: POS ghi đè Đã hủy giữ như cũ.

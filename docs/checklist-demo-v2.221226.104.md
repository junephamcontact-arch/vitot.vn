# Checklist v2.221226.104 — Ghi thông tin Ship vào POS khi quét/giữ

## June báo 23/12/2026
- Lại bị lỗi không ghi thông tin Ship vào POS.
- Sửa đúng chức năng này, không chỉnh chức năng khác.

## Nguyên nhân
- POS có thể trả thành công nhưng không lưu ghi chú nội bộ bằng Key Ship (đã gặp thật ở v54).
- v93 bỏ đọc lại kiểm chứng sau ghi ("một lượt ghi POS duy nhất, không đọc lại/thử lại") và trả `ok/verified` ngay, nên claim vào Đơn của tôi mà POS không có dòng `Ship: Tên - SĐT` — thành công giả, không có lượt nào sửa lại.
- Thẻ đệm nói đã có dòng Ship cũng được tính ok mà không đọc POS thật.

## Đã sửa đúng điểm (chỉ hàm ghi thông tin Ship)
- Khôi phục kỷ luật v54 trong `shipPosWriteShipNote`: ghi dòng Ship bằng Key POS riêng của Ship, đọc tươi (Key Ship + key đọc hồ) kiểm chứng đúng một dòng Ship.
- POS chưa lưu: ghi lại đúng một lần từ ghi chú tươi nhất rồi đọc lại; vẫn chưa lưu thì `failed/SHIPNOTE_NOT_PERSISTED` để nơi gọi hoàn claim, Ship bấm lại — không ok giả.
- Ghi chú đệm/thẻ cũ đã có dòng vẫn phải qua đọc tươi mới tính ok.
- Ghi xong cập nhật ghi chú thẻ đệm hồ như đường hủy giữ.
- Không đụng giữ/hủy giữ/gán/gỡ/Hủy/Hoàn/Đã nhận/ví/phí ĐVVC/ảnh bill/giao diện; không ghi bằng key Admin/key đọc hồ.

## Đường truyền
- Thêm tối đa 1 lượt đọc tươi đúng mã đơn sau ghi (2 key song song, trường đơn), và chỉ khi POS không lưu mới thêm 1 lượt ghi + 1 lượt đọc. Không qua Neon, không nhân theo người xem.

## Kiểm chứng
- Harness v104: 9 PASS, 0 FAIL — chạy hàm ghi thật với POS giả lập: lưu ngay 1 lượt ghi; không lưu lần đầu thì ghi lại ok; không lưu cả hai lần thì failed không ok giả; đệm có dòng/POS trống phải ghi thật; POS đã có dòng không ghi trùng; nhận lại thay dòng Hủy giữ tại chỗ.
- `npm run check` + `npm run build`: xem báo cáo bàn giao.
- [ ] Máy thật Ship: quét/giữ một đơn Đang đóng hàng và một đơn Chờ chuyển hàng, mở POS kiểm tra ghi chú nội bộ có đúng một dòng `Ship: Tên - SĐT`; hủy giữ rồi giữ lại, dòng Ship ghi đè dòng Hủy giữ.

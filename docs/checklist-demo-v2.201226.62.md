# Checklist v2.201226.62

- June test v61 hủy giữ vẫn không xóa thông tin Ship trong ghi chú nội bộ POS.
- Bằng chứng đơn test 251898 (POS chỉ đọc, 21/12/2026): trạng thái 9 Chờ chuyển hàng, partner rỗng; 11:02:58 Asia/Bangkok POS ghi dòng Ship của Nguyễn Gia Bảo (editor đúng tài khoản Bảo), sau đó không có lượt xóa nào; đọc lại vẫn còn dòng Ship, `note_print` nguyên.
- Nguyên nhân: đường ghi dùng thẻ hồ nên Key Ship ghi được dù không đọc trực tiếp được đơn partner rỗng; đường xóa lại đòi đọc được note hiện tại chứa dòng Ship (knownNote/cache/get/list) mới chịu ghi, không đọc được thì `clear_failed` trước khi chạm POS. Guard hủy giữ v61 còn lọc theo ship_id/tên nên alias ID/tên rút gọn vẫn lọt, khóa ghi/xóa chỉ là khóa RAM một tiến trình.
- Đã sửa: không đọc được note hiện tại thì ghi đè thẳng trang trống bằng Key POS riêng của Ship bị gỡ (June đã chốt ghi đè trang trống), đáp ghi POS là bằng chứng cleared khi Key Ship không đọc lại được đơn; guard hủy giữ xét mọi dòng lịch sử của đơn, chỉ lượt giữ/kết quả mới hơn lần hủy gần nhất mới ghi; khóa ghi/xóa theo đơn thêm pg advisory lock trên Neon Ship chống hai tiến trình/deploy chồng nhau; retry scan khớp người giữ theo alias tên; hủy giữ lấy dòng lịch sử bền làm hàng chờ xóa kể cả lệch ship_id; confirm/ghi dòng lý do dùng chung khóa đơn.
- Không dùng key Admin/key Ship đọc hồ để ghi/xóa thay. Payload vẫn `pos_order_write.update` trường `note` (Internal note), không đụng `note_print`. Rủi ro còn lại: khi không đọc được note hiện tại, ghi đè trang trống có thể xóa ghi chú nội bộ khác chưa biết — đổi lại đúng yêu cầu Vận đơn thấy Ship đã rời đơn.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Kiểm chứng local
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.62`, `legacyReady=true`, `legacyError=""`.

## Nghiệm thu
- [ ] Giữ đơn 251898 hoặc đơn test 8/9: ghi chú nội bộ có đúng 1 dòng Ship, editor đúng tài khoản Ship.
- [ ] Hủy giữ: dòng Ship mất ngay trên POS, editor xóa đúng tài khoản Ship.
- [ ] Chờ 20/60/180 giây và thoát/vào lại: dòng Ship không hồi sinh, đơn ở hồ 8/9.
- [ ] Giữ lại sau hủy: dòng Ship ghi lại đúng 1 dòng bằng key Ship.

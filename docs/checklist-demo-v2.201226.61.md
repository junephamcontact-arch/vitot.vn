# Checklist v2.201226.61

- June test hủy giữ vẫn thấy thông tin Ship trong ghi chú nội bộ POS.
- Bằng chứng đơn test 251898 (POS chỉ đọc): trạng thái 9 Chờ chuyển hàng, partner rỗng, hiện tại `note=''`; lịch sử POS luân phiên ghi/xóa dòng Ship lúc 10:20, 10:22, 10:33, 10:35, 10:41, 10:47, 10:48:13, 10:48:26, 10:48:34, 10:48:49 Asia/Bangkok. Lượt ghi editor là tài khoản Nguyễn Gia Bảo, lượt xóa editor là anonymous.vitot.
- Kết luận: không phải payload `note` sai và không phải POS từ chối xóa. Xóa đã thành công nhiều lần, nhưng job ghi bù/queue/confirm gọi thẳng hàm ghi, bỏ qua guard hủy giữ v60, nên ghi lại dòng Ship; đồng thời cùng một Ship có hai ID/key alias nên ghi và xóa dùng hai tài khoản POS khác nhau.
- Đã sửa: guard hủy giữ đặt tại hàm ghi dùng chung cho giữ/quét/chụp/gán/retry/queue/confirm; hàng chờ note-only bị hủy mọi alias khi hủy giữ; key POS chuẩn hóa theo người, chọn bản ghi key mới nhất trong các alias seed/ID nhân sự cùng tên.
- Không dùng key Admin/key Ship đọc hồ để ghi/xóa thay. Payload vẫn `pos_order_write.update` trường `note` (Internal note), không đụng `note_print`.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Kiểm chứng local
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.61`, `legacyReady=true`, `legacyError=""`.

## Nghiệm thu
- [ ] Giữ đơn 251898 hoặc đơn test 8/9: ghi chú nội bộ có đúng 1 dòng Ship, editor đúng tài khoản Ship.
- [ ] Hủy giữ: dòng Ship mất ngay, editor xóa đúng tài khoản Ship, ghi chú cũ còn nguyên.
- [ ] Chờ 20/60/180 giây và thoát/vào lại: dòng Ship không hồi sinh, đơn ở hồ 8/9.
- [ ] Giữ lại sau hủy: dòng Ship ghi lại đúng 1 dòng bằng key Ship.

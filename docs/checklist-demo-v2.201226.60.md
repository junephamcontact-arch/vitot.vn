# Checklist v2.201226.60

- June test hủy giữ vẫn không tự xóa thông tin Ship trong ghi chú nội bộ POS.
- Đào audit/job/payload/quyền: trường đúng `note` (Internal note), `note_print` là ghi chú in. Không dùng key Admin/key Ship đọc hồ để xóa thay; ghi/xóa bằng Key POS riêng của Ship bị gỡ.
- Gốc 1 — job ghi cũ hồi sinh: job ghi nền giữ/quét/chụp chưa lấy khóa, hủy giữ xóa trước, job ghi cũ chạy sau ghi lại dòng Ship; đường picked trước đây không kiểm claim. Nay mọi đường ghi kiểm claim hiện tại + lịch sử `unclaimed_at` tươi, đã hủy giữ thì bỏ qua `SHIPNOTE_SKIPPED_AFTER_UNCLAIM`.
- Gốc 2 — kiểm chứng dính cache: đọc list hồ sau xóa qua cache MCP list 10 giây nên thấy note cũ. Nay đọc kiểm chứng `fresh:true`, xóa cache hồ/read sau ghi, đáp ghi POS cũng phải đọc lại tươi mới `cleared`.
- Gốc 3 — payload trang trống: v59 gửi một dấu cách có thể bị POS trim/bỏ qua. Nay thử lần lượt `note=''`, `' '`, ký tự vô hình khi phần còn lại trống; còn ghi chú cũ thì ghi đè đúng phần còn lại. POS nhận lệnh nhưng đọc tươi vẫn còn dòng Ship thì mã `POS_IGNORED_NOTE_CLEAR`, không mislabel chắc chắn thiếu quyền; lỗi 403/quyền vẫn `SHIP_KEY_NO_EDIT_PERMISSION`.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Kiểm chứng local
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.60`, `legacyReady=true`, `legacyError=""`.

## Nghiệm thu
- [ ] Giữ/quét/chụp rồi hủy giữ ngay: POS không còn dòng Ship, không hồi sinh sau 20/60/180 giây.
- [ ] Hủy giữ đơn chỉ có dòng Ship: ghi chú nội bộ trống/không còn dòng Ship.
- [ ] Hủy giữ đơn có ghi chú cũ: ghi chú cũ còn nguyên, chỉ mất dòng Ship.
- [ ] Thoát/vào lại: đơn ở hồ 8/9, ghi chú không còn dòng Ship.
- [ ] Nếu vẫn còn: Admin xem audit mã `POS_IGNORED_NOTE_CLEAR` hoặc `SHIP_KEY_NO_EDIT_PERMISSION` để cấp quyền sửa đơn cho tài khoản POS Ship.

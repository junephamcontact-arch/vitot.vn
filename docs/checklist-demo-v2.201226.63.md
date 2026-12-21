# Checklist v2.201226.63

## Phân tích và phương án
- Vấn đề: ghi dòng Ship được nhưng xóa trắng ghi chú nội bộ POS không ổn định (payload rỗng/dấu cách dễ bị POS bỏ qua; Key Ship không đọc được đơn partner rỗng để kiểm chứng; job ghi cũ có thể ghi lại).
- Phương án A (chọn): hủy giữ ghi đè đúng dòng Ship thành `Đã hủy giữ` tại chỗ bằng Key POS riêng của Ship bị gỡ; Ship khác nhận ghi đè tiếp lên dòng `Đã hủy giữ`; lịch sử POS ghi tài khoản thao tác. Payload luôn có nội dung thật, Vận đơn nhìn là biết, không cộng dòng gây khó nhìn.
- Phương án B (không chọn): ghi đè toàn bộ ghi chú nội bộ chỉ còn `Đã hủy giữ`/dòng Ship — đơn giản nhất nhưng mất ghi chú Sale/Kho/Vận đơn khi đọc được note.
- Kiểm chứng: đáp ghi POS chứa `Đã hủy giữ` và không còn dòng Ship của người bị gỡ, hoặc đọc tươi POS khớp; không đọc được note thì ghi đè thẳng `Đã hủy giữ` bằng Key Ship và lấy đáp ghi POS làm bằng chứng. Lượt hủy giữ cũ không ghi đè khi Ship khác đã nhận. Guard chống ghi lại sau hủy giữ và khóa theo đơn của v61/v62 giữ nguyên.
- Không dùng key Admin/key Ship đọc hồ để ghi thay. Payload vẫn `pos_order_write.update` trường `note` (Internal note), không đụng `note_print`.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Kiểm chứng local
- Logic trích từ source thật, mock POS: 6/6 đạt (hủy giữ thay tại chỗ giữ ghi chú khác; Ship khác ghi đè `Đã hủy giữ`; không đọc được note vẫn ghi đè được; đã `Đã hủy giữ` không ghi lại; Ship khác đang giữ không bị ghi đè; trùng dòng gộp đúng 1).
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.63`, `legacyReady=true`, `legacyError=""`.

## Nghiệm thu
- [ ] Giữ đơn 251898 hoặc đơn test 8/9: ghi chú nội bộ có đúng 1 dòng Ship, editor đúng tài khoản Ship.
- [ ] Hủy giữ: dòng Ship thành đúng `Đã hủy giữ` ngay trên POS, editor đúng tài khoản Ship bị gỡ.
- [ ] Chờ 20/60/180 giây và thoát/vào lại: vẫn `Đã hủy giữ`, không hồi sinh dòng Ship cũ, đơn ở hồ 8/9.
- [ ] Ship khác giữ lại: dòng `Đã hủy giữ` thành đúng 1 dòng Ship mới bằng key Ship đó, editor đúng tài khoản.

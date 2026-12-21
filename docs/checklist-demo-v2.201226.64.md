# Checklist v2.201226.64

## Phân tích đơn 252244 (bằng chứng trước khi code)
- POS 9 Chờ chuyển hàng, partner rỗng; 11:21:18 ghi dòng Ship của Nguyễn Gia Bảo, editor đúng tài khoản Bảo → Key POS, trường `note`, payload ghi đều dùng được.
- Sau hủy giữ không có lượt ghi `Đã hủy giữ`/xóa/sửa ghi chú nào trong lịch sử POS → lượt ghi đè chưa chạm POS, không phải POS từ chối payload.
- Chưa lấy được audit app của lượt test (endpoint cần phiên Admin) nên chưa kết luận đích danh một mã lỗi; các điểm chặn trong code đều dẫn tới cùng triệu chứng "không chạm POS":
  1. Alias ID/tên: claim/history mang shipId một dạng, key lưu dưới ID seed/ID nhân sự dạng khác, tên hồ sơ rút gọn không khớp tuyệt đối tên seed → `shipPosKeyOf` rỗng → `clear_failed/SHIP_POS_KEY_REQUIRED` trước khi chạm POS; retry kẹt y hệt.
  2. Cleared giả: `knownNote`/cache cũ hơn lượt ghi nền (đã là `Đã hủy giữ` hoặc dòng Ship khác) → early-return `cleared` không ghi, sổ thành cleared nên retry không bao giờ sửa.
  3. Tên alias không khớp dòng Ship đầy đủ → coi là dòng Ship khác → early-return `cleared` không ghi.
  4. Cổng picked: Key Ship không đọc được đơn partner rỗng → 409 trước khi hủy giữ/ghi đè.
  5. Cổng skip: `lineOf`+`storedLine` rỗng → `posShipnoteClear=''` trả 200, không hàng chờ, không audit lỗi; client báo thành công bất kể `posShipnoteClear`.

## Phương án
- A (chọn): chuẩn hóa key/tên theo người (bỏ dấu, tên rút gọn là hậu tố duy nhất của tên seed/hồ sơ); chỉ note tươi từ POS mới được kết luận cleared, note cache/cũ thì đọc tươi hoặc ghi đè thật bằng Key Ship; dòng Ship lạ mà không ai đang giữ thì ghi đè thành `Đã hủy giữ` (một dòng trạng thái hiện tại), Ship khác đang giữ thật thì không đụng; unclaim luôn xếp `clear_pending` + audit mã + có/không key người; retry heal dòng hủy giữ hôm nay chưa marker `v64-verified` (tối đa 5/lượt, đã giữ lại sau hủy thì bỏ qua); client chỉ báo xong khi `cleared`, còn lại báo đang cập nhật/tự thử lại.
- B (không chọn): ghi đè toàn bộ ghi chú chỉ còn `Đã hủy giữ` mọi trường hợp — mất ghi chú Sale/Kho/Vận đơn khi đọc được note.
- Không dùng key Admin/key Ship đọc hồ để ghi thay; không đụng `note_print`, partner, trạng thái POS.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Kiểm chứng local
- Logic trích hàm thật từ source, mock POS: 6/6 đạt (alias key+tên ghi đúng key Bảo giữ ghi chú khác; knownNote cũ `Đã hủy giữ` vẫn ghi thật chạm POS; dòng Ship lạ không người giữ ghi đè; Ship khác đang giữ không bị ghi đè; fresh đã `Đã hủy giữ` không ghi lặp; resolver key/tên chuẩn).
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.64`, `legacyReady=true`, `legacyError=""`.

## Nghiệm thu
- [ ] Đơn 252244 sau deploy: vòng retry heal ghi đè dòng Bảo thành `Đã hủy giữ` trên POS (editor tài khoản Bảo), hoặc giữ lại → hủy giữ thấy `Đã hủy giữ` ngay.
- [ ] Chờ 20/60/180 giây và thoát/vào lại: vẫn `Đã hủy giữ`, không hồi sinh dòng Ship, đơn ở hồ 8/9.
- [ ] Ship khác giữ lại: dòng `Đã hủy giữ` thành đúng 1 dòng Ship mới bằng key Ship đó, editor đúng tài khoản.
- [ ] Nếu chưa ghi đè được: app báo "ghi chú POS đang cập nhật, app tự thử lại", audit có mã lỗi + shipId + có/không key người để đối chiếu.

# Checklist v2.221226.34 — Hủy giữ POS đã ghi nhưng app kẹt modal (đơn 252467)

## Nguyên nhân gốc (ảnh June 17:08 22/12/2026)

- Hủy giữ ghi đè "Đã hủy giữ HH:mm" lên POS thành công, nhưng máy chủ
  chỉ đọc lại kiểm chứng đúng một lượt. Đọc lại chậm/còn ghi chú cũ
  hoặc không đọc được → trả lỗi 502, claim không nhả, đơn không về
  hồ chung, client giữ modal mở kèm toast "Chưa hủy giữ được".
- Modal hiện trạng thái thô "pending" từ statusName POS thay vì
  tiếng Việt theo mã trạng thái.

## Bản sửa

- Đọc lại kiểm chứng ngắn 3 lượt (0/400/900ms) sau một lượt ghi duy
  nhất; thấy "Đã hủy giữ" hoặc dòng Ship đích đã mất (Ship khác giữ
  tiếp) là thành công.
- Ghi POS thành công mà 3 lượt đọc chưa kiểm chứng được: vẫn nhả
  claim, đóng modal, đơn 8/9 về hồ chung, đơn 2 rời Đơn của tôi;
  sổ ghi `clear_pending`, đối chiếu nền đích danh sau 5/20/60 giây
  tự kiểm chứng/ghi lại ghi chú, không bắt Ship bấm lại, không hồi
  sinh claim.
- Chỉ lỗi ghi thật (chưa Key POS, quyền, POS từ chối ghi) mới báo
  lỗi ngắn, thẻ ở Đơn của tôi, nút mở thử lại; modal đóng ở mọi
  kết cục (Ship + Admin hủy giữ hộ).
- Trạng thái trong modal/thẻ hiện tiếng Việt theo mã POS
  (8 Đang đóng hàng, 9 Chờ chuyển hàng, 2 Đã gửi hàng), không hiện
  "pending".
- Bấm đúp vẫn một lệnh, một lượt ghi POS.

## Kiểm chứng

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.34/harness.mjs`:
  15 PASS, 0 FAIL (ghi ok/đọc ok, đọc chậm lượt 3, đọc cũ/không đọc
  được → pending nhả claim, ghi lỗi, modal đóng, trạng thái VN,
  khóa bấm đúp).
- `npm run check` đạt 527 file; `npm run build` đạt 200 lượt màn.
- Chưa push, chưa nghiệm thu máy thật: June/Ship hủy giữ đơn 8/9 và
  đơn 2, kiểm tra POS thấy "Đã hủy giữ + giờ", đơn về hồ chung/rời
  Đơn của tôi, modal đóng ngay.

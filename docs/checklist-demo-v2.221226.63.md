# Checklist v2.221226.63 — Ảnh Ship chỉ lưu trên máy Ship, không tải Drive

June chốt 23/12/2026: ảnh chỉ lưu ở máy của Ship, không tải lên Drive cho nặng; dữ liệu Ship nhận/giao thành công app đều ghi nhận rồi. Sửa local, chưa push.

## Đã sửa

- **Ảnh chụp giữ đơn/hố chờ Vận đơn + ảnh tab Ảnh bill**: nén như cũ, lưu IndexedDB trên máy Ship (blob + mã đơn + Ship + mốc chụp), xem offline ở tab Ảnh bill, mở lại app vẫn thấy trên đúng máy/đúng tài khoản Ship. Không còn lượt gửi Drive/Neon cho ảnh.
- **Tự dọn 3 ngày trên máy**: mở app/vào tab Ảnh bill/app đang mở mỗi giờ, ảnh quá 3 ngày tự xóa khỏi IndexedDB. Bản ghi pending đời cũ chưa kịp gửi Drive cũng ở lại máy theo chốt mới, không gửi đi nữa.
- **Ghi nhận nhận/giao giữ nguyên**: tín hiệu nhẹ `proof-captured` vẫn ghi giờ chụp `pickedAt/proofAt`, kích hoạt hố chờ Vận đơn ghi POS bằng Key POS riêng của Ship như v60; xác nhận kết quả/COD/POS không đổi. Máy chủ coi `proofAt` là đã chụp xong, không chờ gắn file Drive, tín hiệu lặp không ghi lại.
- **Chặn client bản cũ**: `POST /api/ship-pos/bill-photo` trả 410 `SHIP_PHOTO_LOCAL_ONLY` trước khi đọc body, không tải Drive/ghi Neon nữa.
- **Ảnh Drive cũ không xóa**: `bill-photos`/`bill-photo-file` vẫn xem như cũ, retention Drive 3 ngày hiện có giữ nguyên. Tab Ảnh bill của Ship không gọi list Drive nữa; Admin vẫn thấy nhãn ảnh Drive cũ.
- Lỗi lưu máy (bộ nhớ đầy/trình duyệt chặn): badge "ảnh chưa lưu xong trên máy · Thử lại", giữ blob trong RAM, không gửi Drive thay thế. Gỡ app/xóa dữ liệu trình duyệt thì ảnh trên máy mất — đánh đổi June đã chốt.

## Truyền tiết kiệm

- Mỗi ảnh nén mục tiêu ≤450 KB không còn qua đường truyền: 60–120 ảnh/ngày tiết kiệm tối đa khoảng **26–53 MB/ngày** lượt tải lên, chưa kể response, ghi Neon `ship_bill_photos` và lượt list `bill-photos` mỗi lần mở tab Ảnh bill. Thực tế theo dung lượng ảnh nén thật.
- Neon Ship chỉ còn claim/kết quả/COD/nhật ký nhỏ; POS vẫn là nơi đo lường.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.63/harness.mjs`: xem kết quả chạy kèm báo cáo.
- `npm run check` + `npm run build`: xem kết quả chạy kèm báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật.

## June nghiệm thu sau khi bản lên

1. Ship giữ đơn/hố chờ chụp ảnh: nút mở như cũ, tab Ảnh bill thấy ảnh "Đã lưu trên máy", tắt mạng vẫn xem được.
2. Đóng/mở lại app trên máy Ship: ảnh còn; máy khác/Admin không thấy ảnh mới.
3. Vận đơn đẩy hố chờ, Ship chụp: ghi POS + vào Đơn của tôi như v60; xác nhận giao thành công như cũ.
4. Panel truyền: không còn lượt tải ảnh; Neon Ship so mốc 100 MB/ngày.

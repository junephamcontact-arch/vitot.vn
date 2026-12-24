# Checklist v2.221226.107 — Vận đơn đọc hồ và gán trực tiếp bằng Key POS riêng

## Nguyên nhân
- Key POS Vận đơn đã gắn nhưng đường đọc hồ bỏ qua, chỉ đọc bằng key Ship; key Ship mù/lỗi làm Vận đơn thiếu đơn.
- Gán cũ chỉ tạo hố chờ `vandon-wait`, chưa ghi tên Ship lên POS ngay.

## Đã sửa
- Key Vận đơn là reader hồ dùng chung trước key Ship; hợp key snapshot gồm Vận đơn, một snapshot dùng chung 5 giây, không kéo riêng theo người xem.
- `/api/ship-pos/orders` và `/api/vandon/pool`: Vận đơn đọc bằng Key POS riêng.
- Gán: claim nguyên tử `reserve` chống trùng → ghi `Ship: tên - SĐT` lên POS bằng Key Vận đơn → đọc lại kiểm chứng đúng dòng mới báo gán.
- Ghi POS lỗi/chưa lưu: ghi đè Hủy giữ bằng Key Vận đơn rồi hoàn claim vừa tạo, tránh dòng Ship mồ côi; clear chưa verified thì giữ claim để gán lại idempotent, không gán giả. Thiếu Key Vận đơn: chặn gán, không ghi thay bằng key Admin/Ship.
- Hố chờ cũ cùng Ship được nâng `reserve` khi Vận đơn gán lại và ghi POS đạt.
- Thông báo Ship kèm tên người gán. Không đổi giao diện, không động Ship giữ/quét/Đã nhận/Hủy/Hoàn bằng Key Ship riêng.

## Truyền
- Neon gần như không tăng: vẫn claim/thông báo/sổ như cũ.
- POS đọc: Key Vận đơn thay reader trong snapshot dùng chung; hợp key thêm tối đa một key Vận đơn vào lượt snapshot máy chủ, không nhân theo người xem.
- Mỗi đơn gán: 1 ghi ghi chú POS + đọc lại kiểm chứng (ghi lại tối đa 1 lần nếu POS chưa lưu, theo kỷ luật v104).

## Kiểm chứng
- Harness v107: 14 PASS, 0 FAIL (`workspace/kiem-tra-vitot-vn-v2.221226.107/harness.mjs`).
- `npm run check`: đạt 541 file/13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 85 CSS + 456 JS.
- [ ] Máy thật: tài khoản Vận đơn thấy đủ đơn 8/9 như Ship, gán 1 đơn kiểm tra POS có dòng Ship, Ship thấy Đơn của tôi, POS 2 xác nhận được; gán trùng bị chặn.

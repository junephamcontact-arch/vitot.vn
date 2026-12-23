# Checklist v2.221226.52 — Tiện ích chung cá nhân, quản lí toàn bộ ở HCNS/Admin

June 23/12/2026, chưa push.

## Nguyên nhân Admin không thấy chấm công

- Bảng chấm công toàn bộ + OT chờ duyệt trước đây chỉ nằm trong màn Chấm công của **Tiện ích chung** (lớp Admin bỏ chấm cá nhân, giữ khối quản trị tại đó).
- Màn HCNS "Chấm công" (`ktAttendance`) và Admin "Giám sát tính lương" (`attendance`) đều bị lớp lương ghi đè thành **bảng lương**, nên Admin vào nhóm HCNS không thấy bảng chấm công.
- Đường tải đúng: `GET /api/legacy/att/working-now?dept=all` cho Admin/HCNS, lọc đúng ngày hôm nay Asia/Bangkok, dữ liệu Neon Nhân viên; bổ sung mã bộ phận biến thể `ketoan-th`/`ketoan-nb`/`other` vào danh sách bộ phận chấm công phía máy chủ để không lọc mất người.

## Đã sửa — một chức năng một chỗ

1. **Tiện ích chung chỉ cá nhân:** Chấm công = vào/ra + lịch sử + OT của mình (Admin không chấm cá nhân, hiện nút sang HCNS); Lịch làm việc = đăng kí tháng + lịch tuần của mình; Đơn từ = tạo đơn + đơn của mình, huy hiệu chỉ đếm đơn mình; Thông báo của mình giữ nguyên.
2. **Bỏ khỏi Tiện ích chung:** OT chờ duyệt, chấm công toàn bộ nhân viên, đổi lịch chờ duyệt, hàng chờ duyệt/tất cả đơn từ.
3. **HCNS/Admin quản lí toàn bộ:** Admin nhóm HCNS › Nhân sự › **Chấm công** (đổi nhãn từ Giám sát tính lương) hiện bảng chấm công hôm nay đang làm + đã ra ca, OT chờ duyệt, đổi lịch chờ duyệt, ở nguyên giao diện Admin; HCNS màn Chấm công cùng nội dung. Thêm **Lịch toàn bộ** và **Đơn chờ duyệt** vào nhóm HCNS (HCNS) và hub Nhân sự (Admin/Giám đốc). Lương vẫn ở màn Lương riêng, không lặp.
4. Giữ nguyên giao diện demo, dữ liệu, logic duyệt OT/đơn, sửa/xóa lượt chấm của Admin; nhân viên thường/quản lí đội không vào được màn quản lí toàn bộ.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.52/harness.mjs`: **12 PASS, 0 FAIL** (Sale/Admin/HCNS, Tiện ích cá nhân, quản lí toàn bộ, menu/hub, backend lọc ngày/bộ phận, lớp nạp cuối).
- `npm run check`: đạt 540 file, registry 13 bộ phận.
- `npm run build`: đạt 13 bộ phận, 200 lượt màn, 85 CSS + 455 JS.
- Chưa push/deploy, chưa nghiệm thu máy thật PC/Mobile.

## June nghiệm thu sau khi bản lên

1. Admin PC + Mobile: nhóm HCNS › Nhân sự › Chấm công thấy bảng hôm nay + OT chờ duyệt; Tiện ích chung › Chấm công không còn bảng toàn bộ.
2. HCNS: Chấm công/Lịch toàn bộ/Đơn chờ duyệt trong nhóm HCNS; Tiện ích chung chỉ thấy của mình.
3. Nhân viên thường: chấm vào/ra, lịch, đơn, thông báo của mình như cũ, không thấy OT chờ duyệt/bảng toàn bộ.

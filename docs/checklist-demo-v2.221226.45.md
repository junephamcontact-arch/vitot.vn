# Checklist v2.221226.45 — Xóa nhân viên khỏi Neon + so khớp PIN

June chốt 21:31 22/12/2026: xóa nhân viên là xóa ở Neon Nhân viên luôn; kiểm tra so khớp mật khẩu mới được cho vào.

## Đã sửa

- Xóa nhân viên: hộp xác nhận nêu tên + bộ phận, ghi rõ xóa hẳn khỏi Neon Nhân viên cùng phiên đăng nhập, thiết bị và PIN tạm liên quan.
- Backend: DELETE bản ghi `staff` Neon Nhân viên + `sessions` + `account_devices` + PIN tạm + cờ bắt đổi PIN + mục thiết bị chờ/chặn; nhật ký thao tác giữ theo retention (quan trọng 90 ngày, thường 30 ngày); không đụng dữ liệu bộ phận khác. Neon chưa sẵn sàng thì báo lỗi rõ, không xóa giả.
- Lớp ngoài: fallback Neon xóa hẳn như trên; workflow gỡ bản ghi, không giữ dòng "Đã xóa".
- Đăng nhập: so khớp PIN đúng mới tạo phiên vào app; sai PIN trả 401 không tạo phiên; khóa thử sai theo tài khoản/IP; PIN tạm đúng vào và bắt đặt PIN mới ngay.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.45/harness.mjs`: 19 PASS, 0 FAIL.
- `npm run check` đạt 527 file/13 bộ phận; `npm run build` đạt 200 lượt màn.
- Chưa push/deploy, chưa nghiệm thu máy thật/Neon thật.

## June nghiệm thu sau khi bản lên

1. Tạo nhân viên thử, đăng nhập PIN đúng vào được; PIN sai bị chặn, sai nhiều lần bị khóa tạm.
2. Cấp PIN tạm cho nhân viên thử: đăng nhập PIN tạm bắt đặt PIN mới.
3. Xóa nhân viên thử: hộp xác nhận nêu đúng tên; xóa xong danh sách không còn, PIN cũ/PIN tạm không đăng nhập lại được, phiên đang mở bị văng.
4. Nhật ký thao tác còn dòng xóa nhân viên; dữ liệu Kho/Ship/Sale không đổi.

# Checklist v2.221226.32 — PIN lưu thẳng Neon

June chốt 16:47 22/12/2026: tất cả mã đăng nhập không mã hóa hai chiều, gửi thẳng số xuống Neon.

- Tạo/sửa/đặt lại/PIN tạm: lưu thẳng số vào Neon Nhân viên-2 qua đường ghi PIN hiện có.
- Đăng nhập so trực tiếp; PIN cũ mã hóa hai chiều giải mã chuyển thẳng một lần khi nạp nhân sự/Admin xem; PIN cũ băm một chiều chuyển thẳng khi đăng nhập thành công, Admin đặt mới xem lại ngay.
- Admin xem/copy PIN trực tiếp như cũ, không nhập lại PIN Admin, không log giá trị PIN.
- Harness pin-thang ALL PASS 8 checks: lưu thẳng, xem thẳng, PIN mã hóa cũ chuyển đổi, đăng nhập đúng/sai, băm cũ đăng nhập được.
- npm run check 527 file/13 bộ phận đạt; build 200 lượt màn đạt.
- Chưa push, chưa nghiệm thu máy thật. Nghiệm thu: tạo nhân viên xem PIN, đổi PIN đăng nhập lại, Admin copy PIN.

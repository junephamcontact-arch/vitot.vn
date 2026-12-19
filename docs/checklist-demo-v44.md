# Checklist v1.201226.44 — Mã nguồn PIN + tự cấp mã đăng nhập

- [ ] Admin mở Nhân sự mọi bộ phận, bấm PIN của nhân viên cũ (kể cả dòng hồ sơ thiếu legacy_id): mắt hiện PIN thật, Copy được, tự ẩn 10 giây, không báo “chưa có mã nguồn”.
- [ ] Kiểm tra Sale, Kho, Ship: mỗi bộ phận 1 nhân viên, mắt/Copy đúng người.
- [ ] Thêm nhân viên mới lần đầu: lưu xong không lỗi, trạng thái PIN “Đã đặt”, bấm PIN xem/Copy ngay.
- [ ] Nhân viên mới đăng nhập bằng mã vừa xem: vào đúng bộ phận.
- [ ] Sửa nhân viên đã có PIN: PIN cũ giữ nguyên, mắt/Copy vẫn đúng.
- [ ] PIN đặt trước bản mã hóa hai chiều (băm scrypt): báo rõ cần cấp PIN tạm/đặt PIN mới, không lộ PIN trong chat/log.

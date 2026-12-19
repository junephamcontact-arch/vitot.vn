# CHECKLIST v1.201226.63 — KHÓA LỊCH KHÔNG CẦN F5

- [ ] Sale đang mở màn Lịch làm việc, Admin ở máy khác khóa đăng kí lịch: trong khoảng 4 giây nút Đăng kí lịch tháng + nút/form sửa lịch mờ, disabled, có thông báo Admin đã khóa; Sale không F5.
- [ ] Sale cố bấm ô ngày/nút sửa lịch khi khóa: bị chặn, báo Đăng kí lịch đang khóa, liên hệ quản lí.
- [ ] Client cũ gửi ghi lịch (snapshot calModes, /api/legacy/sale/schedule, work-schedule, att/mode, sale/ot) khi khóa: server trả chặn/giữ nguyên lịch máy chủ, không ghi lịch mới.
- [ ] Admin mở lại: Sale không F5 thấy nút/form sáng và sửa được ngay.
- [ ] Quản lí đăng kí hộ người khác và Admin bật/tắt lịch vẫn hoạt động.

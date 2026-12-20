# Checklist v2.201226.11

June 20/12/2026: hình thức chung công ty **Online / Offline / Parttime / Partner**; ca tách khỏi hình thức: **Ca sáng / Ca tối / Nghỉ phép / Nghỉ đột xuất** (làm cả hai ca chọn "Ca sáng + Ca tối").

- Hình thức mặc định: đủ 4 hình thức cho mọi bộ phận kể cả Ship; giờ chia Ca sáng/Ca tối; Parttime không bắt giờ mặc định (đăng ký giờ từng ngày), Partner không lịch/chấm công.
- Backend `att/staff-shifts` nhận `office/online/parttime/partner`; nhãn cũ Đối tác đọc thành Partner; chấm công Partner bị chặn ở server, không sinh cờ/nhắc chấm.
- Form sửa lịch Admin: hai trường riêng Hình thức + Ca; giờ tự điền theo ca; Nghỉ phép/Nghỉ đột xuất/Partner ẩn giờ.
- Lịch trực tiếp: nút hình thức đủ 4; mã ca S=Ca sáng, C=Ca tối, P=Nghỉ phép, Đ=Nghỉ đột xuất (mã dữ liệu cũ giữ nguyên).
- Hồ sơ nhân sự: trường hình thức đủ 4, nhãn Partner thay Đối tác.

June nghiệm thu máy thật: sửa hình thức mặc định một người sang Parttime/Partner rồi tải lại; Admin bấm ô lịch chọn hình thức + ca riêng; nhân viên bấm ngày trên lịch thấy đủ 4 hình thức và ca sáng/tối/nghỉ phép/nghỉ đột xuất.

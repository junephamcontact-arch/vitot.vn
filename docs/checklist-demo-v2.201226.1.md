# Checklist v2.201226.1 (local, chưa đẩy)

- [x] Bảng Chấm công đội chỉ hiện nhân sự đã vào ca và đang làm: có giờ vào, chưa có giờ ra.
- [x] Chưa vào ca, đã ra ca và nghỉ không hiện trong bảng Chấm công đội.
- [x] Nguồn bảng đội: `/api/legacy/att/working-now` theo quyền Admin/HCNS/quản lí đúng bộ phận; lỗi nguồn thì lọc state hiện có theo cùng luật đang làm.
- [x] Admin thấy icon bút từng dòng; HCNS/quản lí/nhân viên không thấy bút sửa/xóa.
- [x] Bút mở sửa giờ vào/ra; trong hộp có Xóa lượt vào và Xóa lượt ra.
- [x] Sửa/xóa bắt lý do và xác nhận lần cuối trước khi gọi backend.
- [x] Backend chỉ Admin-like sửa/xóa, gồm June Quản trị + vai trò Admin; Giám đốc theo Admin-like hiện hành.
- [x] Sửa giữ vết giờ cũ/mới, người sửa, thời điểm, lý do trong bản ghi chấm công; xóa giữ vết lượt đã xóa.
- [x] Sửa/xóa ghi nhật ký thao tác, báo nhân viên, tính lại cờ/giờ làm.
- [x] Chặn giờ tương lai, ra trước vào, xóa lượt vào khi đang có giờ ra, sửa không thay đổi.
- [x] Sự kiện workflow cũ không ghi đè bản ghi chấm công backend hôm nay, tránh giờ đã sửa/xóa sống lại.
- [ ] June nghiệm thu máy thật sau khi duyệt đẩy bản: vào ca hiện dòng, ra ca mất dòng, bút sửa/xóa có xác nhận và nhật ký.

Demo `giao-dien-admin-vitot-xem-truoc` nguyên văn (SHA-256
`038682b49134c432f30aa2c24eeb77e552262bcc371786e8f0f7f1bce7bad2d7`, bản v24)
tách từng màn thành file/component/route độc lập. Giao diện demo khóa 100%
PC/Mobile: không đổi màu, font, sidebar, thẻ, nút, khoảng cách, bố cục.

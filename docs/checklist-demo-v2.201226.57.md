# Checklist v2.201226.57

- Hủy giữ tự xóa dòng `Ship: <tên> - <SĐT>` khỏi ghi chú nội bộ POS bằng Key POS riêng của Ship bị gỡ; giữ nguyên ghi chú khác và dòng Ship khác.
- Khớp cả dòng tên-only, SĐT cũ/thay đổi và Ship mới chưa có ánh xạ seed (dùng tên trên claim).
- Đọc ghi chú tươi: Key Ship trước, key Ship đọc hồ chỉ để đọc kiểm chứng; không dùng key Admin, không xóa thay bằng key đọc hồ.
- Cache hồ cũ không chứa dòng Ship không còn báo `cleared` giả; chưa đọc được POS thì `clear_failed/SHIP_KEY_CANNOT_READ_ORDER`, app tự thử lại.
- POS nhận lệnh nhưng dòng Ship vẫn còn, hoặc POS trả lỗi quyền: `clear_failed/SHIP_KEY_NO_EDIT_PERMISSION`, audit + sổ ghi rõ Admin cần cấp quyền sửa đơn trên POS cho tài khoản Ship.
- Hủy giữ vẫn xếp xóa nền kể cả chưa có dòng lịch sử Neon; quét thử lại truyền đúng tên Ship và ghi audit khi chưa xóa được.

## Kiểm chứng local
- Logic/source: 7/7 đạt.
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.57`, `legacyReady=true`, `legacyError=""`.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Nghiệm thu
- [ ] Admin cấp quyền sửa đơn POS cho Ship, giữ đơn thấy dòng Ship trong ghi chú nội bộ.
- [ ] Hủy giữ, mở lại POS: dòng Ship tự biến mất, ghi chú cũ còn nguyên.
- [ ] Ship chưa được cấp quyền: audit hiện `SHIP_KEY_NO_EDIT_PERMISSION`, app tự thử lại sau khi cấp quyền.

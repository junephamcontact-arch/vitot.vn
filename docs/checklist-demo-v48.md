# Checklist v1.201226.48 — Công tắc thiết bị + xóa cập nhật ngay

## Nguyên nhân

- Công tắc `deviceRegister` trong Cài đặt demo chỉ lưu snapshot giao diện, chưa từng xuống backend cũ; backend luôn áp luật thiết bị chính nên June tắt vẫn chặn A Lan.
- Xóa nhân sự xong giao diện vẽ lại ngay, nhưng lượt tải dữ liệu sau đó áp snapshot cũ sau dữ liệu nhân sự thật, ghi đè danh sách và làm dòng vừa xóa sống lại tới khi tải trang.

## Đã sửa

- Backend cũ đọc `security.deviceRegister`: tắt là bỏ chặn thiết bị chính cho mọi tài khoản, kể cả thiết bị của tài khoản khác/từng bị chặn/gỡ; không gắn thiết bị mới, không sinh cờ thiết bị.
- Lưu Bảo mật trong giao diện đồng bộ công tắc xuống backend ngay; snapshot Cài đặt Admin đã lưu trước đây cũng được đọc và đồng bộ trước đăng nhập.
- Đổi công tắc xóa đệm kết quả đăng nhập bị chặn cũ, nhân viên vào lại ngay không chờ.
- Bật lại công tắc thì luật thiết bị chính áp lại; bản cài đặt mới nhất thắng snapshot cũ theo mốc thời gian.
- Xóa nhân sự: dòng biến mất ngay khỏi bảng, danh sách nhân sự, Sale/Ship/Kho, online, thiết bị và hình thức làm việc; snapshot cũ + bia mộ xóa mềm không làm dòng sống lại sau lượt tải dữ liệu kế tiếp, không cần tải trang.

## Kiểm thử local

- API mock A Lan: bật công tắc, PC + Mobile của tài khoản khác đều 403 `DEVICE_BLOCKED`; tắt qua snapshot Cài đặt, A Lan vào 200 cả PC, Mobile và thiết bị mới, đúng bộ phận Sale; bật lại 403; tắt lại 200.
- Trình duyệt PC 1440×900 + Mobile 390×844: xóa A Lan, 0 dòng ngay sau xác nhận và 0 dòng sau lượt tải dữ liệu với snapshot cũ còn chứa A Lan; không tràn ngang, không lỗi console.
- `npm run check` + `npm run build`: đạt 443 file, 13 bộ phận, 187 lượt màn.
- Báo cáo: `~/workspace/kiem-tra-vitot-vn-v48/report.json`; ảnh PC/Mobile cùng thư mục.

## Nghiệm thu June

- [ ] Cài đặt → Bảo mật: tắt Đăng ký thiết bị, Lưu bảo mật, A Lan đăng nhập ngay trên máy đang bị chặn.
- [ ] Xóa một dòng nhân sự trùng: dòng biến mất ngay, không tải lại trang vẫn không hiện lại.
- [ ] Bật lại Đăng ký thiết bị chỉ khi muốn áp lại thiết bị chính.

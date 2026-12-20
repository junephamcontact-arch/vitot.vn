# Checklist v2.201226.29 — Bỏ nút nổi Bật thông báo, hỏi gọn khi vào app

June 20/12/2026: bỏ nút nổi Bật thông báo vì vướng màn hình. Vào app chưa bật thì hộp hỏi gọn **Bật / Để sau**; đã bật không hỏi; lỗi phải rõ.

## Đã sửa

- Bỏ hẳn nút nổi “Bật thông báo khi thoát app” và lượt kiểm tra sau mỗi lần bấm màn hình; nếu DOM cũ còn nút, app tự gỡ.
- Sau đăng nhập, nếu chưa cấp quyền thông báo, app chờ màn tải/hộp thoại/cổng vị trí đóng rồi hiện một hộp gọn: **Bật thông báo?** · “Nhận tin mới ngay cả khi đã thoát app.” · **Để sau / Bật**.
- **Để sau** chỉ hoãn trong phiên vào app hiện tại của đúng tài khoản; tải lại cùng phiên không hỏi lại, đăng xuất rồi vào lại sẽ hỏi lại. Tài khoản khác trên cùng máy vẫn được hỏi riêng.
- Đã cấp quyền: app tự đăng ký/gán thiết bị cho đúng tài khoản và lưu máy chủ lặng, không hiện hộp hỏi, không toast.
- Chỉ khi đăng ký thật lỗi mới hiện hộp **Chưa bật được thông báo** kèm nguyên nhân và **Để sau / Thử lại**.
- Lỗi rõ từng trường hợp: chưa chọn Cho phép, vừa chặn, đang bị chặn trong cài đặt trình duyệt, iPhone chưa thêm app vào màn hình chính, trình duyệt/máy không hỗ trợ, trang không HTTPS, bộ nhận thông báo khởi động lỗi, máy chủ chưa cấp/lưu được đăng ký, khóa máy chủ sai, phiên đăng nhập hết.
- Đăng ký cũ lệch khóa máy chủ được tự hủy và đăng ký lại; lỗi xung đột còn lại báo rõ cách xử lí.
- Sửa lỗi cũ lấy cấu hình thông báo bằng POST trong khi máy chủ chỉ nhận GET, khiến đăng ký có thể luôn lỗi.
- Hộp hỏi dùng đúng modal/màu/nút hiện hành, PC ở giữa, Mobile gọn phía dưới, hai nút bằng nhau, Esc/bấm nền tính là Để sau, Tab chỉ chạy giữa hai nút.

## Kiểm chứng local

- Stub logic 7/7 đạt: chưa bật hiện hộp; Để sau không hỏi lại cùng phiên nhưng vào lại hỏi; đã bật không hỏi; lỗi máy chủ hiện rõ và Thử lại thành công; quyền bị chặn báo cách mở; bấm Bật rồi chặn báo rõ; iPhone chưa cài app báo thêm vào màn hình chính; hộp thoại khác đang mở thì chờ đóng mới hỏi.
- `npm run check`: đạt 504 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 71 CSS + 432 JS; bundle còn 0 chữ “Bật thông báo khi thoát app”.
- Healthz local: `v2.201226.29`, `mergedBackend=true`, `writesEnabled=true`, `legacyReady=true`, `legacyError=""`.
- Chưa đẩy GitHub/deploy. June chưa nghiệm thu máy thật.

## June/nhân viên nghiệm thu máy thật

- [ ] Máy chưa bật thông báo: vào app thấy hộp gọn **Bật / Để sau**, không còn nút nổi.
- [ ] Bấm **Để sau**: hộp đóng, dùng app bình thường; tải lại cùng phiên không hỏi lại; đăng xuất/vào lại hỏi lại.
- [ ] Bấm **Bật** rồi Cho phép: hộp đóng, báo đã bật; thoát app vẫn nhận thông báo mới.
- [ ] Máy đã bật: vào app không hỏi nữa.
- [ ] Máy đang chặn thông báo: hộp báo rõ phải vào cài đặt trình duyệt cho phép rồi Thử lại.
- [ ] iPhone chưa thêm vào màn hình chính: hộp báo rõ cách thêm app rồi mở từ biểu tượng đó.

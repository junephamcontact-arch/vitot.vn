# Checklist v2.221226.33 — Sửa PIN tạm lưu thẳng + giải mã toàn bộ PIN hai chiều

## Nguyên nhân gốc (bằng chứng code)

- v32 đổi cách lưu PIN tạm sang số thẳng trong bản ghi `settings.pin_temp`
  trên Neon Nhân viên (trường `hash` giữ tên cũ), nhưng hàm so khớp đăng
  nhập vẫn coi mọi giá trị không mang prefix `scrypt$`/`pinenc$` là băm
  SHA-256 đời cũ. PIN tạm lưu thẳng vì vậy không bao giờ khớp: modal cấp
  thành công, nhân viên nhập đúng vẫn bị báo sai PIN.
- Lớp ngoài còn mã hóa lại PIN tự cấp khi ghi nhân sự; đã gỡ, lưu thẳng.

## Bản sửa

- So khớp PIN tạm đủ 4 dạng lưu: thẳng 6 số, `pinenc$v1$`, `scrypt$v1$`,
  SHA-256 đời cũ. Không mã hóa lại dạng nào.
- Cấp PIN tạm ghi thẳng Neon, đọc lại bản ghi từ nguồn bền và so khớp
  trước khi giết PIN cũ/phiên; ghi không bền thì quay lui, báo rõ.
  Bộ phận chưa có màn đăng nhập bị chặn cấp trước, không khóa PIN cũ oan.
- Đăng nhập PIN tạm đúng: qua được khóa thử sai theo IP/tài khoản (đường
  khôi phục Admin cấp), gắn cờ bắt đặt PIN mới ngay, ô PIN hiện tại điền
  sẵn trong bộ nhớ trang, PIN mới lưu thẳng, phiên cũ mất hiệu lực.
- PIN tạm hết hạn/đã dùng khớp đúng giá trị: báo rõ trạng thái, không
  tính lần sai vào bộ đếm khóa. Thử sai thường vẫn báo số lần còn lại
  và thời gian khóa rõ ràng.
- Giải mã toàn bộ PIN hai chiều (chính + tạm) thành đúng số thẳng nguyên
  PIN hiện tại khi nạp nhân sự/Admin mở Bảo mật hoặc Nhân sự: không đổi
  PIN, không đăng xuất, idempotent, lỗi từng bản ghi không chặn cả lượt,
  bản không giải mã được giữ nguyên + đếm riêng, nhật ký chỉ số lượng.
- PIN băm một chiều không giải ngược: giữ nguyên, đếm số tài khoản chờ
  đăng nhập thành công mới chuyển thẳng, không tự đặt PIN mới thay.
- Admin thấy số đếm dạng lưu ở Cài đặt → Bảo mật, khối Cấp PIN tạm:
  lưu thẳng / mã hóa hai chiều còn / băm chờ đăng nhập / chưa đặt.
  Không hiện giá trị PIN ở số đếm, nhật ký hay log.

## June cấp lại sau khi bản sửa lên (PIN tạm cũ hết hạn 17:23)

1. Xác nhận app hiện `v2.221226.33` (màn đăng nhập hoặc `/healthz`).
2. Mở Cài đặt → Bảo mật một lần: app tự giải mã nốt PIN hai chiều và
   hiện dòng "Dạng lưu PIN" để đối chiếu số lượng.
3. Cấp PIN tạm mới cho nhân viên (PIN tạm cũ đã hết hạn/không dùng lại),
   chuyển trực tiếp cho nhân viên, không qua Facebook.
4. Nhân viên nhập PIN tạm trong 30 phút → màn Đặt PIN mới hiện ngay
   (PIN hiện tại đã điền sẵn) → đặt PIN mới 6 số → vào app.
5. Kiểm tra: PIN cũ và PIN tạm không đăng nhập lại được; PIN mới vào
   được; phiên cũ của nhân viên đã mất hiệu lực.
6. Nếu báo "PIN tạm đã hết hạn/đã dùng": cấp lại PIN tạm mới.
   Nếu báo khóa thử sai: chờ hết thời gian ghi trên màn hình hoặc dùng
   PIN tạm mới còn hạn (PIN tạm đúng qua được khóa).
   Nếu báo bộ phận chưa có màn đăng nhập: sửa bộ phận hồ sơ về bộ phận
   đã mở rồi cấp lại.

## Kiểm thử (giả lập, không Neon/POS thật, không PIN thật)

- Harness `~/workspace/kiem-tra-vitot-vn-v2.221226.33/harness-pin-tam-giai-ma.js`
  ALL PASS 39 checks: so khớp 4 dạng PIN tạm; giải mã toàn bộ + đếm
  trước/sau + không đổi PIN + phiên giữ nguyên + lỗi 1 bản ghi không
  chặn lượt + idempotent + PIN băm chờ đăng nhập chuyển thẳng; cấp PIN
  tạm → đăng nhập → đặt PIN mới → đăng nhập lại; PIN cũ/PIN tạm sai;
  hết hạn/đã dùng; phiên cũ mất hiệu lực; bộ phận chưa mở màn chặn cấp.
- `npm run check` đạt 527 file/13 bộ phận; `npm run build` đạt 200 lượt màn.
- Chưa push, chưa nghiệm thu máy thật/Neon thật.

## File cần đẩy

backend/app-cu/server.js, server.js,
src/app/auth/0384-dang-nhap-that-phan-quyen-route.js,
src/app/data/0433-cai-dat-thi-hanh-that.js,
src/components/custom-screens/0103-so-lieu-cac-man-tinh-lai-tu-du-lieu-don-dung-chung.js,
package.json, src/config/app-config.js, index.html, README.md,
docs/cau-truc-man-route-quyen.md, docs/checklist-demo-v2.221226.33.md
(+ src/config/screen-registry.js nếu khác GitHub). Không đẩy dist/.

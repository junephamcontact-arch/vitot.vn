# Checklist v2.221226.36 — Rà toàn bộ PIN: PIN đúng vẫn không đăng nhập được

## Nguyên nhân gốc còn sót sau v32/v33 (bằng chứng code)

- PIN chính dạng băm SHA-256 hex đời cũ: `pinMatches` chỉ nhận dạng này
  cho PIN tạm, PIN chính nhập đúng vẫn báo sai PIN.
- PIN có số 0 đầu bị Sheet/Excel lưu thành số nên mất 0 đầu (6 số còn
  5/4 số) trước khi lưu thẳng/băm; PIN thẳng dính khoảng trắng/đuôi
  ".0" cũng không khớp.
- Trạng thái hồ sơ "Nghỉ phép"/"Nghỉ đột xuất" bị regex `/nghỉ/` khóa
  đăng nhập như nghỉ việc (cả backend lẫn lớp ngoài ghi đè thành
  "Nghỉ"), báo sai PIN chung chung. Tài khoản nghỉ thật nhập đúng PIN
  cũng báo sai PIN và đốt lượt thử khóa.
- Bộ phận ghi biến thể (Ship, Quản trị, Nhân sự, Marketing, không dấu,
  thừa khoảng trắng, dạng khóa ketoanth/ketoan-th) rơi "other": PIN
  đúng bị báo bộ phận chưa mở, không cấp được PIN tạm.
- PIN trùng nhiều tài khoản: đăng nhập dừng ở người xếp trước (vào
  nhầm người), người còn lại nhập đúng PIN của mình không vào đúng
  tài khoản.
- PIN tạm còn hạn nhưng hồ sơ nghỉ/mồ côi (mã đổi sau cắt Neon, trùng
  tên không phân định): rơi vào sai PIN chung + tính lượt khóa.
- Bộ phận tùy chỉnh chưa mở màn: máy chủ tạo phiên rồi lớp ngoài hủy,
  PIN tạm có nguy cơ bị tiêu oan; lỗi đúng PIN bị đệm cache lớp ngoài.

## Bản sửa (giữ nguyên PIN hiện tại, cộng trên v35)

- So khớp đủ dạng lưu cho PIN chính + tạm: thẳng, hai chiều
  `pinenc$v1$`, băm scrypt, SHA-256 cũ; thêm dạng mất 0 đầu, khoảng
  trắng/dấu chấm/gạch, đuôi ".0". Khớp xong chuyển lưu thẳng đúng số
  người dùng nhập; giải mã hai chiều tự động như v33; băm chuyển thẳng
  sau đăng nhập thành công.
- Trùng PIN: quét tất cả tài khoản khớp; thiết bị chính chỉ rõ người
  thì vào đúng người, không rõ thì báo PIN trùng (409, không tạo phiên
  nhầm, không tính sai PIN).
- Nghỉ phép/đột xuất đăng nhập bình thường; nghỉ việc/vô hiệu báo rõ
  tài khoản nghỉ (403), không đốt lượt thử khóa.
- Bộ phận biến thể quy về khóa chuẩn; bộ phận tùy chỉnh thật báo rõ
  chưa mở đăng nhập ngay tại máy chủ, không tạo phiên, không tiêu
  PIN tạm. PIN tạm mồ côi/hết hạn/đã dùng/tài khoản nghỉ báo riêng
  từng nguyên nhân; PIN tạm đúng vẫn qua khóa thử sai IP/tài khoản và
  bắt đặt PIN mới như v33.
- Admin Cài đặt → Bảo mật: đếm dạng lưu (thẳng/hai chiều/băm chờ đăng
  nhập/chưa đặt/sai định dạng + PIN tạm theo dạng) và danh sách tài
  khoản lỗi kèm nguyên nhân (băm chờ đăng nhập, hai chiều không giải
  mã được, PIN tạm hết hạn/đã dùng chưa đặt mới/mồ côi, nghỉ còn PIN,
  trùng PIN, bộ phận chưa mở, chưa đặt PIN, sai định dạng, bắt đổi
  PIN nhưng không còn PIN dùng được). Không hiện giá trị PIN.

## June nghiệm thu sau khi bản lên

1. Xác nhận app hiện `v2.221226.36`.
2. Mở Cài đặt → Bảo mật: xem dòng Dạng lưu PIN + danh sách Tài khoản
   lỗi PIN, đối chiếu từng người/nguyên nhân.
3. Cấp PIN tạm cho Phạm Nhật: đăng nhập PIN tạm trong 30 phút → đặt
   PIN mới ngay → vào app; PIN cũ/PIN tạm không dùng lại được.
4. Nhân viên thường đăng nhập PIN cũ nguyên vẹn (kể cả người đang
   Nghỉ phép); người trong danh sách lỗi xử lí theo nguyên nhân ghi
   kèm (cấp PIN tạm/sửa bộ phận/sửa trạng thái hồ sơ).

## Kiểm thử (giả lập, không Neon/POS thật, không PIN thật)

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.36/harness.mjs`:
  39 PASS, 0 FAIL (mọi dạng lưu đúng/sai, giải mã giữ nguyên PIN,
  băm/SHA/mất 0 đầu chuyển thẳng sau login, PIN tạm đúng/hết hạn/đã
  dùng/mồ côi/nghỉ/bắt đổi, khóa thử sai không chặn PIN tạm, tài
  khoản nghỉ, trùng PIN, health list không giá trị PIN).
- Harness v35 chạy lại đạt (giữ nguyên sửa Ship).
- `npm run check` đạt 527 file/13 bộ phận; `npm run build` đạt 200
  lượt màn. Chưa push, chưa nghiệm thu máy thật/Neon thật.

## File cần đẩy

backend/app-cu/server.js, server.js,
src/app/auth/0384-dang-nhap-that-phan-quyen-route.js,
src/app/data/0433-cai-dat-thi-hanh-that.js,
src/components/custom-screens/0103-so-lieu-cac-man-tinh-lai-tu-du-lieu-don-dung-chung.js,
package.json, src/config/app-config.js, index.html, README.md,
docs/cau-truc-man-route-quyen.md, docs/checklist-demo-v2.221226.36.md
(+ docs/checklist-demo-v2.221226.35.md và file v35 nếu chưa đẩy).
Không đẩy dist/.

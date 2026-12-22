# Checklist v2.221226.37 — Giải mã hết 29 PIN hai chiều, danh sách lỗi không trùng

## Bằng chứng live v36 (18:43 22/12/2026)

- Bảo mật: lưu thẳng 2, mã hóa hai chiều còn 29, băm 0, chưa đặt 1,
  PIN tạm thẳng 1; danh sách lỗi 35 dòng trùng tên; còn chữ cũ
  "yêu cầu đăng nhập để tự băm PIN" trái chốt June lưu thẳng.

## Nguyên nhân gốc

- Migration giải mã chạy đúng khi mở Bảo mật/Nhân sự, nhưng khóa giải
  mã PIN hai chiều đời cũ suy từ bí mật đầu tiên lúc mã hóa — thường
  là chuỗi Neon Nhân viên cũ khi thiếu `STAFF_PIN_SECRET`. Cắt sang
  Nhân viên-2 và xóa biến dự phòng làm khóa cũ biến mất khỏi danh
  sách ứng viên, 29 PIN không giải mã được, đếm không đổi.
- Danh sách lỗi cộng một dòng cho mỗi nguyên nhân và mỗi dòng hồ sơ
  trùng tên, PIN băm chờ đăng nhập cũng bị coi là lỗi.

## Bản sửa

- Khóa ứng viên giải mã quét mọi biến môi trường `DATABASE_URL` và bí
  mật liên quan (kể cả `DATABASE_URL_NHAN_VIEN_CU`/`_2` nếu có), chuỗi
  Neon còn lưu trong settings kết nối, và biến thể định dạng chuỗi
  (ngoặc, `postgres`/`postgresql`, `sslmode`/`channel_binding`) ở cả
  backend lẫn lớp ngoài. Chỉ giải mã nội bộ, không log giá trị.
- Mở Bảo mật/Nhân sự giải mã toàn bộ PIN hai chiều thành thẳng đúng
  nguyên PIN, ghi bền Neon, đếm lại thẳng tăng, hai chiều 0;
  idempotent, không đổi PIN, không đăng xuất.
- Nếu khóa cũ không còn ở bất kỳ biến/settings nào trên Render, dòng
  lỗi ghi rõ: Admin thêm biến `DATABASE_URL_NHAN_VIEN_CU` (chuỗi Neon
  Nhân viên cũ) rồi mở lại Bảo mật, hoặc cấp PIN tạm đặt PIN mới.
- Danh sách lỗi một dòng cho một tài khoản, gộp mọi nguyên nhân, bỏ
  trùng dòng; chỉ lỗi thật: chưa đặt, trùng PIN, nghỉ việc còn PIN,
  bộ phận chưa mở, PIN tạm mồ côi/hết hạn/đã dùng chưa đặt mới, hai
  chiều chưa giải mã được, sai định dạng. Lưu thẳng và băm một chiều
  không phải lỗi; xóa chữ băm cũ trên màn Bảo mật.

## June nghiệm thu sau khi bản lên

1. Xác nhận app hiện `v2.221226.37`, mở Cài đặt → Bảo mật.
2. Dòng Dạng lưu PIN: lưu thẳng tăng (2 + 29), mã hóa hai chiều còn 0.
   Nếu vẫn còn hai chiều, thêm biến `DATABASE_URL_NHAN_VIEN_CU` trên
   Render bằng chuỗi Neon Nhân viên cũ rồi mở lại Bảo mật.
3. Danh sách Tài khoản lỗi PIN không còn trùng tên; chỉ còn người
   thật lỗi kèm nguyên nhân.
4. Nhân viên đăng nhập PIN cũ nguyên vẹn, Admin xem/Copy PIN thẳng.

## Kiểm thử (giả lập, không Neon/POS thật, không PIN thật)

- Harness `kiem-tra-vitot-vn-v2.221226.37/harness.mjs`: 10 PASS —
  đúng bằng chứng live (thẳng 2, hai chiều 29 khóa Neon cũ định dạng
  khác, băm 0, chưa đặt 1, tạm thẳng 1) mở Bảo mật giải mã 29/29
  thành thẳng 31, hai chiều 0, PIN giữ nguyên, ghi bền; mở Nhân sự
  idempotent; danh sách lỗi không trùng dòng, lưu thẳng/băm không
  phải lỗi, chỉ lỗi thật, không chữ băm cũ.
- `npm run check` và `npm run build` đạt (xem báo cáo bản).

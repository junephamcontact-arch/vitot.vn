# Checklist v2.221226.38 — Gộp phần thiếu Neon Nhân viên cũ → Nhân viên-2

## Bối cảnh

- June cắt Nhân viên sang Nhân viên-2 lúc 16:44 22/12/2026 trước
  đồng bộ cuối: thiếu ròng 157 dòng (audit_log 119, notifications 32,
  login_log 8, sessions thừa 2) ở Neon cũ.
- June đã thêm biến `DATABASE_URL_NHAN_VIEN_CU` trên Render.
- Bảo mật 18:55: PIN lưu thẳng 31, hai chiều 0, băm 0, chưa đặt 1;
  4 tài khoản lỗi PIN June chốt không cần xử lí — bản này không đụng PIN.

## Bản sửa

- Cài đặt → Kết nối & đồng bộ: khối "Gộp phần thiếu: Neon Nhân viên
  cũ → Nhân viên-2", nút Kiểm kê phần thiếu và Gộp phần thiếu
  (xác nhận trong trang). Công cụ sao chép/đồng bộ cũ gỡ khỏi màn
  để không ghi đè Nhân viên-2 đang chạy.
- Kiểm kê: đếm dòng thiếu từng bảng theo khóa chính, không ghi gì.
- Gộp: nguồn Neon cũ chỉ đọc, đích Nhân viên-2 đang chạy; CHỈ INSERT
  dòng khóa chính chưa có (`ON CONFLICT DO NOTHING`), không UPDATE,
  không DELETE — dữ liệu mới sau 16:44 không bị ghi đè. Trùng khóa
  duy nhất phụ: chèn từng dòng, dòng vướng bỏ qua và đếm riêng.
- Bảng `sessions` bỏ qua (không hồi sinh phiên cũ); bảng không khóa
  chính bỏ qua, báo rõ. Gộp xong đối chiếu số dòng + còn thiếu từng
  bảng, ghi nhật ký Admin.
- Chặn: thiếu biến _CU, nguồn trùng đích, chuỗi sai dạng, đang chạy
  lượt gộp khác.

## Kiểm chứng

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.38/harness.mjs`
  ALL PASS 10: kiểm kê đúng số thiếu, không ghi khi kiểm kê, thêm
  đúng dòng thiếu, không ghi đè dữ liệu mới, không hồi sinh phiên,
  trùng khóa phụ bỏ qua, đối chiếu sau gộp, gộp lại thêm 0.
- `npm run check` + `npm run build` đạt.

## June nghiệm thu sau khi bản lên

1. Xác nhận app `v2.221226.38`, Cài đặt → Kết nối & đồng bộ →
   Kiểm kê phần thiếu: xem số thiếu từng bảng (kỳ vọng quanh
   audit_log/notifications/login_log như kiểm kê 16:42, có thể lệch
   ít do phát sinh).
2. Bấm Gộp phần thiếu → Xác nhận gộp phần thiếu: xem đã thêm bao
   nhiêu dòng, còn thiếu từng bảng về 0 (trừ sessions bỏ qua).
3. Mở Nhân sự/chấm công kiểm tra dữ liệu mới vẫn nguyên.
4. Gộp xong xóa biến `DATABASE_URL_NHAN_VIEN_CU` trên Render để cắt
   hẳn Neon cũ. Không xóa project Neon cũ khi chưa chốt riêng.

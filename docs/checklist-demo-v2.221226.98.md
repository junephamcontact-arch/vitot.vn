# Checklist v2.221226.98 — Đã nhận chỉ gửi trạng thái bằng Key riêng của Ship

## Nguyên nhân
- Lượt Đã nhận gộp chuyển trạng thái và `partner_fee` trong cùng một lần ghi POS.
- POS từ chối phần phí/tổ hợp hai trường thì toàn bộ lượt chuyển Đã nhận hỏng theo, đơn vẫn ở Đã gửi hàng.
- Client nuốt thông báo lỗi thật của máy chủ/POS thành câu chung nên không thấy gốc lỗi.

## Đã sửa đúng điểm
- Đã nhận chỉ gửi `status` bằng Key POS riêng của Ship, đúng một lần gọi POS; áp dụng cả Ship tự xác nhận và Admin/Vận đơn xác nhận loạt theo đúng Ship giữ đơn.
- `partner_fee` điền ở lượt riêng sau khi POS đã ghi Đã nhận và sổ/đối soát đã ghi; lỗi điền phí chỉ ghi trạng thái điền phí vào sổ, không chặn/không hoàn Đã nhận.
- Client hiện đúng thông báo lỗi máy chủ/POS trả về; thiếu Key POS và chưa Đã gửi hàng vẫn báo đúng việc như cũ.
- Không đụng hồ đơn, claim, giữ/hủy giữ, gán/gỡ hay các chức năng khác.

## Kiểm chứng
- Harness v98: payload Đã nhận chỉ có `status`, đúng Key Ship, một lần POS; điền phí riêng sau, lỗi phí không ném ra; client hiện đúng lỗi POS.
- `npm run check`; `npm run build`.
- [ ] Máy thật tài khoản Lê Tuấn Sơn: đơn Đã gửi hàng ấn Đã nhận chuyển trạng thái POS được; phí điền riêng sau, lỗi phí không chặn.

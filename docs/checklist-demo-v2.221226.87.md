# Checklist v2.221226.87 — Bỏ thông báo trạng thái cũ Ship

June báo 23/12/2026 vẫn thấy "Trạng thái không đúng, liên hệ Kho". Theo đặc tả luồng Ship/Vận đơn mới: chưa Đã gửi hàng chỉ báo **"Liên hệ Kho chuyển trạng thái để xác nhận."**

## Nguyên nhân gốc
- Hàm client ở màn thao tác trả câu cũ cho mọi trạng thái, kể cả POS 8/9 hợp lệ sau giữ/chụp.
- Lỗi máy chủ HTTP 409 bị client lấy làm trạng thái POS 409, rơi nhánh thông báo cũ.
- Nhiều đường client/server còn tự sinh câu cũ: thẻ theo dõi, cổng xác nhận, claim/quét, proof, gate kết quả, statusName không rõ, auto-release/SSE.

## Đã sửa
- Một câu chuẩn client + server: POS 8/9/không rõ/trạng thái khác chưa Đã gửi hàng đều "Liên hệ Kho chuyển trạng thái để xác nhận."
- POS 2: "Đã gửi hàng."; POS 6/7: báo đã hủy/đã xóa trên POS.
- Tách `httpStatus` khỏi `posStatus` ở tầng nhận lỗi; client chỉ đọc `posStatus` từ body lỗi.
- Chặn câu cũ từ máy chủ/đệm bản trước ở một cổng nhận lỗi; nhãn trạng thái không rõ là "Chưa rõ trạng thái".
- Không tìm thấy đơn/đơn đã hoàn thành/ghi kết quả chưa kiểm chứng báo đúng việc, không dùng câu cũ.

## Kiểm chứng
- Harness v87; `npm run check`; `npm run build`.
- [ ] Máy thật Ship: giữ/chụp đơn POS 8/9 không còn câu cũ.
- [ ] Đơn của tôi chưa Đã gửi hàng bấm 4 nút báo đúng câu mới.
- [ ] Admin/Vận đơn theo dõi đơn chưa Đã gửi hàng hiện đúng câu mới.

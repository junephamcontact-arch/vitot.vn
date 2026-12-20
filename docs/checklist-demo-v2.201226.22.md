# Checklist v2.201226.22

Local, chưa đẩy GitHub/deploy, June chưa nghiệm thu máy thật.

## Truy vết BACKEND_DATABASE_ERROR trên vitot.onrender.com (v21)
- Healthz live v21: `legacyReady=true`, đủ 4 biến Neon Sale/Kho/Ship/Nhân viên, nhưng `legacyError=BACKEND_DATABASE_ERROR` dính cứng.
- Nguyên nhân gốc ở lớp ngoài `server.js`: mọi dòng stderr của backend chứa `Neon|Postgres|DATABASE_URL` đều ghim `BACKEND_DATABASE_ERROR`, và không có đường xóa khi DB hồi phục (probe HTTP chỉ chạy khi backend chưa ready). Backend có hàng chục `console.error` chứa chữ PostgreSQL, gồm pool idle bị Neon cắt (bình thường, pool tự nối lại), lỗi thoáng qua đã tự thử lại, cảnh báo cầu tạm lúc khởi động — một dòng như vậy sau lúc ready là healthz báo lỗi vĩnh viễn dù app/DB đang chạy thật.
- Địa chỉ cũ vitot-vn sạch lỗi nhưng thiếu 3/4 Neon: càng chứng tỏ cờ này là lịch sử log, không phải sức khỏe DB hiện tại.

## Đã sửa
- Backend thêm `POST /api/internal/db-health` (secret nội bộ + loopback, trước ensureCache): SELECT 1 từng Neon đã cấu hình, trả boolean từng bộ phận, không chuỗi kết nối/thông điệp lỗi thô. Chưa cấu hình không tính hỏng; probe hỏng hoặc deptDown (cầu tạm vì lỗi kết nối) mới tính hỏng.
- Lớp ngoài: dòng log DB thật (auth/kết nối/quota/SELECT 1 lỗi/về cầu tạm, trừ pool lỗi nền) chỉ đánh dấu nghi ngờ và hẹn probe; probe đạt xóa lỗi, probe hỏng giữ `BACKEND_DATABASE_ERROR`. Probe gộp lượt, cache 60 giây, probe hỏng giãn tối thiểu 60 giây, định kỳ 5 phút trong 05:30–23:00 Bangkok, đêm yên tĩnh không tự đánh thức Neon.
- Healthz thêm `legacyDb {ok, checkedAt, depts}` để thấy đúng Neon nào hỏng nếu còn lỗi thật.

## Kiểm chứng local
- `npm run check` đạt 499 file; `npm run build` đạt 200 lượt màn, 54 CSS + 430 JS.
- Chạy local không Neon: healthz v2.201226.22, `legacyError=""`, `legacyDb.ok=true`.
- Giả lập một Neon hỏng (cổng đóng): healthz vẫn `BACKEND_DATABASE_ERROR`, `legacyDb.depts.sale.ok=false` — không làm sạch giả.

## Sau khi parent đẩy
- Kiểm `/healthz` địa chỉ chính đúng v2.201226.22: kỳ vọng `legacyError=""` và `legacyDb.ok=true` đủ 4 Neon. Nếu còn lỗi, `legacyDb.depts` chỉ đích danh bộ phận hỏng để xử lí tiếp (kiểm tra Neon Console/env bộ phận đó), không đoán.
- June nghiệm thu máy thật đăng nhập + Sale/Kho/Ship thao tác bình thường.

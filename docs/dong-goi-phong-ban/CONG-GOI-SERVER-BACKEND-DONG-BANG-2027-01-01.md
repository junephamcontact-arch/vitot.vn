# CỔNG GỌI SERVER THỐNG NHẤT — BACKEND ĐÓNG BĂNG (01/01/2027)

June chốt 14:05 01/01/2027: kết nối một luồng thông suốt việc gọi xuống
server, đóng gói rồi không động backend nữa.

## Một luồng duy nhất

1. Frontend: mọi `fetch` same-origin `/api/` qua cổng
   `src/app/data/0486-cong-goi-server-thong-nhat.js`.
   - Tối đa 4 lượt đồng thời/máy; ghi/auth ưu tiên, đọc thường kế,
     thông báo/poll nền cuối; FIFO trong cùng mức.
   - GET/HEAD trùng đang bay dùng chung một lượt, mỗi nơi nhận bản clone.
   - Timeout 25 giây đọc, 30 giây ghi, 60 giây quét/tải/xuất.
   - Retry tối đa 1 lần chỉ GET/HEAD, PUT/DELETE, hoặc ghi có
     `Idempotency-Key`/`clientOpId`; POST thường không tự gửi lại.
   - Lớp `vitotApiFetch` đã tự retry GET thì đánh dấu để cổng không
     retry chồng. SSE/EventSource giữ đường realtime riêng, không polling mới.
2. Backend Neon: mọi `dbQuery` qua cổng theo từng Neon trong
   `backend/app-cu/server.js`.
   - Tối đa 4 query đồng thời/Neon trên pool 6 client; chừa 2 client
     cho transaction `dbTx` và probe `SELECT 1`.
   - Ghi ưu tiên trước đọc, metrics/vân tay nền cuối.
   - Chờ cổng quá 8 giây đọc/12 giây ghi: lỗi `DB_GATE_TIMEOUT`
     trước khi chạy SQL, chưa ghi dữ liệu nên an toàn thử lại thủ công.
   - Pool kẹt/timeout kết nối: tái tạo pool giãn 30 giây như v6.010127.33;
     câu đọc thử lại một lần, câu ghi mất đáp không chạy lại.
3. POS/Drive/Gemini vẫn là cổng ngoài riêng đã cấu hình; không thêm
   webhook/polling/đường truyền. Ship/Vận đơn/Thu ngân và phiếu cân
   đóng gói không đổi logic nghiệp vụ.

## Đóng băng backend

- Từ v6.010127.34, không tự sửa backend/logic/API/database khi June
  chưa duyệt riêng từng điểm kèm nguyên nhân, phạm vi và cách kiểm chứng.
- Ngoại lệ duy nhất: lỗi hỏng chặn vận hành khẩn cấp thì sửa tối thiểu
  đúng điểm lỗi, báo June ngay và ghi bổ sung vào gói này.
- Frontend giao diện vẫn sửa theo yêu cầu June trên component sẵn có;
  không đổi hợp đồng API đã đóng gói nếu chưa duyệt.

## Checklist nghiệm thu

- [ ] Mở app Admin/Kho/Sale: dữ liệu tải đủ, không tab 0 giả.
- [ ] Tạo/cân/xác nhận phiếu cân hôm nay: loa, trạng thái, mã POS đúng.
- [ ] Bấm đúp nút ghi: không tạo trùng phiếu/đơn.
- [ ] Ship/Vận đơn/Thu ngân: giữ nguyên luồng đã khóa.
- [ ] Mất mạng thoáng: GET tự thử lại một lần; POST thường báo lỗi rõ,
      không tự gửi lại gây trùng.
- [ ] Neon bận: app báo chưa kết nối/bận, giữ dữ liệu đang hiện.

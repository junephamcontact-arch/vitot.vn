# Checklist v1.201226.34 — xem trước gộp backend app cũ

- Giao diện demo tách màn độc lập, đăng nhập PIN thật qua backend app cũ.
- Cầu `/api/legacy/*` kèm token phía server, mặc định chỉ đọc; ghi trả 423.
- Mã backend cũ ở `backend/app-cu/` để chuyển GitHub vitot.vn khi June chốt.
- Không đổi vitot.onrender.com, không đẩy bản này.

# Checklist v2.201226.19

Local, chưa đẩy GitHub/deploy, June chưa nghiệm thu máy thật.

- Sửa nhãn bộ phận và chữ chính biến mất toàn app.
- Nguyên nhân: CSS bỏ chữ phụ ẩn `.cfg-text`, trong khi lớp giao diện gắn class này lên tiêu đề, nút và nhãn chính như tên bộ phận.
- Chỉ bỏ `.cfg-text` khỏi danh sách ẩn; chữ giải thích phụ vẫn ẩn như chốt trước.

## Nghiệm thu máy thật chờ June
- Mở Cài đặt → Tài khoản & tổ chức: tên từng bộ phận hiện cạnh số người.
- Rà Sale/Kho/Ship/Admin: tiêu đề, nút và nhãn chính hiện đủ; chữ giải thích nhỏ thừa vẫn không hiện.

# Checklist v1.201226.33 — hộp Cài đặt chưa lưu giả khi tải lại

- Chỉ khóa June thật sửa mới tính chưa lưu.
- Dữ liệu tải về đồng bộ nháp theo giá trị đã lưu.
- Hủy giữ nháp ở lại; Rời đi bỏ nháp đi tiếp.

## Đổi Render vitot.onrender.com sang GitHub vitot.vn — CHƯA thực hiện, chờ June xác nhận

- Render cho đổi backing repo trong Settings > Build > Source > Edit, giữ service/URL/cấu hình và tự deploy; env của service không bị xóa khi đổi repo, nhưng phải chụp danh sách tên biến + sao lưu giá trị ngoài Git trước.
- RỦI RO CHẶN: app mới đang proxy đăng nhập/dữ liệu qua VITOT_UPSTREAM=https://vitot.onrender.com (app cũ). Đổi chính service vitot sang repo vitot.vn sẽ làm upstream tự gọi chính nó, đăng nhập/PIN/thiết bị/vị trí và API dữ liệu app cũ mất.
- Cách an toàn: giữ app cũ chạy ở service riêng (đổi tên miền phụ/backend), hoặc chuyển toàn bộ backend đăng nhập/dữ liệu app cũ vào vitot.vn trước; sao lưu env Neon/POS/secret, kiểm tra đăng nhập từng bộ phận trên vitot-vn, rồi mới đổi nguồn service chính và giữ đường rollback về repo app cũ.
- Cần June xác nhận phương án giữ backend riêng hay gộp backend, và thời điểm đổi, trước khi thao tác Render.

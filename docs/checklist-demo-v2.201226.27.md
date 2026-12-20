# Checklist v2.201226.27 — Giữ dữ liệu cũ đến khi dữ liệu mới sẵn sàng

June 20/12/2026: mỗi lần load mất hết dữ liệu, phải chờ một lúc mới có lại.

## Nguyên nhân

- Tải lại trang làm state demo trống trước; đăng nhập xong vẽ ngay màn trống/0, dữ liệu Neon/POS về sau mới vẽ lại.
- Màn chờ đóng chỉ vì đã đăng nhập, không chờ dữ liệu đầu tiên.
- Lớp dữ liệu trung tâm thay toàn bộ dataset theo một lượt tải; nguồn thiếu/lỗi có thể làm màn khác về trống/0.
- Một số màn tự xóa dữ liệu cũ khi một nguồn phụ lỗi.

## Đã sửa

- Màn đang xem được lưu trong bộ nhớ tab và khôi phục sau khi máy chủ xác nhận đúng tài khoản + đúng đường dẫn; màn cũ đứng nguyên tới khi dữ liệu mới áp xong rồi thay một lần.
- Chưa có màn cũ (đăng nhập đầu) thì màn chờ giữ tới khi dữ liệu sẵn sàng, không lộ màn trống/0.
- Trong phiên, từng dataset chỉ thay khi nguồn đó tải thành công; nguồn lỗi/thiếu giữ bản cũ, thử lại sau 30 giây.
- Giám sát Ship, đóng góp cải tiến, đo truyền Neon và danh sách kết nối giữ dữ liệu cũ khi lượt mới lỗi/thiếu.
- Đăng xuất, hết phiên hoặc đổi tài khoản xóa màn đã lưu; không hiện dữ liệu người trước trên máy dùng chung.
- Không lưu mật khẩu/PIN/khóa/token trong màn đã lưu.

## June nghiệm thu máy thật

- [ ] Mở một màn có dữ liệu (Ship/Kho/Sale/Admin), bấm tải lại trang: dữ liệu cũ hiện ngay sau đăng nhập, không mất thành trống/0 rồi mới quay lại.
- [ ] Cập nhật bản mới: nhân viên giữ nguyên màn/dữ liệu trong lúc cập nhật nền.
- [ ] Đăng xuất rồi đăng nhập tài khoản khác trên cùng máy: không thấy dữ liệu tài khoản trước.
- [ ] Mất mạng/nguồn lỗi khi làm mới: dữ liệu đang hiện vẫn giữ, không về 0.
- [ ] Chuyển màn trong lúc đang tải: vào đúng màn mới, không bị kéo về màn cũ.

# CHUẨN UI NÚT + TOAST VITOT

> June chốt 31/12/2026, mốc v6.311226.15. Các nút và toast dùng chung kích thước/bố cục, chỉ thay nội dung và màu ý nghĩa.

## Nút
- PC: nút thường cao tối thiểu 36px; nút nhỏ 32px; tab/chip lọc 32px.
- Mobile: nút thường 40px; nút nhỏ/tab/chip 36px.
- Bo góc 10px mọi nút/tab/chip; icon 16px (nút nhỏ/tab 15px), khoảng icon–chữ 6–7px.
- Nút chỉ icon vuông đúng chiều cao nút tương ứng.
- Chính/phụ/nguy hiểm/tinted/plain/link giữ màu ý nghĩa cũ, không đổi logic/chức năng/phân quyền.
- Chữ dài được xuống dòng trong nút, không tràn ngang; nút cùng hàng cùng chiều cao tối thiểu.

## Toast
- Luôn góc trên phải dưới topbar; Mobile sát hai lề 12px, không tràn.
- Một bố cục: icon tròn 28px — nội dung — nút đóng 32px PC/36px Mobile.
- Rộng tối đa 400px PC, cao tối thiểu 52px PC/54px Mobile, bo góc 10px, viền trái 4px theo loại.
- Thành công xanh, lỗi đỏ, cảnh báo vàng, thông tin xanh dương; chỉ màu/icon/nội dung thay đổi.
- Thời lượng giữ chuẩn hiện hành: thường khoảng 3,2 giây, cảnh báo 3,8 giây, lỗi 4,75 giây; luôn có nút đóng, chống lặp cùng nội dung 8 giây.

## Nguồn chuẩn
- CSS khóa cuối: `src/styles/layout/0098-chuan-nut-toast-toan-app.css`.
- Không thêm lớp CSS nút/toast riêng theo màn; cần đổi chuẩn thì sửa đúng file trên, tăng version, nghiệm thu PC + Mobile.
- Ba nguyên tắc hệ thống: vận hành độc lập không AI can thiệp, chỉ cổng kết nối cấu hình; luồng tốt thì lean code rồi đóng gói; tối ưu đường truyền/token hiệu suất tối đa.

# CHUẨN UI NÚT + TOAST VITOT

> June chốt 31/12/2026, mốc v6.311226.15; cập nhật 01/01/2027 18:05 mốc v6.010127.51: nút/tab cao đúng 20px, bo 5px như ảnh Phiếu cân, giao diện cố định vị trí không nhảy. Các nút và toast dùng chung kích thước/bố cục, chỉ thay nội dung và màu ý nghĩa.

## Nút
- PC + Mobile: nút thao tác/tab/chip lọc/segmented/phân trang/nút lịch chính cao đúng 20px, bo góc 5px, chữ 12px một dòng, icon 12px, padding ngang 8px.
- Mobile hình nút vẫn 20px; vùng chạm mở rộng vô hình ±10px dọc để dễ bấm, không chiếm layout/không tràn ngang.
- Nút chỉ icon vuông 20×20px. Ô tìm kiếm cao bằng nút: 20px, bo 5px.
- Thanh tab chính Done giữ nguyên slot cố định ngoài vùng cuộn ngay dưới topbar; thanh cao tối thiểu 42px, tab trái, ngày/lịch sát phải, render/chuyển tab/cuộn không nhảy.
- Ngoại lệ giữ vùng chạm/vận hành: điều hướng sidebar/bottom nav/topbar, FAB quét, PIN, ô preset/ngày trong popover lịch (bo 5px).
- Chính/phụ/nguy hiểm/tinted/plain/link giữ màu ý nghĩa cũ, không đổi logic/chức năng/phân quyền.

## Toast
- Luôn góc trên phải dưới topbar; Mobile sát hai lề 12px, không tràn.
- Một bố cục: icon tròn 28px — nội dung — nút đóng 20px.
- Rộng tối đa 400px PC, cao tối thiểu 52px PC/54px Mobile, bo góc 5px, viền trái 4px theo loại.
- Thành công xanh, lỗi đỏ, cảnh báo vàng, thông tin xanh dương; chỉ màu/icon/nội dung thay đổi.
- Thời lượng giữ chuẩn hiện hành: thường khoảng 3,2 giây, cảnh báo 3,8 giây, lỗi 4,75 giây; luôn có nút đóng, chống lặp cùng nội dung 8 giây.

## Nguồn chuẩn
- CSS nền: `src/styles/layout/0098-chuan-nut-toast-toan-app.css`; CSS khóa cuối 20px/bo 5px: `src/styles/layout/0106-chuan-nut-tab-20px-bo-5px.css`.
- Không thêm lớp CSS nút/toast riêng theo màn; cần đổi chuẩn thì sửa đúng file trên, tăng version, nghiệm thu PC + Mobile.
- Ba nguyên tắc hệ thống: vận hành độc lập không AI can thiệp, chỉ cổng kết nối cấu hình; luồng tốt thì lean code rồi đóng gói; tối ưu đường truyền/token hiệu suất tối đa.

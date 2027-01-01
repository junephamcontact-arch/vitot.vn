# CHUẨN SHAPE / BẢNG PC-MOBILE VITOT

June chốt 01/01/2027 20:02, live v6.010127.59.

- Thanh tab/nút chức năng cố định là khung giao diện hiện ngay; dữ liệu kéo vào nội dung bên dưới sau.
- Panel/thẻ/KPI dùng shape phân tách rõ: nền trắng, viền xanh nhạt, bo 12px, bóng nhẹ; đầu panel có đường phân tách.
- Tab và nút chức năng tách rõ trên thanh cố định mẫu KPI; ô/nút/tab cao 30px, bo 5px.
- Dữ liệu dạng bảng: PC hiển thị đầy đủ cột, cuộn ngang có kiểm soát khi bảng rộng; tiêu đề cột xanh nhạt, dòng xen kẽ/hover rõ.
- Mobile chỉ giữ cột quan trọng (mã/tên, trạng thái, tổng/tồn/số lượng, thời gian) và cột thao tác; cột phụ ẩn tự động.
- Mỗi dòng bảng Mobile có nút **Chi tiết** mở center modal chứa toàn bộ nhãn/giá trị của dòng.
- Modal mở giữa màn PC/Mobile, bo 14px, không bám đáy Mobile.
- Toast nằm dưới topbar + thanh cố định, tối đa 2 thông báo, thân toast bấm xuyên qua để không đè/chặn thao tác; chỉ nút đóng/hành động nhận bấm.
- Không đổi backend/dữ liệu/quyền/vận hành; không chạm luồng khóa Ship/Vận đơn/Thu ngân.

Lớp khóa: `src/app/data/0494-giao-dien-shape-bang-mobile-chi-tiet.js`, `src/styles/layout/0111-shape-bang-pc-mobile-toast-modal.css`.

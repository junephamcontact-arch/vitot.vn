# CHUẨN UI NÚT + TOAST VITOT

> June chốt 31/12/2026, mốc v6.311226.15; cập nhật 01/01/2027 18:15 mốc v6.010127.52: ô nhập/chọn/tìm kiếm/nút/tab đồng bộ cao đúng 30px, bo 5px, chữ căn giữa dọc, bố cục thẳng hàng (thay chuẩn 20px v51 quá thấp), giao diện cố định vị trí không nhảy. Các nút và toast dùng chung kích thước/bố cục, chỉ thay nội dung và màu ý nghĩa.

## Nút
- PC + Mobile: ô nhập/chọn/ngày/tìm kiếm, nút thao tác/tab/chip lọc/segmented/phân trang/nút lịch chính cao đúng 30px, bo góc 5px, chữ 13px một dòng căn giữa dọc, icon 14px, padding ngang 10px. Nhãn 12px, hàng lọc/form đáy thẳng hàng.
- Mobile ô/nút/tab vẫn 30px; vùng chạm nút mở rộng vô hình ±5px dọc để dễ bấm, không chiếm layout/không tràn ngang. Ô nhập chữ Mobile font 16px chống iOS tự zoom.
- Nút chỉ icon vuông 30×30px. Ô tìm kiếm/select cao bằng nút: 30px, bo 5px. Ngoại lệ: textarea nhiều dòng, checkbox/radio, PIN đăng nhập khóa chuẩn, điều hướng/FAB/ô ngày popover lịch.
- Thanh tab chính Done giữ nguyên slot cố định ngoài vùng cuộn ngay dưới topbar; thanh cao tối thiểu 42px, tab trái, ngày/lịch sát phải, render/chuyển tab/cuộn không nhảy.
- Ngoại lệ giữ vùng chạm/vận hành: điều hướng sidebar/bottom nav/topbar, FAB quét, PIN, ô preset/ngày trong popover lịch (bo 5px).
- Chính/phụ/nguy hiểm/tinted/plain/link giữ màu ý nghĩa cũ, không đổi logic/chức năng/phân quyền.

## Toast
- Luôn góc trên phải dưới topbar; Mobile sát hai lề 12px, không tràn.
- Một bố cục: icon tròn 28px — nội dung — nút đóng 30px.
- Rộng tối đa 400px PC, cao tối thiểu 52px PC/54px Mobile, bo góc 5px, viền trái 4px theo loại.
- Thành công xanh, lỗi đỏ, cảnh báo vàng, thông tin xanh dương; chỉ màu/icon/nội dung thay đổi.
- Thời lượng giữ chuẩn hiện hành: thường khoảng 3,2 giây, cảnh báo 3,8 giây, lỗi 4,75 giây; luôn có nút đóng, chống lặp cùng nội dung 8 giây.

## Nguồn chuẩn
- CSS nền: `src/styles/layout/0098-chuan-nut-toast-toan-app.css`; CSS khóa cuối 30px/bo 5px: `src/styles/layout/0107-chuan-o-nut-tab-30px-bo-5px.css`.
- Không thêm lớp CSS nút/toast riêng theo màn; cần đổi chuẩn thì sửa đúng file trên, tăng version, nghiệm thu PC + Mobile.
- Ba nguyên tắc hệ thống: vận hành độc lập không AI can thiệp, chỉ cổng kết nối cấu hình; luồng tốt thì lean code rồi đóng gói; tối ưu đường truyền/token hiệu suất tối đa.

- Cập nhật v6.010127.53 (June 18:19 01/01/2027): mọi màn chức năng chính một thanh tab cố định cùng hàng như mẫu KPI; chip lọc cấp màn (Hồ sơ nhân sự: chip bộ phận) + nút chức năng page-head (Thêm nhân sự/Thêm bộ phận...) + ngày/lịch nằm cùng thanh 30px bo 5px, tab/chip trái cuộn ngang, nút/ngày phải, nội dung thay đổi bên dưới, không lệch dòng PC/Mobile. Ship/Vận đơn/Thu ngân khóa giữ nguyên.

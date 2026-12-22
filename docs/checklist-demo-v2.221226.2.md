# Checklist v2.221226.2 — khối ĐVT Cài đặt Kho phong cách tối

## June chốt
- Đổi khối ĐVT tính trong Cài đặt Kho (ảnh 2 chip sáng) sang thiết kế ảnh 1: thẻ nền đen bo góc lớn, tiêu đề "Đơn vị tính kho" trắng, badge xanh số đơn vị góc phải, lưới tên ĐVT + "Đơn vị #01...", dấu ... từng mục, phần "Thêm đơn vị tính" ô nhập pill viền mờ + nút "+ Thêm" trắng, dòng quyền nhỏ dưới.
- Chỉ khối này tối theo lệnh June, không đổi toàn app sang tối; giữ nguyên chức năng thêm/sửa/xóa ĐVT, phân quyền Admin/Giám đốc/Quản lí kho, dữ liệu thật Neon Kho.

## Đã dựng
- Thẻ tối thay hàng chip sáng + nút Thêm ĐVT cũ; bỏ hàng "Thêm ĐVT" trùng của panel 0451 (Thêm kho + Ngưỡng sắp hết giữ nguyên sáng bên dưới).
- Lưới PC 3 cột, Mobile 2 cột không tràn; badge hiện số ĐVT thật, tự cập nhật khi thêm/xóa.
- Dấu ... mở menu Sửa/Xóa dùng đúng handler/modal cũ; ô nhập + nút Thêm (Enter cũng thêm) gọi đúng endpoint thêm ĐVT hiện có, thêm xong xóa ô nhập.
- Đóng gói (Kho không phải quản lí) không thấy ô thêm và dấu ... như luật cũ.

## Kiểm chứng local
- `npm run check` đạt 521 file/13 bộ phận; `npm run build` 200 lượt màn, 76 CSS + 446 JS.
- Harness mock API PC 1280 + Mobile 390 (`~/workspace/kiem-tra-vitot-vn-v2.221226.2/report.json`): badge "11 đơn vị", 11 mục, PC 3 cột/Mobile 2 cột, nền thẻ rgb(10,10,11), không tràn ngang, 0 lỗi JS; thêm "Lít" thành 12 + badge 12, menu ... mở Sửa đổi "Hộp" thành "Hộp giấy", Xóa "Lít" về 11 — POST mock đủ add/update/delete, không ghi dữ liệu thật. Ảnh khối ĐVT PC/Mobile cùng thư mục.

## Chưa làm / chờ June
- Chưa push/deploy trong nhiệm vụ này; June chưa nghiệm thu máy thật.

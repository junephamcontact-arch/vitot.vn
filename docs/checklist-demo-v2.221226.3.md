# Checklist v2.221226.3 — khối ĐVT nền trắng có viền

## June chốt
- Đổi nền đen khối "Đơn vị tính kho" (v2.221226.2) thành trắng có viền.
- Giữ nguyên bố cục/chức năng/phân quyền: lưới ĐVT + "Đơn vị #01...", dấu ··· sửa/xóa, ô nhập pill + nút "+ Thêm", badge số đơn vị, dòng quyền.

## Đã dựng
- Chỉ đổi màu trong `src/styles/layout/0057-dvt-tinh-kho-nhap.css`: thẻ nền trắng, viền xám `#d4d8dc` bo góc 20px, tiêu đề/tên ĐVT đen, phụ đề xám, badge xanh nhạt chữ xanh đậm, dấu ··· xám, menu ··· trắng viền xám, ô nhập trắng viền xám (focus viền xanh Vitot), nút "+ Thêm" trắng viền xám chữ đen.

## Kiểm chứng local
- `npm run check` đạt 521 file/13 bộ phận; `npm run build` 200 lượt màn, 76 CSS + 446 JS.
- Harness mock PC 1280 + Mobile 390 (`~/workspace/kiem-tra-vitot-vn-v2.221226.3/report.json`): nền thẻ `rgb(255,255,255)`, badge "11 đơn vị", 11 mục, PC 3 cột/Mobile 2 cột, không tràn ngang, 0 lỗi JS; thêm/sửa/xóa mock đạt, không ghi dữ liệu thật. Ảnh khối ĐVT PC/Mobile cùng thư mục, đã xem ảnh PC: nền trắng, viền rõ, chữ đen đọc tốt.

## Chưa làm / chờ June
- Chưa push/deploy trong nhiệm vụ này; June chưa nghiệm thu máy thật.

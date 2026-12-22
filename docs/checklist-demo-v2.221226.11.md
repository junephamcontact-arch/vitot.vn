# Checklist v2.221226.11 — Icon giữa container toàn app

June yêu cầu 22/12/2026: chỉnh lại các icon phải nằm giữa container.

## Đã sửa
- Thêm lớp CSS dùng chung `src/styles/layout/0080-icon-giua-container.css`, đăng ký nạp cuối trong `tools/build-static.mjs` để thắng các lớp cũ đặt icon lệch trái/trên.
- Container chỉ chứa icon (chip thẻ trang chủ, FAB quét, brand-mark, avatar, chevron sidebar, nút đóng, toast-x, icon-only): `display:grid; place-items:center`, icon `margin:auto`.
- Nút chỉ có một icon (chuông header, menu, đóng, xóa): flex căn giữa cả ngang/dọc qua `:has(>svg.ic:only-child)`.
- Hàng icon + chữ (nút, segmented, sidebar cấp cha, KPI, panel-head, ô tìm kiếm, dòng ghi chú Ship, banner cân PC): `align-items:center`, icon bỏ margin lệch, thẳng hàng chữ.
- Sidebar rail Tablet: icon giữa nút. Bottom Navigation: icon giữa ngang nút, FAB giữa nút tab. Chuông cân Mobile: icon giữa vòng tròn chuông.
- Không đổi tên mục, chức năng, bố cục, dữ liệu, phân quyền hay API.

## Kiểm chứng
- `npm run check` đạt: 525 file, registry 13 bộ phận. Build: 79 CSS + 448 JS.
- Harness mock PC 1440 (Kho/Admin/Sale trang chủ) + Mobile 390 (Kho/Ship/Admin), đo tâm icon so tâm container: sidebar + chevron lệch dọc/ngang 0px; thẻ chip 0px; KPI icon lệch dọc 0px; nút icon 0px; nút icon+chữ lệch dọc 0px; Bottom Navigation lệch ngang tối đa 0,01px; FAB 0px; chuông cân Mobile 0px. Tổng điểm lệch quá 1px: 0. Không tràn ngang, 0 lỗi JS.
- Báo cáo đo: `workspace/kiem-tra-vitot-vn-v2.221226.11/report.json`, ảnh PC/Mobile cùng thư mục.
- Chưa push/deploy, chưa June nghiệm thu máy thật.

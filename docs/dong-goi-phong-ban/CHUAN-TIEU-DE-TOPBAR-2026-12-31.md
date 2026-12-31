# ĐÓNG GÓI — CHUẨN TIÊU ĐỀ TOPBAR (v6.311226.19)

- PC/Tablet: tiêu đề màn chính chỉ hiện một lần trên topbar cố định.
- Tiêu đề lặp trong nội dung bị ẩn ở mọi mẫu đầu màn: `.page-head h1`, `.sm-top h2` (Vận đơn/Kho), panel đầu màn.
- Nút hướng dẫn/làm mới nằm cạnh tiêu đề topbar PC; Xuất Excel và thao tác màn giữ nguyên vị trí cạnh phải nội dung.
- Mobile giữ tiêu đề/nút hướng dẫn trong nội dung và nút mở menu.
- Không đổi chức năng/logic/phân quyền/dữ liệu; không thêm truy vấn hay đường truyền.
- File: `src/app/data/0482-tieu-de-man-tren-topbar-pc.js`, `src/styles/layout/0096-tieu-de-man-tren-topbar-pc.css`.
- Checklist: Vận đơn PC chỉ một chữ Vận đơn, Xuất Excel cạnh phải; Kho/Admin/Sale không trùng tên; Mobile vẫn thấy tiêu đề và mở menu được.

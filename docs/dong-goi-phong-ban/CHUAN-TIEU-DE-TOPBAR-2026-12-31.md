# ĐÓNG GÓI — CHUẨN TIÊU ĐỀ TOPBAR (v6.010127.40)

- June chốt 01/01/2027: tên tab/màn chính chỉ hiện **một lần trên topbar**, PC lẫn Mobile; không lặp lại tên ở dưới.
- Ẩn mọi tiêu đề trùng tên màn trong nội dung: `.page-head h1`, `.sm-top h2`, `.panel-head h3`, `.set-head h3` của Cài đặt, tiêu đề đầu màn và băng chữ đánh số kiểu `02 · Tên màn`.
- Đầu khối chỉ còn tiêu đề lặp thì bỏ hẳn hàng trống; còn mô tả, trạng thái, tìm kiếm, bộ lọc, Xuất Excel hoặc thao tác thật thì giữ nguyên phần đó.
- Nút hướng dẫn/làm mới nằm cạnh tiêu đề topbar PC/Mobile; Mobile giữ logo, menu drawer, chuông và tài khoản, tiêu đề một dòng không tràn.
- Không đổi chức năng/logic/phân quyền/dữ liệu; không thêm truy vấn hay đường truyền.
- File: `src/app/data/0482-tieu-de-man-tren-topbar-pc.js`, `src/styles/layout/0096-tieu-de-man-tren-topbar-pc.css`.
- Checklist: Vai trò & phân quyền chỉ một tên trên topbar, không còn dòng icon + tên và băng `02 · ...` ở dưới; Vận đơn/Kho/Admin/Sale/Cài đặt không trùng tên; tìm kiếm/hướng dẫn/làm mới/thao tác vẫn dùng được PC/Mobile.

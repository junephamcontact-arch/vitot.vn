# PHÂN QUYỀN MA TRẬN THẬT — 01/01/2027

- Mục Cài đặt 02: chọn bộ phận hoặc một người, tùy chỉnh từng chức năng thật Xem/Tạo/Sửa/Xóa/Duyệt/Xuất + phạm vi Việc của mình/Bộ phận mình/Toàn hệ thống.
- Mẫu Admin/Ban lãnh đạo khóa chuẩn. Mẫu Quản lí bộ phận/Nhân viên/Giám sát độc lập áp vào nháp của đối tượng đang chọn; Admin bấm Lưu ma trận mới có hiệu lực.
- Mặc định và quyền hiện có giữ nguyên tới khi Admin lưu. Ngoại lệ một người thắng chuẩn bộ phận; nút Về chuẩn bộ phận xóa ngoại lệ.
- Cấu hình hệ thống chỉ Admin: server chặn cấp chức năng settings-* (trừ Cài đặt Kho nghiệp vụ) cho bộ phận/người khác; Admin/Giám đốc không chỉnh ma trận tại đây.
- Mỗi lượt lưu ma trận chụp lịch sử trước khi đổi (giữ 5 bản), có Khôi phục bản trước và nhật ký thao tác.
- Backend chỉ mở đúng phần quyền: grant chi tiết c/e/d/ap/x + scope, canAction và cổng needAct phân loại Tạo/Sửa/Xóa/Duyệt/Xuất. Không đổi luồng Ship/Vận đơn/Thu ngân/Kho/Sale.
- Kiểm chứng: build/check đạt; harness giả lưu bộ phận, chặn cấu hình, khóa Admin, rollback và audit đạt. Chờ June nghiệm thu máy thật một bộ phận và một người.
- v6.010127.38: bỏ khối Điều chỉnh mức quyền hiện tại và thanh Lưu phân quyền cũ cho gọn; dữ liệu mức Quản lí/Nhân viên hiện có vẫn giữ hiệu lực cho duyệt việc theo bộ phận, lịch sử khôi phục ma trận giữ nguyên.
- v6.010127.39: thiết kế lại thẻ Mẫu quyền mục 02 gọn/chuyên nghiệp PC/Mobile — tên + số người một hàng, mô tả/trạng thái toàn chiều rộng, không vỡ chữ dọc; chỉ giao diện, không đổi quyền/backend/vận hành.

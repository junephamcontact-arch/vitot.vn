# Checklist v2.221226.1 — phòng Kho theo đặc tả 22/12/2026

## June chốt
- Dựng giao diện, số liệu Kho theo đặc tả đã chốt, **bỏ các mặc định kèm theo**: không ngưỡng sắp hết mặc định 5 (chưa đặt ngưỡng theo ĐVT thì không coi sắp hết), không giữ tạm 15 phút tự nhả (giữ tới khi Sale Mua/Hủy mua), không bắt mã đơn POS khi Mua, không áp mặc định Mục 9 chưa chốt.
- 5 chốt: kiểm kho chờ Kế toán/Giám đốc duyệt mới điều chỉnh tồn; sắp hết tùy chỉnh ngưỡng theo ĐVT, lệch tồn so kho POS Pancake; Sale bấm Mua hàng/Hủy mua; đề xuất nhập Giám đốc/Kế toán duyệt chỉ lưu trữ, không tự phiếu nhập; xuất vượt tồn chặn, báo quản lí.

## Đã dựng
- Trang chủ Kho 6 mục Nhập–Xuất–Chế biến–Phiếu cân–Sắp hết hàng–Lệch tồn; Bottom Navigation Trang chủ–Nhập hàng–Xuất hàng–Cân đồ–Chức năng, bỏ FAB tabbar Kho.
- Nhập/Xuất/Kiểm nhiều dòng, thùng rác từng dòng, NCC không bắt buộc, ghi chú, dòng tổng số sản phẩm, Hủy không ghi database/không upload ảnh, Lưu mới upload ảnh Drive riêng từng loại (nhập/xuất/kiểm/chế biến/cân) rồi ghi Neon Kho.
- Kiểm kho lưu = Chờ duyệt kiểm, tồn không đổi; Kế toán/Giám đốc/Admin duyệt mới điều chỉnh tồn theo chênh lệch đã lưu, từ chối bắt buộc lý do.
- Chế biến nối backend thật: phiếu xuất Sang chế biến còn tồn, ĐVT chính nhập sẵn khớp ĐVT xuất, thêm ĐVT nguyên liệu + số lượng từng ĐVT, thành phẩm/hủy/dư, % từng dòng, hủy > 0 bắt buộc ảnh + lý do.
- Cân đồ: Sale Yêu cầu cân/Hủy, thẻ Kho mã cân/tên Sale/ngày-giờ/Tên + Mã mẫu/ghi chú nổi bật, Cân ngay quét tự động, Đã cân thành công, Hết hàng góc phải thẻ, loa 5 giây giữ nguyên; cân xong giữ tạm tồn khả dụng không hết hạn; Sale chủ phiếu Mua hàng (phiếu xuất tự động, không mã POS, chống trùng) / Hủy mua (nhả giữ, thẻ chìm); Kho không bấm thay.
- Tra cứu tồn 5 tab chạy thật, sắp hết chỉ theo ngưỡng ĐVT đã đặt, lệch tồn hiện tồn app/tồn POS/chênh lệch, giữ tạm tách khả dụng; Đề xuất nhập hàng điền sẵn sản phẩm, Giám đốc/Kế toán/Admin duyệt chỉ lưu trữ.
- Lịch sử phiếu lọc máy chủ Hôm nay/Hôm qua/7 ngày/Tháng này/Tùy chọn, bảng tổng Phiếu nhập/xuất/chế biến/cân/kiểm, không seed demo.
- Cài đặt Kho: Admin/Giám đốc/Quản lí kho thêm ĐVT, thêm kho, đặt/xóa ngưỡng sắp hết theo ĐVT; đóng gói không thấy.
- Backend: bảng `kho_warehouses`, `kho_unit_thresholds`; xuất vượt khả dụng chặn đúng câu "Vượt tồn, báo quản lí."; chặn sản phẩm ngoài danh mục POS khi snapshot có dữ liệu.

## Kiểm chứng local
- `npm run check` đạt 521 file/13 bộ phận; `npm run build` đạt 200 lượt màn, 76 CSS + 446 JS.
- Harness mock API Mobile 390 + PC 1280 (`~/workspace/kiem-tra-vitot-vn-v2.221226.1/report.json`): tabbar đúng 5 mục, trang chủ đủ 6 mục, form nhập có dòng tổng + Lưu phiếu nhập, Hủy 0 POST slips/photo, tồn đủ 5 tab, lịch sử có bảng tổng, không tràn ngang, 0 lỗi JS. Ảnh trang chủ/tồn Mobile cùng thư mục.
- Harness backend trích hàm thật: vai quản lí/đóng gói/kế toán, ngưỡng alias kg, chặn ngoài POS, nhập 10 → kiểm chờ duyệt tồn 10 → duyệt đếm 7 tồn 7 → từ chối tồn không đổi.
- Harness overlay cân/tồn/lịch sử 20/20: Sale chủ phiếu thấy Mua/Hủy mua, Kho không thấy; sắp hết chỉ ĐVT đã đặt ngưỡng; giữ tạm tách khả dụng; bảng tổng lịch sử từ API.

## Chưa làm / chờ June
- Chưa push/deploy trong nhiệm vụ này; June chưa nghiệm thu máy thật, chưa test Neon/Drive thật (bảng mới tạo khi backend chạy lần đầu, thư mục Drive mới tạo khi upload).
- Mục June chưa chốt giữ nguyên hiện trạng, không tự áp mặc định: sửa/xóa kho/ĐVT, mốc đầu kỳ POS + khóa tồn ĐVT chính (chặn chốt số tồn chính thức), quyền đóng gói chi tiết, FAB quét, trường thừa Kg/Bì/công đoạn.
- ĐVT phụ chế biến gửi kèm nhưng backend chưa lưu riêng; ĐVT chính lái tồn dở dang/thành phẩm/hủy. Ảnh upload xong mà lưu phiếu lỗi có thể thành rác Drive (contract 2 bước). Admin không tạo phiếu/tải ảnh phiếu theo luật kiểm soát số liệu cũ, chỉ duyệt/cấu hình.

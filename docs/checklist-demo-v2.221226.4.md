# Checklist v2.221226.4 — bố cục Kho theo prototype June gửi

## June chốt
- Tham khảo thiết kế prototype `vitot-kho-pc-mobile-prototype.html` (9 màn: Trang chủ, Nhập, Xuất, Kiểm, Chế biến, Cân, Tồn, Lịch sử, Cài đặt), giữ nguyên chỉ chỉnh bố cục dữ liệu.
- Giữ nguyên chức năng/luồng/endpoint/dữ liệu thật/phân quyền/trạng thái hiện tại (0450/0451 + backend), chỉ trình bày lại bố cục các màn Kho theo prototype.
- Không lấy dữ liệu giả/tên người/kho mẫu/số mẫu prototype, không thẻ ĐVT nền đen (June đã chốt trắng có viền ở v2.221226.3), không mặc định tự thêm, không đổi logic.

## Đã dựng
- CSS mới `src/styles/layout/0078-bo-cuc-kho-prototype.css` (scoped Kho + class vt452): thẻ trắng bo 16 viền nhạt `#E5EAE7`, xanh `#1F6B2E`, nền `#F6F8F7`; PC sidebar trắng viền nhạt, nav bo 10 active xanh nhạt; nút bo 10 cao 38.
- Header Kho mới `src/app/data/0452-bo-cuc-kho-prototype.js`: ngày thật Asia/Bangkok + kho mặc định thật đã nạp, nút "Phiếu cân" kèm số phiếu chờ cân thật + "Tạo phiếu nhập" dùng đúng `data-act` kho450-open/kho450-form của 0450; Mobile thanh ngày/kho + 2 nút dưới. Không gọi API mới.
- Trang chủ: lưới 6 thẻ PC 3 cột / Mobile 2 cột, icon ô bo 12, số lớn 30/24, tone vàng Phiếu cân/Sắp hết, đỏ Lệch tồn.
- Form Nhập/Xuất/Kiểm/Chế biến: thẻ "Thông tin chung" 2 cột PC (1 cột Mobile), thẻ "Danh sách hàng hóa…" + nút Thêm sản phẩm ở đầu thẻ, dòng "Dòng #01…" thùng rác góc phải, thanh tổng số sản phẩm, thẻ "Ghi chú & ảnh", Hủy/Lưu phiếu ở chân modal như cũ. Kiểm có ô "Tồn phần mềm" chỉ hiển thị từ tồn thật đã nạp cạnh "Số lượng đếm thực tế" + ĐVT, không gửi kèm phiếu.
- Kiểm/Chế biến: danh sách thẻ phiếu 2 cột PC / 1 cột Mobile, pill trạng thái góc phải; hàng chờ duyệt có badge số; chi tiết kiểm 3 ô Tồn phần mềm / Đếm thực tế / Chênh lệch. Chế biến % Thành phẩm (xanh nhạt) / % Hủy (đỏ nhạt) dạng badge.
- Cân: thẻ trắng bo 16, pill trạng thái góc phải, kg 26px xanh, ghi chú Sale nền vàng nhạt, nút Mua hàng/Hủy mua (Sale chủ phiếu) và Cân ngay/Báo hết hàng giữ nguyên handler.
- Tồn: 5 tab giữ nguyên, thẻ sản phẩm số lượng lớn, pill trạng thái góc phải, lệch tồn hiện 3 ô Tồn app / Tồn POS / Chênh lệch đỏ, nút Đề xuất nhập hàng cuối thẻ.
- Lịch sử: bảng tổng 5 loại phiếu trong 1 thẻ chia cột (Mobile 3+2), lọc Hôm nay/Hôm qua/7 ngày/Tháng này/Tùy chọn + loại phiếu + tìm kiếm giữ nguyên, thẻ phiếu 2 cột PC / 1 cột Mobile pill trạng thái góc phải.
- Cài đặt: khối ĐVT trắng có viền bo 16 (giữ chốt v3), thẻ "Danh sách kho vận hành" (kho thật + pill Hoạt động + thêm kho) và thẻ "Ngưỡng cảnh báo sắp hết theo ĐVT" cạnh nhau PC, xếp dọc Mobile; handler thêm kho/lưu ngưỡng giữ nguyên.
- Đăng ký 0078 + 0452 vào `tools/build-static.mjs`; `tools/check-source.mjs` thêm 0078 và kiểm cú pháp 0450/0451/0452. Tăng version v2.221226.4 (package.json, app-config, index.html, README, cau-truc-man-route-quyen).

## Bảng đối chiếu prototype
| Điểm bố cục lấy theo prototype | Điểm giữ nguyên vì dữ liệu thật | Điểm prototype không lấy vì trái đặc tả |
|---|---|---|
| PC sidebar trắng + header ngày/ca, nút Phiếu cân/Tạo phiếu nhập | Ngày/kho/số phiếu chờ cân là dữ liệu thật đã nạp; nút dùng handler 0450 | Tên người/kho mẫu ("Kho Tổng Hà Nội", vai mẫu), chữ "Ca vận hành cao điểm" — app không có ca gán thật nên hiện kho mặc định thật |
| Thẻ trắng bo 16 viền nhạt, xanh #1F6B2E, nền #F6F8F7 | Panel/biểu đồ sẵn có của từng màn giữ nguyên vị trí | Thẻ ĐVT nền đen — June đã chốt trắng có viền v2.221226.3 |
| Trang chủ lưới 3 cột PC / 2 cột Mobile, số lớn, tone vàng/đỏ | 6 mục + số Phiếu cân/Sắp hết/Lệch tồn thật như 0450 | Số mẫu Nhập 12/Xuất 48/Chế biến 05 "phiếu hôm nay/mẻ" — homeCounts hiện không có số này, không bịa; giữ phụ đề "Tạo phiếu…" |
| Form phiếu 2 cột thông tin chung + danh sách dòng, tổng + Hủy/Lưu cuối | Trường/validate/endpoint/ảnh chỉ upload khi Lưu, Hủy không ghi DB như 0450 | Kho/NCC/mục đích mẫu, chọn sẵn kho mẫu; giữ kho thật + NCC không bắt buộc + mục đích xuất hiện tại |
| Kiểm thẻ chờ duyệt + tồn phần mềm/đếm thực tế | Chờ duyệt Kế toán/Giám đốc/Admin, tồn phần mềm từ state.inventory thật, chi tiết chênh từ phiếu thật | Phiếu kiểm mẫu #KK, duyệt ngay trong form mẫu; giữ luồng lưu Chờ duyệt kiểm rồi duyệt ở hàng chờ |
| Chế biến % thành phẩm/hủy badge | Phiếu xuất Sang chế biến còn tồn thật, ĐVT chính + ĐVT phụ, hủy bắt buộc ảnh+lý do như 0450 | Mẻ/định mức mẫu, "tự động nhập kho/hoàn kho" mẫu; giữ contract backend hiện tại |
| Cân thẻ trạng thái góc phải + kg lớn + Mua/Hủy mua | Cân ngay quét tự động, loa 5 giây, chỉ Sale chủ phiếu Mua/Hủy mua, Kho không bấm thay | Ô nhập tay kg mẫu — June chốt quét camera tự động, không nhập tay; giữ nguyên |
| Tồn 5 tab + lệch app/POS/chênh 3 ô | Ngưỡng sắp hết chỉ theo ĐVT đã đặt, giữ tạm tách khả dụng, đề xuất nhập như 0451 | Số tồn/kho mẫu, ngưỡng mặc định; không tự thêm mặc định |
| Lịch sử bảng tổng + lọc + thẻ phiếu | Lọc máy chủ theo kỳ, tổng đếm từ phiếu thật, chi tiết/ảnh như 0451 | Số tổng mẫu 12/48/5/19/2; đếm thật theo kỳ |
| Cài đặt ĐVT/kho/ngưỡng dạng thẻ | Phân quyền Admin/Giám đốc/Quản lí kho, ĐVT/kho/ngưỡng thật, đóng gói không thấy phần cấu hình | ĐVT đen, kho mẫu KHO-HN/KHO-HCM, ngưỡng mẫu; giữ dữ liệu thật |

## Kiểm chứng local
- `npm run check` đạt 525 file/13 bộ phận; `npm run build` 200 lượt màn, 77 CSS + 447 JS.
- Harness mock PC 1280 + Mobile 390 (`~/workspace/kiem-tra-vitot-vn-v2.221226.4/report.json` + 12 ảnh trang chủ/nhập/cân/tồn/lịch sử/cài đặt × 2 khổ): trang chủ 6 thẻ PC 3 cột/Mobile 2 cột bo 16, sidebar PC trắng `rgb(255,255,255)`, header ngày thật + Phiếu cân 1 + Tạo phiếu nhập; form nhập đủ 3 thẻ mục, thông tin chung PC 2 cột/Mobile 1 cột, tổng "Số sản phẩm đang nhập: 0", chân Hủy/Lưu phiếu nhập, Hủy 0 POST slips/photo; cân tab Đã cân kg "2,35 kg" cỡ 26px pill góc phải; tồn 5 tab, lệch 3 ô Tồn app 3 Kg/Tồn POS 5 Kg/Chênh lệch -2 Kg; lịch sử tổng 5 loại + lọc 5 mốc + 7 thẻ phiếu mock; cài đặt ĐVT trắng bo 16 + 2 thẻ kho/ngưỡng; không tràn ngang mọi màn, 0 lỗi JS. Đã xem ảnh PC/Mobile trang chủ, nhập, cân, tồn, lịch sử, cài đặt.
- Mock trong harness chỉ để chụp/kiểm bố cục, không ghi dữ liệu thật.

## Chưa làm / chờ June
- Chưa push/deploy trong nhiệm vụ này; June chưa nghiệm thu máy thật.
- Biểu đồ/panel sẵn có phía trên các màn (Khối lượng việc Kho, Tồn kho theo mặt hàng, Phiếu theo trạng thái, Tỉ lệ đặt hàng theo Sale) giữ nguyên theo lệnh giữ nguyên chức năng; prototype không có các khối này — bỏ hay giữ chờ June chốt riêng.

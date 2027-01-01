# ĐÓNG GÓI PHÒNG BAN — KHO / PHIẾU CÂN (v6.311226.4)


> Mốc đóng gói: v6.311226.4 (31/12/2026). Tài liệu mô tả luồng đã June nghiệm thu/khóa; phần chưa nghiệm thu ghi rõ ở cuối gói. Không tự đổi luồng trong gói khi June chưa duyệt riêng.

## Luồng khóa cứng
- Phiếu cân: **Chờ cân / Chờ xác nhận / Đã mua / Hủy**. Dòng `backordered` là Đã đặt hàng nằm ở Chờ cân, không tính Đã mua.
- Mỗi dòng sản phẩm là khối riêng toàn chiều rộng; nút Cân ngay/Chụp ảnh dự phòng/Báo hết hàng nằm ngay dưới dòng đó.
- Cân thường camera quét kg, bắt số đầu tiên tự chụp/lưu; không nhập tay kg ngoài dự phòng June chốt. Loa/banner chỉ Kho, tab Chờ cân.
- Sale Chờ cân chỉ Hủy cân; Chờ xác nhận Xác nhận mua/Hủy/Xem ảnh/Gọi lại cân. Xác nhận mua bắt buộc mã đơn POS mới xuất/trừ kho, chống xuất trùng.
- Kho Tạo đơn là chức năng riêng, tuyệt đối không thay/động Phiếu cân. Thẻ sản phẩm full-width, chỉ sản phẩm đang hoạt động + mã mẫu 100%, luôn hiện Tồn ĐVT, chọn xong mới hiện nút Chụp ảnh dưới thẻ.
- Ấn phiếu mở centered modal; thẻ danh sách nhập/xuất/chế biến không có icon xóa, xóa chỉ trong modal kèm lý do.


- Dữ liệu trong ngày: ghi Neon ngay mốc quan trọng, gương RAM/delta hiển thị, chỉ hiển thị hôm nay; phiếu qua ngày tự hủy dòng chưa hoàn tất, dòng đã mua/xuất giữ nguyên, mã chống trùng tạo phiếu, vân tay đối soát 5 phút. Chi tiết và đóng băng: [TOI-UU-DU-LIEU-TRONG-NGAY-KHO-SALE-ADMIN-2026-12-31.md](TOI-UU-DU-LIEU-TRONG-NGAY-KHO-SALE-ADMIN-2026-12-31.md).

## File chủ
- `src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js`
- `src/app/data/0405-phieu-can-ba-tab-loc-thoi-gian.js`
- `src/app/data/0448-quet-so-can-opencv-gemini.js`
- `src/app/data/0451-phong-kho-can-ton-lich-su.js`
- `src/app/data/0461-anh-du-phong-phieu-can.js`
- `src/app/data/0464-kho-tao-don-can.js`
- `src/app/data/0477-chi-tiet-phieu-kho-centered-modal.js`
- `backend/modules/kho/{handlers,domain,index}.js`, `backend/app-cu/server.js`

## API/dữ liệu chính
- `/api/legacy/weigh`, `/weigh/line/weigh|photo|confirm|cancel|out|restock|ordered|reweigh`
- `/api/legacy/weigh/photo-file?size=thumb|view|full` (thumb s480, view s1280)
- `/api/legacy/kho/slips`, `/kho/inventory`, `/kho/proposals`, `/kho/counter-orders`
- Neon Kho: `weigh_requests`, `weigh_lines`, phiếu nhập/xuất/chế biến, `kho_counter_orders`. Ảnh cân nén mục tiêu ≤450KB, Drive lưu nền.

## Quy tắc không tự đổi
Không đổi giao diện/logic phiếu cân, Tạo đơn, thẻ sản phẩm/phiếu đã June nghiệm thu khi chưa duyệt riêng. POS là master danh mục; nhân viên không tự tạo sản phẩm.

## Checklist nghiệm thu/rollback
- [ ] Tạo phiếu nhiều dòng; cân/chụp dự phòng/hết hàng đúng từng dòng.
- [ ] Ảnh + kg sang Chờ xác nhận; Sale nhập mã đơn POS mới xuất, trùng không xuất hai lần.
- [ ] Đã mua/Xuất hàng/Trang chủ Kho khớp; modal phiếu PC/Mobile không inline.
- [ ] Tạo đơn POS + file Drive lịch sử đúng mã đơn.
- Rollback: quay commit trước; không xóa phiếu/ảnh/kg thật để rollback giao diện.

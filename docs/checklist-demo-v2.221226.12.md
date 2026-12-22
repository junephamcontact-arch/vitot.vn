# Checklist v2.221226.12 — Mobile Kho: lề, zoom, hero, dữ liệu kho vào form

June chụp Mobile Kho Nhập hàng + Tạo phiếu nhập 22/12/2026, báo 4 điểm.

## Đã sửa
1. **Sát lề:** lớp CSS mới `src/styles/layout/0081-mobile-kho-le-thoang-khoa-zoom.css` (đăng ký cuối `tools/build-static.mjs`): Mobile content padding 16px hai bên, thẻ/panel/form phiếu/modal 16–18px, gợi ý sản phẩm padding 12×14px. Thẻ không dính mép màn hình.
2. **Zoom phiếu:** ô nhập/chọn/textarea Mobile font 16px (iOS không tự phóng khi focus), `touch-action:pan-y` giữ cuộn một ngón trong form/modal; pinch/double-tap đã chặn ở 0447, viewport `user-scalable=no, maximum-scale=1` giữ nguyên.
3. **Hero:** nút Tạo phiếu nhập ở khối Hôm nay chỉ còn ở trang chủ Kho (`0452-bo-cuc-kho-prototype.js`, dựng lại hero khi đổi màn); màn Nhập hàng/màn con gỡ nút hero, giữ đúng một nút Tạo phiếu nhập chính trong màn.
4. **Dữ liệu kho vào form — nguyên nhân gốc:** `searchProducts` trong `0450-phong-kho-dac-ta-221226.js` luôn gửi `blind=1` nên backend che tồn (`storeStock` không trả), đồng thời `productOption` đặt `stock:null` và combo `noMeta:true` ẩn dòng tồn — dữ liệu kho đã đồng bộ Neon có sẵn nhưng form không bao giờ hiện. Đã sửa: bỏ `blind=1`, kèm kho đang chọn, hiện "Tồn … ĐVT" trong gợi ý và dưới ô chọn, ĐVT tự điền theo sản phẩm; form hiện sẵn kho nhập mặc định từ danh sách kho vận hành (kể cả khi danh sách nạp chậm). Backend vẫn tự che tồn theo quyền tài khoản.

## Kiểm chứng
- `npm run check` đạt: 525 file, registry 13 bộ phận. Build: 80 CSS + 448 JS.
- Harness mock Mobile 390 Nhập hàng + form tạo phiếu, PC 1440 Nhập hàng/trang chủ (`workspace/kiem-tra-vitot-vn-v2.221226.12/report.json` + ảnh): content padding 16/16px, thẻ cách mép 16px, form section padding 16px cách mép 33px, modal padding 16px; input font 16px, viewport khóa zoom; hero màn Nhập hàng không còn nút tạo phiếu (Mobile + PC), trang chủ PC còn nút, màn Nhập hàng đúng 1 nút chính; form kho sẵn đúng kho mặc định; tìm "ram" gợi ý hiện Tồn 12,5 Hộp, chọn xong meta Tồn 12,5 Hộp + ĐVT Hộp; request sản phẩm không còn blind=1; không tràn ngang, 0 lỗi JS.
- Chưa push/deploy, chưa June nghiệm thu máy thật.

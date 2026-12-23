# Checklist v2.221226.53 — Bỏ biểu đồ thừa, chỉ giữ chỉ số kinh doanh

June 23/12/2026, chưa push.

## Phạm vi

Admin/Giám đốc, HCNS, Kho, Ship, Sale và mọi màn Cài đặt: chỉ giữ biểu đồ chỉ số kinh doanh (doanh thu, xu hướng, tỉ trọng và tương tự). Bỏ biểu đồ nhân sự, trạng thái, khối lượng việc, ví/lỗi, tồn kho và đo kỹ thuật. Số chính, bảng, list và cấu trúc còn lại giữ nguyên. Bộ phận ngoài phạm vi giao (MKT Ads, Shopee, Kế toán, Thu ngân, Vận đơn, Quản trị) không đổi.

## Biểu đồ giữ lại

1. **Tổng quan Admin/Giám đốc:** xu hướng doanh thu 4 luồng + đơn hàng theo ngày; donut tỉ trọng doanh thu 4 luồng (Shopee/Online/Cửa hàng/Sỉ).
2. **Admin · Báo cáo doanh thu (`doanh-thu-3-luong`):** cột doanh thu theo ngày trong kỳ; donut tỉ trọng doanh thu 4 luồng.
3. **Admin · Kinh doanh Sale (`kd-sale`) và Báo cáo Sale (`bao-cao-sale`):** thanh tỉ trọng doanh thu từng Sale theo % tổng đội.
4. Thanh tiến độ KPI kinh doanh trong bảng/list giữ nguyên: doanh thu, tỉ lệ chốt, GTTB, điểm KPI, xếp hạng KPI Sale.

## Đã bỏ

- Bộ chèn biểu đồ tự động khóa danh sách trắng trong phạm vi trên: không còn biểu đồ dự phòng tự vẽ từ KPI/bảng/trạng thái ở màn lạ; biểu đồ cũ còn trong đệm tab bị gỡ khi vào màn không được phép.
- Admin: ngoại lệ, phê duyệt, khối lượng Kho/Ship, giám sát Ship/kết quả giao, hệ thống/điểm nghẽn/vấn đề/cải tiến/nghiệm thu, hub Marketing/Shopee/HCNS/lương/Kế toán/Thu ngân.
- HCNS: nhân sự theo bộ phận, giờ công, nghỉ phép, hồ sơ, lương, việc cần xử lí.
- Kho: khối lượng việc, tồn theo mặt hàng, đối soát/lịch sử/kiểm kho/chế biến theo trạng thái, lỗi của tôi, biểu đồ tỉ lệ đặt hàng theo Sale ở phiếu cân (Kho + Sale).
- Ship: ví tiền, lỗi của tôi. Sale: trang chủ, báo cáo ngày, KPI của tôi, chương trình, lỗi của tôi (số doanh thu/tỉ lệ chốt/GTTB trong bảng và thẻ giữ nguyên).
- Cài đặt: thanh hạn mức kết nối, thanh hạn mức Neon trong bảng, thanh truyền Neon 100 MB — giữ nguyên số hạn mức, số truyền, % và cảnh báo chữ.
- Thanh thái độ Sale và thanh tỉ trọng ĐVVC/Ship — giữ nguyên điểm, tỉ trọng % và số đơn/COD/phí.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.53/harness.mjs`: **16 PASS, 0 FAIL** (danh sách trắng từng bộ phận, Cài đặt, màn lạ không dự phòng, ngoài phạm vi giữ nguyên, gỡ đệm tab, phiếu cân, thanh đo Cài đặt, Tổng quan Admin, CSS PC/mobile responsive, version).
- `npm run check`: đạt 540 file, registry 13 bộ phận.
- `npm run build`: đạt 13 bộ phận, 200 lượt màn, 85 CSS + 455 JS; bundle không còn `orderedChartHTML`/`conn-bar`/`data-bar`.
- Chưa push/deploy, chưa nghiệm thu máy thật PC/Mobile.

## June nghiệm thu sau khi bản lên

1. Admin PC + Mobile: Tổng quan còn xu hướng doanh thu + tỉ trọng 4 luồng; Báo cáo doanh thu còn cột theo ngày + tỉ trọng; Kinh doanh/Báo cáo Sale còn tỉ trọng doanh thu từng Sale.
2. Admin/HCNS/Kho/Ship/Sale các màn còn lại: không biểu đồ nhân sự/trạng thái/khối lượng/ví/lỗi/tồn; số chính, bảng, list như cũ, không khoảng trống thừa.
3. Phiếu cân Kho/Sale: không biểu đồ tỉ lệ đặt hàng, tab lọc và thẻ phiếu như cũ.
4. Cài đặt: không thanh đo kỹ thuật, số hạn mức/truyền Neon và cảnh báo chữ còn đủ.

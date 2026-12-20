# Checklist v2.201226.2 — Rà Sale/Kho/Ship nối Neon + Drive (local, chưa đẩy)

Ngày 20/12/2026. Lớp mới `src/app/data/0426-noi-neon-drive-that-sale-kho-ship.js`
chặn các nút trước đây chỉ sửa state + snapshot dùng chung, gọi endpoint
backend cũ thật, chỉ báo thành công sau khi máy chủ xác nhận.

## Đã sửa nối trong bản này
- Ship: Đã nhận → `POST /api/legacy/ship-pos/confirm` (POS 3 + Neon Ship);
  Hủy/Hoàn/Hoàn 1 phần → `ship-pos/outcome` (POS 6/5/15 + lý do + COD
  một phần ghi vào sổ); nộp COD → `ship-pos/cod-deposit`; nút làm mới
  gọi hồ POS 8/9 thật; Ví tiền đọc `ship-pos/my-today`, Ảnh bill đọc
  `ship-pos/bill-photos` (Neon Ship, 5 ngày).
- Sale: báo cáo ngày → `sale/report`; Admin sửa báo cáo →
  `sale/report-edit` (cần báo cáo đã nộp có mã Neon); OT đăng ký/duyệt/
  hủy → `sale/ot`, `sale/ot/approve`; vào/ra ca → `attendance` kèm GPS.
  Sửa lỗi backend duyệt OT `t.attModeLabel(mode)` → `attModeLabel(t.mode)`.
- Kho: phiếu nhập/xuất nhiều dòng bỏ dòng demo Cua/Bào ngư, thêm ô Nhà
  cung cấp, ảnh Drive gắn phiếu, ghi `kho/slips` Neon Kho; phiếu đơn lẻ
  nhập/xuất/kiểm, đề xuất + duyệt/từ chối, hủy phiếu, phiếu cân xác
  nhận lấy (gắn mã POS + trừ kho), báo hết, gọi lại cân — đều endpoint thật.

## Kiểm thử local
- `npm run check` đạt (490 file), `npm run build` đạt (421 JS).
- Chưa đẩy GitHub/deploy theo lệnh; June chưa nghiệm thu máy thật.

## Còn chưa nối (đợt sau, cần đặc tả/chốt riêng)
- Kho: chế biến mẻ, đối soát chốt phiên + hàng chờ duyệt, giải trình
  lệch kiểm kho, tồn sổ kho `kho/inventory`, danh mục sản phẩm/công đoạn.
- Sale: KH cũ cấp team, lead MKT, đơn Sale POS, lịch vào Neon Sale chuẩn.
- Ship: ảnh bằng chứng gắn claim, gán ship Vận đơn, sắp xếp chuyến,
  quét QR camera, đối soát COD Thu ngân/Kế toán đọc Neon.
- Điều kiện live cần June kiểm chứng: env 4 Neon + data_source pg,
  OAuth Drive (Kiểm tra Drive + ảnh TEST), key POS 5 Ship.

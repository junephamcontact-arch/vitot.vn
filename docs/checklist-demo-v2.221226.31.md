# Checklist nghiệm thu v2.221226.31 — Một nguồn số Kho, một mốc thời gian

Bằng chứng gốc (16:42 22/12/2026): phiếu cân chờ thẻ trên 3 nhưng khối
lượng việc 0; cảnh báo tồn 39 vs 57, Admin 63 rồi 57; lệch tồn 0 vs 1;
panel Neon Kho Lỗi 713 dù truyền trong mốc.

## Gốc lệch đã rà

- [x] Thẻ Kho đếm `state.weighTickets`; biểu đồ khối lượng việc parse
  số từ DOM một lần lúc KPI còn 0 và không dựng lại.
- [x] Cảnh báo tồn ba định nghĩa: 100 dòng tồn đầu `min=0` (hết hàng),
  Admin hết hàng trộn đã bán chưa trừ (`book` vs `actualStock`),
  trang chủ Kho sắp hết theo ngưỡng ĐVT.
- [x] Lệch tồn 0 vì map tồn không mang cờ/diff đúng; Admin ghi cứng
  "1 mặt hàng / Cua thịt Y8 lệch −0,5 kg".
- [x] Đề xuất chờ duyệt đếm `state.khoSuggests` chưa nạp nên 0.
- [x] Panel lỗi cộng mọi dòng metrics trong ngày, không tách trước/sau
  cắt Kho-2.

## Đã sửa

- [x] Máy chủ một hàm `khoInventoryRows()` + `khoInventoryCounts()`:
  vũ trụ tồn = đã nhập hoặc thành phẩm chế biến; sắp hết = ngưỡng ĐVT
  đã đặt và 0 < tồn app ≤ ngưỡng; hết hàng = tồn app ≤ 0; lệch tồn =
  có tồn POS và POS − app ≠ 0; **cảnh báo tồn = hợp hết ∪ sắp hết ∪
  lệch**, mỗi dòng đếm một lần.
- [x] Endpoint `GET /api/kho/summary` trả một mốc `asOf` + `rev` chung:
  phiếu cân chờ, cảnh báo/sắp hết/hết/lệch tồn, đề xuất chờ duyệt.
  Inventory và dashboard compact dùng cùng hàm/summary.
- [x] Client `0454-mot-nguon-so-kho.js`: thẻ Kho, Việc hôm nay, Ngoại
  lệ, Admin home khối Kho, danh sách cảnh báo cùng đọc summary;
  trang chủ Kho, sổ Kho (tab theo cờ máy chủ, số tab theo summary),
  chuông/nút phiếu cân cùng một số.
- [x] Map tồn nạp đủ trang, mang cờ máy chủ, `qty` là tồn app.
- [x] Delta weigh/kho/kho-config/workflow (đề xuất) làm tươi summary
  một lượt và vẽ lại; biểu đồ khối lượng việc dựng lại khi vân tay
  số KPI đổi.
- [x] Panel truyền: số đo Kho mới mang mốc epoch `Kho-2 ·`, panel hiện
  "Lỗi kỳ hiện tại sau cắt Kho-2" và tách "(tích lũy trước cắt
  Kho-2: N)" khi có; không xóa lịch sử metrics.

## Kiểm chứng local

- [x] Harness `~/workspace/kiem-tra-vitot-vn-v2.221226.31/harness.mjs`:
  28 PASS, 0 FAIL — cùng dữ liệu giả lập (cân 3, cảnh báo 57 =
  39 hết + 17 sắp hết + 1 lệch, đề xuất 2) mọi màn ra cùng số;
  delta đổi 1 phiếu cân 3 → 2, thẻ/Admin/việc cùng cập nhật.
- [x] `npm run check` đạt (527 file).
- [x] `npm run build` đạt, bundle chứa module summary.
- [ ] June nghiệm thu máy thật sau khi đẩy: thẻ trên = khối lượng
  việc = Admin home = sổ Kho tại cùng thời điểm; cân xong 1 phiếu
  mọi số giảm ngay; panel Kho lỗi kỳ hiện tại tách khỏi tích lũy.

## Lưu ý

- Chưa push/deploy trong nhiệm vụ này; không sửa dữ liệu thật.
- Số cảnh báo tồn từ nay là hợp ba loại nên có thể khác số cũ từng
  màn — Admin note tách rõ Hết/Sắp hết/Lệch để đối chiếu.

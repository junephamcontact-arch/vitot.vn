# CHECKLIST v2.221226.21 — Tối ưu truyền mượt + quét mã Ship nhanh (22/12/2026)

June lệnh 14:29–14:30: tối ưu dữ liệu truyền mượt, ấn cái ăn ngay, không chồng chéo; camera quét mã vạch nhận đơn Ship hơi chậm, quét nhanh hơn. Ưu tiên Ship, rà toàn app. Khóa giao diện demo, giữ nghiệp vụ v18–v20 (Ship ghi thẳng POS bỏ hàng chờ, đọc hồ key một Ship, ghi bằng key riêng từng Ship), khung 08:00–21:00, cập nhật nền im lặng.

## Rà bằng chứng (trước khi sửa)

Đã tối ưu từ các đợt trước, giữ nguyên: hồ Ship SSE delta + đệm máy chủ 20s/fresh gộp 6s, phiếu cân delta rev + poll giãn khi realtime nối (Kho 30s/Sale 60s), thông báo 120s, presence heartbeat 30s, ví Ship 60s, pool Neon tách khóa v20. Poll còn lại đều có chặn tab ẩn/ngoài khung/màn đích.

Ba điểm nghẽn chứng minh được còn lại:

1. **Quét mã chậm — gốc:** ZXing mặc định `delayBetweenScanAttempts:500` (kiểm trong vendor) = tối đa ~2 lần giải mã/giây, giải mã mọi định dạng trên toàn khung 1280×720. Mã vào khung đúng lúc chờ thì đứng thêm tới 500ms mới thử lại.
2. **Chồng lệnh toàn app:** `vitotApiFetch` không chống trùng — bấm đúp nút ghi chưa khóa, poll chồng delta, hai lớp cùng kéo một scope đều gửi 2+ lệnh giống hệt. Khóa nút chỉ có ở một số màn (Ship/Kho cân), Sale/HCNS/Admin nhiều nút ghi không khóa.
3. **Hàng chờ Vận đơn gọi sai:** client POST `{}` tới endpoint chỉ nhận GET → 15 giây/lượt rơi 404 trên 4 màn Vận đơn/Admin, hộp "Chờ Vận đơn xử lí Hủy/Hoàn" không bao giờ hiện.

## Đã sửa

- **Quét mã (0444):** ưu tiên `BarcodeDetector` gốc trình duyệt (Chrome Android) định dạng QR/Code128/Code39/EAN13/EAN8; camera sau 1280×720/30fps, lấy nét liên tục nếu máy hỗ trợ, nút Bật đèn chỉ hiện khi máy có đèn; crop vùng giữa đúng khung trắng (8%/18%) giảm pixel, nhịp giải mã ~50ms không chồng (busy flag). Không có native (iPhone/Safari) → ZXing giới hạn 5 định dạng + chờ 50ms thay 500ms. Bắt mã: khóa trùng ngay, dừng camera, rung, điền mã + xác nhận một lệnh như cũ. Khóa zoom Mobile giữ nguyên.
- **Một thao tác một lệnh (0385):** lệnh giống hệt đang bay (cùng đường + cùng nội dung) dùng chung một lượt gọi toàn app — bấm đúp giữ/hủy/xác nhận, lưu báo cáo Sale, chấm công, lưu cài đặt đều còn 1 lệnh. Lệnh tuần tự sau khi xong vẫn đi bình thường; nội dung khác không gộp; `opts.noDedupe` thoát khi cần song song thật.
- **Hàng chờ Vận đơn (0445):** gọi đúng GET, hết 404 15 giây/lượt, hộp hàng chờ hiện được.

## Đo trước/sau (harness `~/workspace/kiem-tra-vitot-vn-v21/harness.cjs`, ALL PASS 14)

| Đường | Trước | Sau |
|---|---|---|
| Giải mã quét mã | ~19 lần/10s (ZXing chờ 500ms) | ~112 lần/10s ZXing 50ms; ~173 lần/10s native |
| Chờ tối đa mã vào khung → thử lại | 500ms | 50ms |
| Bấm đúp Giữ đơn 5 lần | tới 5 POST (màn chưa khóa) | 1 POST |
| Poll + delta chồng cùng scope | 2–3 GET giống hệt | 1 GET |
| Hàng chờ Vận đơn | POST 404 mỗi 15s, hộp không hiện | 1 GET đúng, hộp hiện khi có dòng chờ |

Hồi quy: harness client v18 chạy lại ALL PASS; `npm run check` đạt 525 file/13 bộ phận; `npm run build` đạt 200 lượt màn. Chưa đo PC 1440/Mobile 390 thật và camera thật — chờ June nghiệm thu máy thật.

## Điểm còn nghẽn chưa sửa + lý do

- Payload hồ Ship mỗi lượt fresh là toàn hồ (đệm 20s + SSE delta đã giảm tần suất); delta từng dòng phía máy chủ cần thiết kế rev/cursor riêng, không vá trong đợt này.
- `SELECT *` còn nhiều trong backend nhưng phần lớn theo khóa chính/ngày có LIMIT; các bảng lịch sử Ship theo đơn nhỏ. Chưa chứng minh là điểm nghẽn đo được nên không refactor lan.
- Giám sát Ship poll 5s trên màn giám sát (đệm máy chủ 20s) — giữ nhịp cảm giác tươi cho Admin/Vận đơn, payload nhỏ.

## June nghiệm thu máy thật

1. Ship quét bill thật sáng: đưa mã vào khung, bắt gần như ngay, rung, tự nhận đơn; quét lại mã cũ không trùng.
2. Quét tối/thiếu sáng: bật đèn (nếu nút hiện), vẫn bắt được; iPhone quét vẫn nhanh hơn trước rõ.
3. Ấn Giữ/Hủy giữ/Đã nhận bấm đúp liên tục: chỉ một lệnh, thẻ đổi một lần, lỗi hiện ngắn nút mở lại.
4. Sale lưu báo cáo, HCNS chấm công/lịch, Kho phiếu cân bấm đúp: không trùng bản ghi.
5. Vận đơn màn giám sát: hộp Chờ xử lí Hủy/Hoàn hiện nếu có dòng chờ.
6. Đã live ≠ đã nghiệm thu; June xác nhận cảm giác ấn ăn ngay mới đóng.

## File cần đẩy

- `src/app/data/0385-trang-thai-trong-chua-ket-noi.js`, `src/app/data/0444-camera-quet-don-that.js`, `src/app/data/0445-ship-chi-pos2-mo-ket-qua.js`
- `package.json`, `src/config/app-config.js`, `index.html`, `README.md`, `docs/cau-truc-man-route-quyen.md`, `docs/checklist-demo-v2.221226.21.md`
- `src/config/screen-registry.js` chỉ đẩy nếu khác bản GitHub. Không đẩy `dist/`.

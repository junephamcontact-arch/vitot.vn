# Checklist v2.221226.6 — phiếu nhập tìm thấy hàng đã đồng bộ POS

## Phạm vi
- Không sửa dữ liệu thật, không kéo POS thật, không push/deploy trong nhiệm vụ này. June chưa nghiệm thu máy thật.
- June báo 22/12/2026: Kho sáng nay đã đồng bộ POS nhưng phiếu nhập tìm lại không có hàng.

## Nguyên nhân gốc (bằng chứng code)
Đồng bộ POS không hỏng: `posSyncExecuteSource('stock')` kéo biến thể POS (kể cả không hoạt động) → `writePosStockTab` → `pgUpsertStockDelta` ghi Neon Kho bảng `pos_stock_snapshot` (product_code/product_name/variant_code/pos_status/unit/catalog_key/row_hash), biến mất đánh dấu "Không còn trên POS". Hash v5 loại `synced_at_text` chỉ đổi cách nhận diện dòng đổi, không xóa hàng.

Ba mắt xích phía tìm kiếm làm phiếu nhập rỗng:
1. **Sai nguồn tìm:** form nhập đặt `data-vt450-src="pos"` trên thẻ bọc `.vt450-combo`, nhưng `searchProducts(combo)` đọc thuộc tính trên chính `.prod-combo` bên trong nên luôn rơi về mặc định `warehouse` — chỉ tìm hàng đã từng nhập kho, hàng POS mới đồng bộ không bao giờ hiện.
2. **Sai trường dữ liệu:** backend `GET /api/kho/products` trả `{items:[...]}`, client đọc `j.products` nên luôn rỗng, rồi `return` im lặng không vẽ menu — người dùng thấy trống trơn như chưa có hàng.
3. **RAM danh mục cũ:** endpoint products bỏ qua `refreshKho` khi RAM đã có hàng, nên đồng bộ xong vẫn tìm trên danh mục cũ tới khi màn khác nạp lại.

Gợi ý ban đầu của form chỉ gồm tồn kho cửa hàng (`inventoryProductOptions`), nên khi cả ba lỗi trên cùng xảy ra, hàng mới đồng bộ không có đường nào hiện lên.

## Đã sửa
- `src/app/data/0450-phong-kho-dac-ta-221226.js`: đọc `src` từ thẻ bọc `.vt450-combo` (nhập = `pos`, xuất/kiểm = `warehouse` giữ nguyên); đọc `j.items` (lùi `j.products`); dùng `label` gồm biến thể; hàng "Không hoạt động"/"Không còn trên POS" hiện cảnh báo "⚠ … — vẫn nhập được" ngay trong gợi ý, vẫn chọn được; kết quả rỗng/lỗi vẫn vẽ menu hiện rõ "Không thấy sản phẩm khớp…" hoặc `posNote` danh mục trống, không im lặng.
- `backend/app-cu/server.js`: `GET /api/kho/products` luôn qua `refreshKho(false)` đệm TTL 25s như mọi màn Kho — đồng bộ POS xong tối đa 25 giây là tìm thấy hàng mới, không nạp lại toàn Kho mỗi lần gõ.

## Kiểm chứng local
- `npm run check` đạt 525 file/13 bộ phận; `npm run build` 200 lượt màn, 77 CSS + 447 JS.
- Harness mock PC 1280 + Mobile 390 (`~/workspace/kiem-tra-vitot-vn-v2.221226.6/report.json`, ảnh `pc1280-nhap-tim.png`/`mobile390-nhap-tim.png`): backend mock trả đúng khuôn thật `{items}` gồm hàng POS mới chưa từng nhập kho.
  - Tìm tên "Ghẹ xanh" → 1 gợi ý Ghẹ xanh mới · GX99.
  - Tìm mã mẫu "GX99" → 1 gợi ý đúng hàng.
  - Tìm "Tôm hùm" → hiện Tôm hùm cũ kèm "⚠ Không hoạt động — vẫn nhập được".
  - Tìm "xyz123" → menu hiện rõ không thấy sản phẩm, không trống im lặng.
  - Hủy form nhập: 0 POST slips/photo; không tràn ngang, 0 lỗi JS; trang chủ/cân/tồn/lịch sử/cài đặt giữ nguyên như v5.

## Nghiệm thu máy thật (June)
- Mở phiếu nhập, gõ tên hoặc mã mẫu hàng vừa đồng bộ POS sáng nay → phải hiện gợi ý; hàng không hoạt động có cảnh báo vàng vẫn chọn nhập được.

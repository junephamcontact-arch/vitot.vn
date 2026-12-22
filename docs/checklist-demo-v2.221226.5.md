# Checklist v2.221226.5 — cắt truyền Neon + sửa Mobile trang chủ Kho

## Phạm vi
- Không ghi dữ liệu thật, không push/deploy trong nhiệm vụ này. June chưa nghiệm thu máy thật.
- Không đổi chức năng Kho/cân/lịch; chỉ cắt truy vấn/byte thừa và sửa lưới trang chủ.

## A. Cắt truyền Neon
1. `weighSweep` (backend/app-cu/server.js): bỏ `SELECT l.*` toàn bộ dòng `ordered` mọi lịch sử mỗi lượt quét. Nay chỉ truy vấn khi RAM (`state.khoPosOrderById`) có mã đơn POS đã hủy, lọc `pos_order_id = ANY(...)` + cột hẹp `weighReturnLine` cần (id/request_id/warehouse/product_name/product_code/qty/requested_qty/sale_note/photo_file_id/photo_url/pos_order_id). Không đơn hủy = 0 truy vấn.
2. Audit: `loadAuditRows(opts)` lọc/đếm/giới hạn ngay SQL (`COUNT(*)`, `WHERE` action ILIKE + khóa thời gian chuẩn hoá nhận cả `YYYY-MM-DD` lẫn `DD/MM/YYYY` cũ + tìm chữ, `ORDER BY ... LIMIT`). `scan-count` chỉ `COUNT(*)`; `scan-log` tối đa 1.000 dòng khớp; `/api/audit` 300 dòng + COUNT. Xuất/sao lưu vẫn `full:true` chủ đích toàn bộ (việc hiếm). Đường Sheet dự phòng lọc cùng luật trong RAM.
3. `writePosOrdersTab`: chế độ pg bỏ đọc 35 ngày `pos_received_orders` kiểm trùng, chỉ `SELECT pos_order_id ... WHERE pos_order_id = ANY(mã sắp ghi)`. Đếm `added`/`dup` giữ nguyên. Đường Sheet giữ cách cũ.
4. Snapshot danh mục: `khoCatalogHashOf` loại `synced_at_text` (cột 10) khỏi hash — mốc giờ đồng bộ không còn làm mọi dòng thành "đổi". Chỉ dòng đổi thật mới upsert. Lưu ý: lượt đồng bộ đầu sau bản này hash cũ không khớp nên ghi lại một lượt, từ lượt sau dòng không đổi được giữ.
5. `pgLoadStaff`: cột tường minh, bỏ `to_jsonb(staff)` trùng toàn bộ cột (kèm pin lần hai). Messages mark-read: `RETURNING id` (nội dung đã có trong RAM), bỏ `at_text` khỏi SELECT đầu.
6. Cache 60s single-flight cho `khoThresholdsDb`/`khoWarehousesDb`/`khoHeldQtyMap`, xóa đệm ngay khi ghi qua app (thêm kho/lưu ngưỡng/`weighTouch` khi cân/hủy/mua), chống đệm số cũ khi ghi chen giữa lượt nạp, lỗi đọc heldQty không đệm. Đệm loa `weighUnackedAlert` 2s → 8s (ghi qua app vẫn xóa đệm ngay).
7. Delta Kho tách scope: server phát `kho-config` cho `unit-thresholds/warehouses/units/units-config/catalog`; client scope `kho-config` chỉ nạp cấu hình + ngưỡng + danh sách kho/ĐVT của form, không kéo tồn+phiếu. Scope `kho` chỉ nạp tồn+phiếu, không kéo cấu hình. Chưa làm mutation-id chống dội chính client (scope hẹp đã cắt phần nặng; máy vừa lưu vẫn nhận delta cấu hình nhẹ).
8. Boot-load: `ensureCache` gán nhãn đo riêng `Khởi động` qua `neonFeatureCtx`, không trộn `Nền / đồng bộ`.

## B. Mobile trang chủ Kho
- Nguyên nhân theo bằng chứng: harness v2.221226.4 đo Mobile 390 đúng 2 cột, còn ảnh máy thật June chụp là 6 thẻ dọc 1 cột trong thẻ lớn + chữ dính "Nhập hàngTạo phiếu nhập" + số lệch giữa. `func-btn` không có style nền nào ngoài 0078, nhãn/phụ là span inline — đúng dấu hiệu markup JS mới chạy với `app.css` cũ/thiếu 0078 (lệch bản CSS/JS qua cache/cập nhật nền), không phải media 760px bị override (0078 là CSS cuối bundle, không selector nào đè lưới này).
- Sửa gốc: CSS lưới tối thiểu đi cùng chính JS dựng markup (0450 `vt450Style`): lưới 3 cột PC/2 cột Mobile (media 760px + `#shell.mobile`), thẻ flex cột, nhãn/số/dòng phụ block tách dòng, số căn trái — JS mới không lệ thuộc bundle CSS. 0078 tăng specificity neo `#shell`, thêm nhánh `#shell.mobile` bên cạnh media 760px.
- Thứ tự trong thẻ: icon trên, tên, số lớn, dòng phụ tách dòng (dòng phụ neo đáy thẻ). PC 3 cột, Mobile 390 lưới 2 cột, mỗi thẻ riêng bo 16.

## Kiểm chứng local
- `npm run check` đạt 525 file/13 bộ phận; `npm run build` 200 lượt màn, 77 CSS + 447 JS.
- Harness mock (`~/workspace/kiem-tra-vitot-vn-v2.221226.5/report.json` + ảnh Mobile 390/PC 1280 trang chủ/nhập/cân/tồn/lịch sử/cài đặt): trang chủ 6 thẻ Mobile 2 cột/PC 3 cột, từng thẻ icon→tên→số→phụ tách dòng căn trái (đo tọa độ), không dính/tràn; form nhập đủ 3 thẻ mục + Hủy 0 POST slips/photo; cân tab Đã cân kg "2,35 kg" 26px; tồn 5 tab + lệch 3 ô; lịch sử tổng 5 loại + 7 thẻ; lịch Kho hiện đội Kho; cài đặt ĐVT trắng bo 16; không tràn ngang, 0 lỗi JS. Đã xem ảnh trang chủ Mobile/PC.
- Bằng chứng sửa gốc B: harness chặn `app.css` rỗng (mô phỏng lệch bản CSS/JS như máy thật) — trang chủ Mobile vẫn 6 thẻ 2 cột, chữ tách dòng (`mobile390-trang-chu-thieu-css.png`).
- Delta scope đo thật trong harness: refresh `kho-config` chỉ gọi units-config/warehouses/unit-thresholds/catalog (không inventory/slips); refresh `kho` chỉ gọi inventory/slips (không cấu hình).
- Mô phỏng truy vấn/byte (`mo-phong-byte.cjs` + `mo-phong-byte.json`, 14 assert source đạt; giả định ghi rõ, không phải số Neon thật):

| Mục | Giả định | Trước | Sau | Giảm |
|---|---|---|---|---|
| weighSweep/lượt (không đơn hủy) | 2.000 dòng ordered × ~600B `l.*` | 1.171,9 KB | 0 | 100% |
| weighSweep (3 dòng hủy) | cột hẹp ~180B/dòng | 1.171,9 KB | 0,5 KB | ~100% |
| scan-count | audit 20.000 × ~220B → COUNT | 4.296,9 KB | ~0 | ~100% |
| /api/audit | 20.000 dòng → 300 + COUNT | 4.296,9 KB | 64,5 KB | 98,5% |
| scan-log | → 500 dòng khớp giả định | 4.296,9 KB | 107,4 KB | 97,5% |
| writePosOrdersTab/ngày | 35 ngày 2.500 đơn → ANY 100 mã | 293 KB | 1,8 KB | 99,4% |
| Snapshot danh mục/lượt | 3.000 dòng upsert → 20 đổi thật | 1.318,4 KB | 8,8 KB | 99,3% |
| pgLoadStaff/lượt | 60 người, trùng ~350B/người | 20,5 KB | 0 | 100% |
| messages mark-read | 40 tin RETURNING toàn văn → id | 7,8 KB | 0,6 KB | 92,5% |
| thresholds+warehouses+held/100 lượt | cache 60s, 100 lượt/10 phút | 600 KB | 60 KB | 90% |
| loa alert/giờ poll | đệm 2s→8s | 210,9 KB | 52,7 KB | 75% |
| delta kho-config/máy | bỏ inventory+slips | 83 KB | 3 KB | 96,4% |

## File thay đổi (cần đẩy)
- `backend/app-cu/server.js`, `server.js`
- `src/app/data/0435-realtime-delta-tuc-thi.js`, `src/app/data/0450-phong-kho-dac-ta-221226.js`, `src/app/data/0451-phong-kho-can-ton-lich-su.js`
- `src/styles/layout/0078-bo-cuc-kho-prototype.css`
- Version v2.221226.5: `package.json`, `src/config/app-config.js`, `index.html`, `README.md`, `docs/cau-truc-man-route-quyen.md`, checklist này.

## Chưa làm / chờ June
- Chưa push/deploy; June nghiệm thu máy thật trang chủ Kho + panel truyền Neon sau deploy mới kết luận số cắt thật.
- Mutation-id chống SSE dội chính client: chưa làm (đã tách scope hẹp).
- `SELECT l.*` theo từng dòng cân (`WHERE l.id=$1`, 9 chỗ) giữ nguyên: 1 dòng/lượt, không đáng đổi rủi ro.
- Xuất/sao lưu audit vẫn kéo toàn bộ theo chủ đích; đường Sheet dự phòng vẫn đọc cả tab rồi lọc RAM.
- Lượt đồng bộ danh mục POS đầu tiên sau bản này ghi lại toàn bộ một lượt do đổi hash.

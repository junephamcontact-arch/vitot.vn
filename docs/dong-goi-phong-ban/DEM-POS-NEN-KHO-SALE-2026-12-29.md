# ĐỆM DANH MỤC POS NỀN KHO/SALE — 29/12/2026

- June chốt: Kho/Sale tìm sản phẩm không đọc Neon theo lượt gõ; POS là nguồn danh mục, máy chủ giữ đệm nền.
- Key đồng bộ là Key POS của Admin làm key hệ thống, chỉ ở máy chủ/mã hóa; nhân viên không cài key riêng để tìm sản phẩm, không thấy/log key, không fallback key Ship/Vận đơn.
- Đệm RAM + `data/pos-catalog-cache.json`, chỉ biến thể đang hoạt động + mã mẫu thật; tồn/giá/ĐVT/ảnh/ thuôc tính theo POS.
- Đồng bộ đầu ngày, mỗi 4 giờ trong khung vận hành và thủ công bởi Admin; POS lỗi giữ đệm cũ.
- Tìm local không dấu, mã mẫu, Mã SP, barcode; endpoint tìm không refresh Neon và không gọi POS.
- Kho phiếu nhập/xuất/chế biến/kiểm, Sale phiếu cân/chương trình và Kho Tạo đơn dùng chung `/api/kho/products`.
- Trạng thái: `GET /api/kho/pos-catalog-cache/status`; đồng bộ tay Admin: `POST /api/kho/pos-catalog-cache/refresh`.
- Nếu Admin chưa gắn key hoặc key thiếu quyền sản phẩm/tồn/giá, trạng thái/thông báo nêu rõ điểm June cần gắn/kiểm tra.

## Dọn luồng Neon cũ (v5.291226.63)
- Tìm sản phẩm Kho/Sale, đối chiếu tồn POS và kiểm sản phẩm chờ mở chỉ dùng đệm POS nền máy chủ.
- `loadKho` và dataset client không còn đọc/truyền `pos_stock_snapshot`; đồng bộ stock không ghi danh mục vào Neon/Sheet.
- Bảng `pos_stock_snapshot` và dữ liệu cũ giữ nguyên cho migration/lịch sử, không xóa dữ liệu Neon thật.
- Neon Kho vẫn giữ phiếu nhập/xuất/chế biến/kiểm, phiếu cân, ID POS Kế toán xác nhận, tồn đối soát và lịch sử tham chiếu sản phẩm cũ.

## Bỏ giá phía Kho/Sale (v5.291226.64)
- June chốt 29/12/2026: xóa hết giá hiển thị Kho/Sale/Tạo đơn; Kho chỉ lên đơn, POS tự lấy giá chuẩn, thu ngân tính tiền.
- Thẻ sản phẩm bỏ Giá bán; lịch sử Tạo đơn/file Drive mới bỏ Giá/Thành tiền; API Tạo đơn cho Kho không trả price/total; payload POS chỉ variation_id + quantity.
- Giá gốc POS/backend giữ nội bộ Admin/Kế toán đối soát.
- Đồng bộ đầy đủ 4 giờ/lần khoảng 2,5–3,5MB/lượt, 10–14MB/ngày, không quá tải; chưa webhook theo June.


## Một variation một thẻ tồn (v5.291226.66)

- POS là nguồn danh tính duy nhất: khóa chuẩn là `variation_id`; mã mẫu chỉ là cầu tra cứu khi phiếu cũ chưa lưu variation.
- Đồng bộ POS dedupe theo `variation_id`, bản lặp qua trang không cộng tồn lần hai.
- Phiếu Neon cũ ghi tên gốc hoặc tên kèm thuộc tính vẫn gộp vào cùng dòng sổ/thẻ nếu cùng variation; tên hiển thị chỉ là tên sản phẩm POS, phân biệt bằng mã mẫu.
- Phiếu nhập chưa đẩy POS ghi `pendingPosIn` riêng trên đúng thẻ variation, không tạo thẻ thứ hai và không cộng vào Tồn POS/Có thể bán POS.
- Trường POS chuẩn: `actual_remain_quantity` theo kho là **Tồn kho POS**, `remain_quantity` là **Có thể bán POS**.
- Ca chuẩn 29/12/2026: Ba Rọi Mắm Tỏi mã mẫu 1027-LOAI 400G có Tồn POS 15 Gói, Có thể bán 14 Gói, chưa đẩy POS 36 Gói riêng; mã mẫu 1027-LOAI 250G có Tồn POS 25 Gói, Có thể bán 24 Gói, chưa đẩy POS 20 Gói riêng.

## Tên + mã mẫu, đúng trường tồn POS (v5.291226.67)

- June sửa: không ghép thuộc tính Loại vào tên; thẻ hiện tên POS + chip mã mẫu.
- Đồng bộ thêm tên kho POS theo `warehouse_id`; tồn POS của dòng Kho lấy đúng kho tương ứng, không lấy tổng kho khác.
- Thẻ sản phẩm: Có thể bán = `remain_quantity`, Tồn = `actual_remain_quantity`; Chưa đẩy POS hiện riêng khi lớn hơn 0.
- Kiểm soát kho Kế toán và thẻ tồn Kho hiện riêng Tồn thực tế Kho, Chưa đẩy POS, Tồn POS, Có thể bán POS.


## Chỉ tồn POS (v5.291226.68)

June chốt 29/12/2026: tồn Kho/Sale/Kiểm soát Kế toán chỉ đồng bộ từ POS, không nguồn nào khác. Thẻ chỉ hiện Tồn POS (`actual_remain_quantity`) và Có thể bán POS (`remain_quantity`) theo kho; bỏ Tồn app, số Chưa đẩy POS, Chênh lệch/Lệch tồn suy từ sổ phiếu. Phiếu nhập và ID POS Kế toán xác nhận vẫn là chứng từ/trạng thái đối soát, không cộng thành tồn. Ba Rọi Mắm Tỏi `1027-LOAI 250G`: Tồn POS 25/Có thể bán 24; `1027-LOAI 400G`: 15/14.

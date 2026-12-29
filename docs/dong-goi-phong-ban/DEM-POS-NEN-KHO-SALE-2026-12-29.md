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
- Phiếu Neon cũ ghi tên gốc và phiếu mới ghi tên chuẩn POS kèm thuộc tính vẫn gộp vào cùng dòng sổ/thẻ nếu cùng variation.
- Phiếu nhập chưa đẩy POS cộng `pendingPosIn` vào đúng thẻ variation, không tạo thẻ thứ hai.
- Ca chuẩn: Ba Rọi Mắm Tỏi 1027-LOAI 400G 24 + 12 Gói gộp một thẻ 36 Gói, chưa đẩy POS 36, tồn POS 14; loại 250g là variation riêng.

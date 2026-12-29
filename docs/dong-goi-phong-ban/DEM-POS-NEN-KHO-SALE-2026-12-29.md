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

# ĐỆM DANH MỤC POS NỀN KHO/SALE — 29/12/2026

- June chốt: Kho/Sale tìm sản phẩm không đọc Neon theo lượt gõ; POS là nguồn danh mục, máy chủ giữ đệm nền.
- Key đồng bộ là Key POS của Admin làm key hệ thống, chỉ ở máy chủ/mã hóa; nhân viên không cài key riêng để tìm sản phẩm, không thấy/log key, không fallback key Ship/Vận đơn.
- Đệm RAM + `data/pos-catalog-cache.json`, chỉ biến thể đang hoạt động + mã mẫu thật; tồn/giá/ĐVT/ảnh/ thuôc tính theo POS.
- Đồng bộ đầu ngày, mỗi 4 giờ trong khung vận hành và thủ công bởi Admin; POS lỗi giữ đệm cũ.
- Tìm local không dấu, mã mẫu, Mã SP, barcode; endpoint tìm không refresh Neon và không gọi POS.
- Kho phiếu nhập/xuất/chế biến/kiểm, Sale phiếu cân/chương trình và Kho Tạo đơn dùng chung `/api/kho/products`.
- Trạng thái: `GET /api/kho/pos-catalog-cache/status`; đồng bộ tay Admin: `POST /api/kho/pos-catalog-cache/refresh`.
- Nếu Admin chưa gắn key hoặc key thiếu quyền sản phẩm/tồn/giá, trạng thái/thông báo nêu rõ điểm June cần gắn/kiểm tra.

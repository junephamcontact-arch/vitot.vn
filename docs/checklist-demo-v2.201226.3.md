# Checklist v2.201226.3 — Rà Sale/Kho/Ship + khẩn Ship POS (local, chưa đẩy)

Ngày 20/12/2026. June chưa nghiệm thu máy thật.

## Khẩn Ship xác nhận xong POS không đổi trạng thái
- Gốc: confirm/outcome chỉ ghi bằng key Ship rồi đọc lại bằng đúng key đó;
  key thiếu quyền ghi/thấy đơn thì ghi bị từ chối hoặc đọc lại không khớp,
  rơi hàng chờ ngoại tuyến mà client vẫn toast "đã ghi POS".
- Sửa: helper `shipPosWriteStatusVerified` ghi key Ship trước, lỗi/chưa
  khớp thì ghi key đồng bộ, đọc lại kiểm chứng cả hai key (3 lượt).
  Shop Ship luôn VITOT FOOD (shop lưu lệch làm ghi sai shop).
  Toast phân biệt verified thật vs đang ghi bù.

## Sale
- Ca mặc định thật từ `att/staff-shifts` nạp sau đăng nhập (hết tất cả
  Offline); lịch/OT thật từ `sale?part=schedule|ot` áp vào ô lịch/otList.
- Đăng ký lịch ghi kép `att/mode` + `sale/schedule` (nguồn chấm công thật).
- Báo cáo: hôm nay thật, tổng tháng không cộng dồn khi reload, reportId
  cho Admin sửa. Chấm công chung mọi bộ phận vào Neon.

## Kho
- Tồn sổ + phiếu nhập/xuất nạp từ `kho/inventory?compact=1` +
  `kho/slips?page=1&size=100` thay snapshot POS/db.* cắt 300 dòng.
- Phiếu cân: nút Báo hết/Đã có hàng đúng dòng; backend mới
  `weigh/line/restock` (out→waiting); danh sách DESC phiếu mới nhất trước.

## Ship hồ đẩy sẵn
- Ship/Vận đơn nạp hồ ngay khi đăng nhập mọi màn; Admin chỉ màn Ship.

## Tối ưu truyền Neon
- Poll cân gửi `rev`, không đổi trả `{unchanged:true}`; heartbeat Kho 60s.
- Mutation không force tải toàn bộ db.*+workflow; gộp 800ms đúng bộ phận.

## Kiểm thử local
- `npm run check` đạt 491 file; `npm run build` đạt 200 lượt màn, 422 JS.
- Healthz local v2.201226.3, legacyReady=true.
- Chưa đẩy GitHub/deploy. Cần June nghiệm thu: Ship bấm Đã nhận POS đổi
  2→3; Sale Online mặc định hiện đúng; Kho báo hết→có hàng→cân lại.
- Sale tìm sản phẩm cân qua Neon (`kho/products?src=warehouse&blind=1`,
  snapshot POS đã kéo về Neon + sổ Kho), không gọi POS khi tìm.
- Đề xuất nhập map trạng thái pending→Chờ duyệt để duyệt được;
  COD hoàn 1 phần ghi đúng handler outcome; hàng chờ ghi POS tự replay.

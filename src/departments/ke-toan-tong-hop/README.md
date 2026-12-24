# Kế toán tổng hợp

Bộ phận này được tạo ở lớp cập nhật `src/app/layers/0376-lop-cap-nhat.js`, dùng lại màn Kế toán nội bộ và thêm màn `tong-quan-tong-hop` ngay trong lớp đó để giữ nguyên thứ tự ghi đè của demo gốc. Khi nối dữ liệu thật, tách định nghĩa màn tổng hợp vào `giao-dien/` (trước là `screens/`) và cập nhật `docs/source-manifest.json` theo đúng vị trí nạp.

## Phase 2 cấu trúc module (local, chưa push/deploy)

Đợt riêng module Kế toán tổng hợp theo Architecture V1.2.2/Blueprint/Phase 1,
mẫu Ship + pilot HCNS/Shopee. Checkpoint/rollback:
`workspace/tai-cau-truc-vitot/phase-2/ke-toan-tong-hop/`.

- `giao-dien/`: 0 file khai báo màn (từ `screens/`, byte-for-byte, thứ tự nạp giữ nguyên).
- `chuc-nang/`: 0 file chức năng (trống .gitkeep, chờ đợt renderer/logic riêng).
- `module.json`: route/custom key/dataKeys/phụ thuộc ngoài không chạm.
- Không chạm: thư mục 14 `quan-tri-mkt-shopee`, API/backend, database/Neon/POS, giao diện/route/quyền/custom key, module khác.

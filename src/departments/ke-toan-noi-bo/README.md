# Kế toán nội bộ — module Phase 2 (chưa deploy Production)

## Phase 2 cấu trúc module (local, chưa push/deploy)

Đợt riêng module Kế toán nội bộ theo Architecture V1.2.2/Blueprint/Phase 1,
mẫu Ship + pilot HCNS/Shopee. Checkpoint/rollback:
`workspace/tai-cau-truc-vitot/phase-2/ke-toan-noi-bo/`.

- `giao-dien/`: 16 file khai báo màn (từ `screens/`, byte-for-byte, thứ tự nạp giữ nguyên).
- `chuc-nang/`: 0 file chức năng (trống .gitkeep, chờ đợt renderer/logic riêng).
- `module.json`: route/custom key/dataKeys/phụ thuộc ngoài không chạm.
- Không chạm: thư mục 14 `quan-tri-mkt-shopee`, API/backend, database/Neon/POS, giao diện/route/quyền/custom key, module khác.

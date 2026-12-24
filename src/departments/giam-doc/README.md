# Giám đốc

Giám đốc dùng chung màn Admin, giới hạn riêng ở Cài đặt. Các file trong `giao-dien/` (trước là `screens/`) là tiêu đề/định nghĩa riêng của Giám đốc; logic màn chính nằm ở `src/departments/admin/`.

## Phase 2 cấu trúc module (local, chưa push/deploy)

Đợt riêng module Giám đốc theo Architecture V1.2.2/Blueprint/Phase 1,
mẫu Ship + pilot HCNS/Shopee. Checkpoint/rollback:
`workspace/tai-cau-truc-vitot/phase-2/giam-doc/`.

- `giao-dien/`: 27 file khai báo màn (từ `screens/`, byte-for-byte, thứ tự nạp giữ nguyên).
- `chuc-nang/`: 0 file chức năng (trống .gitkeep, chờ đợt renderer/logic riêng).
- `module.json`: route/custom key/dataKeys/phụ thuộc ngoài không chạm.
- Không chạm: thư mục 14 `quan-tri-mkt-shopee`, API/backend, database/Neon/POS, giao diện/route/quyền/custom key, module khác.

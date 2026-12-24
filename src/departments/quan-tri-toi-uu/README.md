# Quản trị & Tối ưu — module Phase 2 (chưa deploy Production)

## Phase 2 cấu trúc module (local, chưa push/deploy)

Đợt riêng module Quản trị & Tối ưu theo Architecture V1.2.2/Blueprint/Phase 1,
mẫu Ship + pilot HCNS/Shopee. Checkpoint/rollback:
`workspace/tai-cau-truc-vitot/phase-2/quan-tri-toi-uu/`.

- `giao-dien/`: 12 file khai báo màn (từ `screens/`, byte-for-byte, thứ tự nạp giữ nguyên).
- `chuc-nang/`: 2 file renderer/logic (0142/0228) dời nguyên văn từ thư mục phụ cũ về đúng chủ 24/12/2026; thứ tự nạp manifest giữ nguyên, không còn thư mục 14.
- `module.json`: route/custom key/dataKeys/phụ thuộc ngoài không chạm.
- Không chạm: API/backend, database/Neon/POS, giao diện/route/quyền/custom key, module khác.

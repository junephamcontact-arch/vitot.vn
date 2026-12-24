# Sale — module Phase 2 (chưa deploy Production)

## Phase 2 cấu trúc module (local, chưa push/deploy)

Đợt riêng module Sale theo Architecture V1.2.2/Blueprint/Phase 1,
mẫu Ship + pilot HCNS/Shopee. Checkpoint/rollback:
`workspace/tai-cau-truc-vitot/phase-2/sale/`.

- `giao-dien/`: 25 file khai báo màn (từ `screens/`, byte-for-byte, thứ tự nạp giữ nguyên).
- `chuc-nang/`: 6 file chức năng.
- `module.json`: route/custom key/dataKeys/phụ thuộc ngoài không chạm.
- Không chạm: thư mục 14 `quan-tri-mkt-shopee`, API/backend, database/Neon/POS, giao diện/route/quyền/custom key, module khác.

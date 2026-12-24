# Modular Monolith 13 module — frontend/backend + trích handler legacy (local, chưa push)

Checkpoint trước đợt: `/tmp/vitot-modular-handler-checkpoint/` + `SHA256.txt`
(server.js, backend/, source-manifest.json, package.json, tools/,
departments/ = src/departments/). Baseline: `npm run check` đạt, `npm run build` đạt
200 lượt màn/85 CSS/456 JS, check-architecture đạt 13 module.
Giữ nguyên API/database/giao diện/chức năng; không migration;
không push/deploy. Ship/Vận đơn giữ luồng hiện tại.

## Frontend — đúng 13 thư mục bộ phận, không thư mục 14

- Dời nguyên văn 26 file từ `src/departments/quan-tri-mkt-shopee/logic/`
  về đúng chủ: Quản trị & Tối ưu 2 file (`0142`, `0228`) →
  `quan-tri-toi-uu/chuc-nang/`; MKT Ads 2 file (`0143`, `0229`) →
  `mkt-ads/chuc-nang/`; Shopee 22 file (`0144`, `0160`, `0188`,
  `0193`–`0195`, `0197`, `0199`, `0201`, `0208`, `0230`, `0246`,
  `0274`, `0279`–`0281`, `0283`, `0286`, `0287`, `0290`, `0292`,
  `0294`) → `shopee/chuc-nang/`. Xóa thư mục `quan-tri-mkt-shopee`.
- `docs/source-manifest.json`: chỉ đổi đường dẫn 26 file, thứ tự nạp
  giữ nguyên; nội dung file byte-for-byte (sha256 trước/sau khớp).
  Bundle `dist/assets/app.js` bỏ comment đường dẫn thì sha256 không đổi
  so baseline — giao diện/chức năng không đổi.
- 13 bộ phận đều có `giao-dien/` + `chuc-nang/` + `README.md` +
  `module.json` (governance Phase 3–8, dataKeys). Cập nhật
  `chucNangFiles` Quản trị/MKT/Shopee, gỡ tham chiếu thư mục 14 khỏi
  README/module.json (kể cả HCNS).
- `tools/check-architecture.mjs`: khẳng định frontend đúng 13 thư mục,
  `quan-tri-mkt-shopee` không tồn tại, backend đúng 13 module và mỗi
  module có `index.js` + `domain.js` + `handlers.js`. Đã gắn vào
  `npm run check`.

## Backend — 13 module, handler trích an toàn từng module

Cấu trúc: `backend/core` (operating-window + scheduler),
`backend/shared` (time/number/version/csv/text),
`backend/integrations/pos` (status + contract), `backend/modules/<id>`
(index/domain/handlers/README), `backend/api-gateway`
(loadModules/loadHandlers/legacyEndpointsByDept/routeOwner/
dispatchHandlers), `backend/bootstrap` (createBackend nạp một tiến
trình), `backend/app-cu` (legacy còn lại).

Nguyên tắc trích: handler code nguyên văn chuyển vào
`backend/modules/<id>/handlers.js`, dependency tiêm từ legacy, gọi tại
đúng vị trí dispatch cũ trong `api()` — giữ nguyên thứ tự route, cổng
auth/PIN-change/loc-gate, quyền, status/body. `LEGACY_ENDPOINTS` từng
module là nguồn cho `LEGACY_DEPT_ENDPOINTS` ở root `server.js`
(giá trị/thứ tự khóa giữ nguyên bảng cũ).

| Module | Handler đã trích (wired thật) | Còn legacy |
|---|---|---|
| Admin | 410 `/api/settings/db-(import\|source)*` pre-auth; GET `/api/pos/metrics` | settings/connections/db4/emergency |
| Giám đốc | — (read-model chỉ đọc, LEGACY_ENDPOINTS) | read-model dùng chung |
| HCNS | GET `/api/pin-reset/options` pre-auth | auth/PIN/chấm công/HRM/lương, Neon Nhân viên |
| Kế toán nội bộ | — (LEGACY_ENDPOINTS) | đối soát/COD dùng chung Ship/Thu ngân |
| Kế toán tổng hợp | — (LEGACY_ENDPOINTS) | read-model profit/dashboard |
| Kho | GET `/api/kho/summary` (một nguồn asOf/rev, etag) | phiếu/tồn/cân/Neon Kho/Drive |
| MKT Ads | — (LEGACY_ENDPOINTS) | Inbox/POS đọc, shared-state mkt* |
| Quản trị & Tối ưu | POST `/api/client-error` (audit + thông báo Admin) | ops.today/read-model |
| Sale | GET `/api/sale/version`, GET `/api/sale` | handler ghi/Neon Sale |
| Ship | POST `/api/ship-pos/lag-sample` (telemetry RAM) | claim/unclaim/confirm/outcome/orders đóng băng legacy |
| Shopee | — (LEGACY_ENDPOINTS) | cập nhật thủ công/snapshot |
| Thu ngân | — (LEGACY_ENDPOINTS) | COD/phí dùng chung Ship |
| Vận đơn | GET `/api/vandon/ships`, GET `/api/vandon/ship-lag` (đọc) | pool/assign/vandon-confirm đóng băng legacy |

Tổng 10 route handler đã trích, không trùng method+path (gateway kiểm
tra lúc nạp). Descriptor `status`: `extracted-handler-partial` (7 module
có handler trích) / `registered-legacy-handler` (6 module còn lại).
Monolith legacy: `backend/app-cu/server.js` 40.064 → 40.035 dòng;
`server.js` root giữ nguyên hành vi, bảng endpoint lấy từ module.

Ship/Vận đơn: không động giữ/quét/gán/xác nhận/COD/phí — hồ chung chỉ
đơn không ghi chú nội bộ, chỉ POS Đã gửi hàng mới ấn Đã nhận, Ship lưu
app/RAM/local không Neon, Vận đơn gán thẳng + ghi tên Ship POS +
kiểm chứng giữ nguyên ở legacy (`FROZEN_LEGACY_ROUTES` khai báo rõ).

## Kiểm thử / hồi quy

- `tools/test-backend-modules.mjs`: 27 PASS (26 cũ + handler trích:
  registry 13 module, 10 route không trùng, LEGACY_ENDPOINTS Ship/
  Kế toán tổng hợp đúng bảng cũ, mock Admin 410/gate, HCNS options,
  Kho summary etag, Sale gate 403/payload part, Quản trị client-error
  audit/thông báo, Ship lag RAM + Vận đơn lag/ships, gateway dispatch
  khớp/không khớp, đóng băng Ship/Vận đơn).
- `npm run check`: check-source 541 file/13 bộ phận +
  check-architecture (13 thư mục frontend, không thư mục 14, backend
  13 module đủ index/domain/handlers) + `node --check` server.js/
  legacy + harness backend.
- `npm run build`: registry 13 bộ phận/200 lượt màn, 85 CSS + 456 JS;
  bundle app.js bỏ comment đường dẫn sha256 khớp baseline.
- Smoke local cổng 3223, `VITOT_HOME_ROLE=secondary`, nền tắt:
  `/api/version` v2.221226.120, `/healthz` ok writesEnabled=false,
  `/` 200, legacy nội bộ khởi động (log cổng nội bộ); legacyReady=false
  vì ngoài khung vận hành 08:00–21:00 probe tạm dừng theo thiết kế.
  Không gọi Neon/POS thật.
- Chưa kiểm thử: đăng nhập PIN thật, ghi POS/Neon thật, máy thật
  PC/Mobile/Tablet — chưa push/deploy, không động dữ liệu thật.

## Rollback

Không migration database, không đổi API/giao diện. Rollback đợt này:
khôi phục từ `/tmp/vitot-modular-handler-checkpoint/` các file
`server.js`, `backend/` (gồm xóa `backend/modules/*/handlers.js` mới),
`docs/source-manifest.json` (checkpoint: `source-manifest.json`),
`package.json`, `tools/`, `src/departments/` (checkpoint: `departments/`) (dời ngược 26 file về
`quan-tri-mkt-shopee/logic/`), xóa tài liệu này. Dữ liệu Neon/POS
không bị chạm. Đợt domain trước rollback theo
`docs/backend-modular-monolith.md`.

## Đợt sau

Trích handler còn lại từng module một theo dependency thấp trước
(Giám đốc/MKT/Shopee/Thu ngân/Kế toán/Kế toán tổng hợp read-model và
shared-state trước; HCNS/Kho/Sale ghi sau; Ship/Vận đơn ghi và Admin
cuối cùng), mỗi đợt checkpoint → characterization test route/quyền →
trích nguyên văn → hồi quy → rollback. Gỡ `backend/app-cu` chỉ khi mọi
handler đã có chủ và nghiệm thu máy thật đạt.

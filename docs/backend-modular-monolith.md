# Backend Modular Monolith — một Render server (đợt 1, chưa push/deploy)

## Mục tiêu / phạm vi

Tách backend thành `backend/core`, `backend/shared`, `backend/integrations/pos`, `backend/modules` đúng 13 module, `backend/api-gateway`, `backend/bootstrap`, vẫn một Render server/tiến trình. Giữ nguyên API, database, giao diện, chức năng. Không tạo module/thư mục nghiệp vụ thứ 14; thư mục frontend `src/departments/quan-tri-mkt-shopee` không phải backend module và không bị động vào đợt này.

Phương pháp strangler an toàn: đăng ký quyền sở hữu route/dữ liệu từng module, trích hàm thuần dependency thấp trước và nối lại đúng tên cũ; handler legacy còn trong `backend/app-cu/server.js` sẽ trích từng module một ở các đợt sau, mỗi đợt checkpoint → kiểm thử → hồi quy → rollback.

## Checkpoint trước khi sửa (v2.221226.120)

- `server.js` SHA-256 `e2fd04dc7601941f276b8d3f6f41b9fe774bccb0b4709c67fe80ab75957cd18f`
- `backend/app-cu/server.js` SHA-256 `977ab03478d86e25e0f99cb593c7693d374304809c6eb93b2f077e2c6d802ff0`
- `package.json` SHA-256 `07f07f3c5d5b89a135a4bf1692ead63b698af7e55d27a97474d9ea682ae7018b`
- Bản sao checkpoint local: `/tmp/vitot-modular-checkpoint-v120/` (không chứa secret).
- Check gốc trước sửa: `npm run check` đạt 541 file/13 bộ phận.

## Đã trích và nối thật đợt 1

- `backend/core/operating-window.js`: khung 08:00–21:00 Asia/Bangkok; `server.js` dùng trực tiếp.
- `backend/shared/time.js`: `parseDateKey`, `addDaysKey`.
- `backend/shared/number.js`: `numVN`.
- `backend/shared/version.js`: `appVerCmp`.
- `backend/shared/csv.js`: `csvCell`, `rowsToCsvBuffer`.
- `backend/integrations/pos/status.js`: `POS_STATUS_LABELS`, `posStatusLabel`.
- `backend/modules/ship/domain.js`: cửa sổ COD Hôm nay/Hôm qua.
- `backend/modules/kho/domain.js`: định dạng kg/ghi chú phiếu cân.
- `backend/modules/sale/domain.js`: trạng thái/hiển thị chương trình Sale.
- `backend/modules/hcns/domain.js`: chuẩn hóa nội dung thông báo.
- `backend/api-gateway/index.js`: sổ đăng ký 13 module + `routeOwner()`; chưa đổi dispatch.
- `backend/bootstrap/index.js`: `createBackend()` nạp core/shared/POS/13 module trong một tiến trình; `server.js` gọi lúc khởi động để kiểm chứng đăng ký.

Monolith giảm: `server.js` 9.177 → 9.167 dòng; `backend/app-cu/server.js` 40.817 → 40.715 dòng. Phần giảm nhỏ vì đợt 1 ưu tiên không phá luồng đang chạy; handler nghiệp vụ chưa trích hàng loạt.

## Báo từng module (thứ tự dependency thấp trước)

| # | Module | Trạng thái đợt 1 | Còn legacy / đợt sau |
|---:|---|---|---|
| 1 | Giám đốc | registered | Read-model chung Admin/HR/tài chính; không ghi riêng, dependency thấp nhất |
| 2 | MKT Ads | registered | Shared-state mkt*; promos còn nằm Sale/Neon Sale, chốt chủ dữ liệu trước khi trích handler |
| 3 | Shopee | registered | Lịch/validate/shared sp* ở root; run-update ghi POS + lịch nền trích riêng, một nhà chạy |
| 4 | Quản trị & Tối ưu | registered | Activity/policy đọc trước; connections/secret trích cuối trong module |
| 5 | Thu ngân | registered | Shared tn*/codPaid + COD Ship; ít code nhưng tiền mặt, khóa schema shared-key |
| 6 | Kế toán nội bộ | registered | Shared kt*/recon, xác nhận Kho, COD Ship/Thu ngân |
| 7 | Kế toán tổng hợp | registered | Read-model tiền/profit; test số tuyệt đối trường tiền trước/sau |
| 8 | Vận đơn | registered | Phần đọc/aggregate trước; assign ghi POS/claim tách cùng Ship |
| 9 | Sale | extracted-domain | Handler/Neon Sale còn legacy; schedule/attitude phụ thuộc HCNS, cân phụ thuộc Kho |
| 10 | HCNS | extracted-domain | Att/HRM calc trước; staff/identity/PIN/lương sau cùng, Neon Nhân viên còn legacy |
| 11 | Kho | extracted-domain | Calc/catalog trước; phiếu/tồn/weigh/POS-sync/Drive/Neon Kho còn legacy |
| 12 | Ship | extracted-domain | Claim/RAM/POS handler còn legacy; không động luồng v119–v120, nghiệm thu đơn thật khi trích |
| 13 | Admin | registered | Toàn quyền/đọc chéo/settings/db4/emergency/connections, dependency cao nhất, trích cuối |

Mỗi module có `backend/modules/<id>/index.js` (descriptor, dataKeys, routePrefixes, dependencies, register) và `README.md` (quyền sở hữu, phụ thuộc, rollback).

## Kiểm thử / hồi quy đợt 1

- `node tools/test-backend-modules.mjs`: 11 PASS — đúng 13 module, thứ tự, route owner, core/shared/POS/Ship/Kho/Sale/HCNS domain.
- `node --check` toàn bộ JS mới trong core/shared/integrations/modules/api-gateway/bootstrap: đạt.
- `npm run check`: đạt 541 file/13 bộ phận + harness backend (đã gắn vào script check).
- `npm run build`: đạt registry 13 bộ phận/200 lượt màn, 85 CSS + 456 JS.
- Smoke local cổng 3219: `/api/version` trả `v2.221226.120`, `/healthz` ok, backend legacy nội bộ khởi động; không gọi Neon/POS thật.
- Chưa kiểm thử: đăng nhập PIN thật, ghi POS/Neon thật, máy thật PC/Mobile — vì đợt này chưa push/deploy và không được động dữ liệu thật.

## Rollback

Không migration database, không đổi API/giao diện. Rollback đợt 1: khôi phục `server.js`, `backend/app-cu/server.js`, `package.json` từ checkpoint v120 theo hash trên; xóa `backend/core|shared|integrations|modules|api-gateway|bootstrap`, `backend/README.md`, `tools/test-backend-modules.mjs`, tài liệu này nếu muốn về nguyên trạng. Dữ liệu Neon/POS không bị chạm.

## Rủi ro kernel (phân tích dependency độc lập)

- Khóa dept lệch giữa root `server.js` và `backend/app-cu/server.js` (ketoan/ketoan-th/giamdoc/alias): không đổi tên khóa trong đợt tách đầu, cần characterization test bảng alias trước.
- Shared-state root (`/api/workflow`, `/api/actions`, khóa tn*/kt*/sp*/mkt*/qt*) là database thật của module mỏng; tách module phải đóng schema/quyền khóa, không chỉ dời handler.
- Settings-as-DB, state RAM/cache, dispatch `api()` chuỗi if dài: đổi thứ tự route là đổi quyền; chụp bảng route→gate trước mỗi đợt.
- Timer nền chỉ một nhà chạy; delta Neon giữ nguyên, không kéo toàn bảng; số tiền khóa bằng test tuyệt đối.

## Đợt sau (mỗi module một, không làm hàng loạt)

1. Kernel pure + characterization test alias dept/shared-key; POS reader/writer vào `integrations/pos` với interface tiêm key/transport, harness mock.
2. Giám đốc/MKT/Shopee/Quản trị/Thu ngân/Kế toán/Kế toán tổng hợp theo thứ tự bảng trên.
3. Vận đơn đọc → Sale → HCNS → Kho → Ship + Vận đơn ghi → Admin cuối cùng.
4. Gỡ `backend/app-cu` chỉ khi mọi handler đã có chủ và hồi quy đạt.

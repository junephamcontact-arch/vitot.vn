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

## Backend Roadmap đợt 01 Admin (local, chưa push/deploy)

- Checkpoint trước sửa: `/tmp/vitot-admin-dot01-checkpoint/` + `SHA256.txt` — `server.js` `f56929318a315c9771f571c3ec0ac26fe3933a74a8e76051d65d1f468080ea07`, `backend/app-cu/server.js` `7a4e8d6d3e17c306f1a0ab8c8f86112f16db2f19177dc8e10b45e39dd1a89a0d`, `package.json` `368110219dd7f7ceb39c3bd4ee82099bf35002c439e1de6756de1fe173116768`. Check gốc đạt trước sửa.
- `backend/modules/admin/domain.js` (mới): `adminTodayStatusRows`, `adminOnlineCountsFrom`, `adminAttentionItems` trích nguyên văn logic dashboard Admin; legacy giữ nguyên tên hàm/API, chỉ gọi domain. Descriptor Admin: `registered` → `extracted-domain`. Handler Admin/settings/connections/db4/emergency còn legacy, trích đợt sau.
- `backend/core/scheduler.js` (mới): `resolveHomeRole` + `schedulerDecision` — Primary scheduler duy nhất: `primary` bật lịch nền/ghi, `secondary` ép tắt kể cả cờ cũ `=1`, chưa đặt vai trò giữ hành vi cờ cũ (không khóa nhầm nhà chính). `server.js` + legacy cùng dùng quyết định này; không đổi env/API/database/giao diện/chức năng, không thư mục/module thứ 14.
- Monolith: `server.js` 9.167 → 9.164 dòng; `backend/app-cu/server.js` 40.715 → 40.676 dòng.
- Kiểm thử/hồi quy: harness backend 13 PASS (thêm Primary/secondary/unset + Admin domain today/online/attention gồm format tiền/giờ); `npm run check` đạt 541 file/13 bộ phận; `npm run build` đạt 200 lượt màn, 85 CSS + 456 JS; smoke local `VITOT_HOME_ROLE=secondary` cổng 3221: `/api/version` v2.221226.120, `/healthz` ok, `writesEnabled:false`, lịch nền tắt cả hai lớp, không gọi Neon/POS thật.
- Chưa kiểm thử: đăng nhập Admin thật, dashboard Admin dữ liệu thật, máy thật PC/Mobile — chưa push/deploy, không động dữ liệu thật.
- Rollback đợt 01 Admin: khôi phục `server.js`, `backend/app-cu/server.js`, `backend/modules/admin/index.js`, `backend/modules/admin/README.md`, `tools/test-backend-modules.mjs`, tài liệu này từ checkpoint trên; xóa `backend/modules/admin/domain.js` + `backend/core/scheduler.js`. Không migration, dữ liệu Neon/POS không bị chạm.

## Backend Roadmap đợt 02 HCNS (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot02-checkpoint/` + `SHA256.txt`; check gốc đạt trước sửa.
- Trích nguyên văn vào `backend/modules/hcns/domain.js`: `hrmClean`, `hrmDate`, `hrmDays`, `hrmDates`, `hrmNum`, `hrmInsuranceMoney`, `hrmKpiAchievement`, `hrmKpiScore`, `hrmTrainingResult`, `hrmDaysUntil`, `hrmMaintenanceState`; legacy giữ nguyên tên/API. Auth/PIN/chấm công/handler lương/Neon Nhân viên còn legacy; không đổi cách lưu PIN, không sửa dữ liệu chấm công.
- Kiểm thử/hồi quy: harness thêm HCNS domain đợt 02; `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử đăng nhập/chấm công/lương dữ liệu thật, máy thật — chưa push/deploy, không động dữ liệu thật.
- Rollback: khôi phục file trong checkpoint đợt 02; không migration, dữ liệu Neon/POS không bị chạm.

## Backend Roadmap đợt 03 Quản trị & Tối ưu (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot03-checkpoint/` + `SHA256.txt`; check/build đợt 02 đạt trước sửa.
- `backend/modules/quantri/domain.js` (mới): activity parts/window/clean/action/percentile + `archiveShouldRun`, `retentionImportant`, `RETENTION_DAYS/RETENTION_IMPORTANT_RE` trích nguyên văn từ `server.js`/legacy; ops.today/read-model/handler còn legacy, không tạo nguồn số thứ hai, không đổi API/database/giao diện.
- Kiểm thử/hồi quy: harness thêm Quản trị domain đợt 03; `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử số Quản trị dữ liệu thật/PC/Mobile — chưa push/deploy.
- Rollback: khôi phục checkpoint đợt 03, xóa `backend/modules/quantri/domain.js`; không migration.

## Backend Roadmap đợt 04 Sale (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot04-checkpoint/` + `SHA256.txt`; check/build đợt 03 đạt trước sửa.
- Trích nguyên văn vào `backend/modules/sale/domain.js`: `saleReportDateNorm/Norm/Comparable`, `saleAggReports/Errors/Attitude/Plans/OldCust/For`, `saleCountFor`, `saleMirrorEmpty`, `saleKpiSpotCheck`, `saleScheduleParts`; handler/Neon Sale còn legacy, Sale không kết nối POS, không đổi định nghĩa KH cũ/API/database/giao diện.
- Kiểm thử/hồi quy: harness thêm Sale domain đợt 04 (báo cáo 5 trường nền, KPI %, lịch P); `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử báo cáo Sale dữ liệu thật/máy thật — chưa push/deploy.
- Rollback: khôi phục checkpoint đợt 04; Neon Sale giữ nguyên.

## Backend Roadmap đợt 05 MKT Ads (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot05-checkpoint/` + `SHA256.txt`; check/build đợt 04 đạt trước sửa.
- `backend/modules/mkt/domain.js` (mới): `inboxPageId` trích nguyên văn + quyền khóa shared `mktCampaigns/mktChannels/mktDaily/mktLeads` đúng giá trị cũ, `server.js` dùng trực tiếp. Handler/Inbox/POS đọc còn legacy; chỉ đo/đề xuất, không tự bật/tắt/tạo/nhân bản/đổi ngân sách Ads; thư mục frontend thứ 14 không động.
- Kiểm thử/hồi quy: harness thêm MKT domain đợt 05; `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử Inbox/POS dữ liệu thật — chưa push/deploy, không chạm tài khoản quảng cáo.
- Rollback: khôi phục checkpoint đợt 05, xóa `backend/modules/mkt/domain.js`.

## Backend Roadmap đợt 06 Shopee (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot06-checkpoint/` + `SHA256.txt`; check/build đợt 05 đạt trước sửa.
- `backend/modules/shopee/domain.js` (mới): `SHOPEE_TZ`, `shopeeCreds`, `bangkokParts`, `shiftDateKey`, `validScheduleTime`, `nextShopeeRunAt`, `normScopeId`, `isShopeeName`, `selectedScopeSnapshot` trích nguyên văn + quyền khóa `spOrders/spReturns/spBatches/spRecon` đúng giá trị cũ. Cập nhật thủ công, không kéo tự động 23:00; handler/snapshot còn legacy; thư mục 14 không động.
- Kiểm thử/hồi quy: harness thêm Shopee domain đợt 06; `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử cập nhật Shopee/POS dữ liệu thật — chưa push/deploy.
- Rollback: khôi phục checkpoint đợt 06, xóa `backend/modules/shopee/domain.js`; không xóa lịch sử Shopee cũ.

## Backend Roadmap đợt 07 Kho (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot07-checkpoint/` + `SHA256.txt`; check/build đợt 06 đạt trước sửa.
- Trích nguyên văn vào `backend/modules/kho/domain.js`: `khoProposalPub`, `weighNoteOf/RequestedText/ActualDiffText`, `khoCatalogKeyOf/HashOf`, `khoThresholdOf` (+`normUnitKey`), `khoInventoryCounts`, `khoSlipQty`, `khoGroupRows`, `khoSlipsSummary`. Phiếu/tồn/Neon Kho/Drive/handler còn legacy; tồn một nguồn `asOf/rev` giữ nguyên; không thêm mặc định June đã bỏ.
- Kiểm thử/hồi quy: harness thêm Kho domain đợt 07; `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử nhập/xuất/cân dữ liệu thật/máy thật — chưa push/deploy.
- Rollback: khôi phục checkpoint đợt 07; Neon Kho-2 giữ nguyên.

## POS contract trước Vận đơn/Ship (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dotpos-contract-checkpoint/` + `SHA256.txt`; check/build đợt 07 đạt trước sửa.
- `backend/integrations/pos/contract.js` (mới): `POS_ST_*`, `POS_TERMINAL_STATES`, `POS_POOL_STATUSES=[8,9]`, `POS_READ_STATUSES=[8,9,2,6,7]`, `posCanConfirmReceived` (chỉ POS Đã gửi hàng), `posPartnerFeeWritable` (chỉ Đã nhận), `shipPosCanceledDeleted/shipPosStatusMessage/posMoneyOrNull` trích nguyên văn; legacy dùng trực tiếp. Không đổi contract/API/database/giao diện, không gọi POS thật.
- Kiểm thử/hồi quy: harness thêm POS contract; `npm run check`/`build` ghi ở báo cáo. Chưa kiểm thử POS thật/máy thật — chưa push/deploy.
- Rollback: khôi phục checkpoint POS contract, xóa `backend/integrations/pos/contract.js`.

## Backend Roadmap đợt 08 Thu ngân (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot08-checkpoint/` + `SHA256.txt`; POS contract + check/build đạt trước sửa.
- `backend/modules/thungan/domain.js` (mới): `shipCodDepositPub`, `shipCodAgeDays`, `shipHistEffectiveCod`, `shipTodayEffectiveFee` trích nguyên văn + quyền khóa `tnTien/tnDoiSoat/tnPhiQuay/tnCa/ktCod/ktCashier` đúng giá trị cũ. COD nộp 100%, phí trả riêng; thu ngân chỉ sửa `partner_fee`; handler còn legacy.
- Kiểm thử/hồi quy: harness thêm Thu ngân domain đợt 08; `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử COD/phí dữ liệu thật — chưa push/deploy.
- Rollback: khôi phục checkpoint đợt 08, xóa `backend/modules/thungan/domain.js`.

## Backend Roadmap đợt 09 Vận đơn (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot09-checkpoint/` + `SHA256.txt`; POS contract + check/build đợt 08 đạt trước sửa.
- `backend/modules/vandon/domain.js` (mới): `vandonOutcomeOf`, `vandonEffectiveFee`, `vandonIsHolding`, `vandonIsHoldingAt`, `vandonRowMatchesQ`, `vandonZeroBucket` trích nguyên văn; `backend/shared/text.js` (`stripAcc`) dùng chung. Gán/gỡ/claim handler còn legacy; không đổi gán thẳng hố Ship, ghi tên Ship POS + kiểm chứng, thông báo người gán.
- Kiểm thử/hồi quy: harness thêm Vận đơn domain đợt 09; `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử gán/gỡ đơn thật/restart — chưa push/deploy, không gọi POS thật.
- Rollback: khôi phục checkpoint đợt 09, xóa domain Vận đơn + shared/text.

## Backend Roadmap đợt 10 Ship (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot10-checkpoint/` + `SHA256.txt`; POS contract + check/build đợt 09 đạt trước sửa.
- Trích nguyên văn vào `backend/modules/ship/domain.js`: claim key/stage/method/proof/result-ready/result-gate + ghi chú POS (`shipNoteIsUnclaimedLine`, `shipInternalNoteHidesCommon`, append/remove/replace/normalize). Claim/RAM/local/POS handler còn legacy; Ship lưu trực tiếp trên app không Neon; hồ chung chỉ đơn không ghi chú nội bộ; chỉ POS Đã gửi hàng mới ấn Đã nhận.
- Kiểm thử/hồi quy: harness thêm Ship domain đợt 10; `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử giữ/quét/Đã nhận đơn thật, hai Ship giữ trùng, restart — chưa push/deploy, không gọi POS thật.
- Rollback: khôi phục checkpoint đợt 10; Neon Ship cũ còn nguyên.

## Backend Roadmap đợt 11 Kế toán nội bộ (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot11-checkpoint/` + `SHA256.txt`; check/build đợt 10 đạt trước sửa.
- `backend/modules/ketoan/domain.js` (mới): `isAccountantU`, `hrmPayrollRound`, `hrmPayrollCalcLine`, `HRM_PAYROLL_ITEM_KINDS` trích nguyên văn + quyền khóa `ktDaily/ktShipPay/recon` đúng giá trị cũ. Thiếu cấu hình BHXH/ngày công chuẩn không tự điền số; đối soát chỉ đọc, không tự sửa cho khớp; handler còn legacy.
- Kiểm thử/hồi quy: harness thêm Kế toán nội bộ domain đợt 11 (số lương tuyệt đối); `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử kỳ lương/đối soát dữ liệu thật — chưa push/deploy.
- Rollback: khôi phục checkpoint đợt 11, xóa `backend/modules/ketoan/domain.js`.

## Backend Roadmap đợt 12 Kế toán tổng hợp (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot12-checkpoint/` + `SHA256.txt`; check/build đợt 11 đạt trước sửa.
- `backend/modules/ketoan-th/domain.js` (mới): `hrmPayrollTotals`, `hrmPayrollReconcile`, `warehouseSummary`, `profitFeeDiff` (logic handler `/api/admin/profit` nguyên văn) ; bổ sung `POS_ST_PAID=16` vào POS contract. Read-model tổng hợp handler còn legacy; doanh thu trường `revenue`, tỉ trọng theo kỳ, không tạo nguồn số thứ hai.
- Kiểm thử/hồi quy: harness thêm Kế toán tổng hợp domain đợt 12 (số tuyệt đối); `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử tổng hợp FOOD+STORE 1+Shopee dữ liệu thật — chưa push/deploy.
- Rollback: khôi phục checkpoint đợt 12, xóa `backend/modules/ketoan-th/domain.js`; snapshot cũ giữ nguyên.

## Backend Roadmap đợt 13 Giám đốc (local, chưa push/deploy)

- Checkpoint: `/tmp/vitot-backend-dot13-checkpoint/` + `SHA256.txt`; check/build đợt 12 đạt trước sửa.
- `backend/modules/giamdoc/domain.js` (mới): `isAdminLike`, `isTrueAdmin`, `isDirectorUser`, `isDirector`, `daysInMonthOf`, `saleOverviewWeeks` trích nguyên văn. Giám đốc chốt vận hành/kinh doanh, Admin chốt hệ thống, Giám đốc không tự thành Admin; read-model/handler còn legacy.
- Kiểm thử/hồi quy: harness thêm Giám đốc domain đợt 13; `npm run check`/`build` ghi ở báo cáo đợt. Chưa kiểm thử 25 màn Giám đốc dữ liệu thật/PC/Mobile/Tablet — chưa push/deploy.
- Rollback: khôi phục checkpoint đợt 13, xóa `backend/modules/giamdoc/domain.js`.

## Đợt handler + bỏ thư mục 14 (24/12/2026, local chưa push)

Frontend đúng 13 thư mục bộ phận: 26 file thư mục phụ cũ dời nguyên văn
về Quản trị/MKT/Shopee `chuc-nang/`, xóa `quan-tri-mkt-shopee`, manifest
giữ thứ tự nạp, bundle bỏ comment đường dẫn không đổi sha256. Backend
13 module đều có `handlers.js`; trích wired thật 10 route (Admin 410 +
pos/metrics, HCNS pin-reset/options, Kho summary, Quản trị client-error,
Sale version/payload, Ship lag-sample telemetry, Vận đơn ships/ship-lag
đọc) tại đúng vị trí dispatch cũ; 6 module còn lại khai báo
LEGACY_ENDPOINTS, handler còn legacy. Ship/Vận đơn đóng băng luồng
claim/assign/confirm. Chi tiết/trạng thái từng module/rollback:
`docs/architecture/modular-monolith-handler-2026-12-24.md`.

## Ship/Vận đơn handler thật vào module (24/12/2026, June phê duyệt 21:30)

- 29 handler route trích nguyên văn từ legacy `api()` sang
  `backend/modules/ship/handlers.js` (19 route) và
  `backend/modules/vandon/handlers.js` (10 route), gồm pool/assign/
  vandon-confirm và orders/claim/unclaim/confirm/outcome; cộng route
  đọc/telemetry cũ đủ Ship 20 route, Vận đơn 12 route.
- Legacy chỉ còn dispatch tại đúng vị trí/thứ tự gate cũ, tiêm
  dependency; `FROZEN_LEGACY_ROUTES` rỗng, code handler cũ và
  `vandonAssignRollback108` trong legacy đã xóa (helper nằm trong
  module Vận đơn). Legacy 40.035 → 37.395 dòng.
- Giữ nguyên nghiệp vụ/API/database/giao diện/POS contract: hồ chung
  chỉ đơn không ghi chú nội bộ, chỉ POS Đã gửi hàng mới Đã nhận, chỉ
  Đã nhận ghi `partner_fee`, Ship lưu app/RAM/local không Neon.
- Checkpoint/rollback: `/tmp/vitot-ship-vandon-checkpoint/` + SHA256.txt.
- Kiểm thử: harness 27 PASS (39 route trích), check 541 file/13 bộ
  phận, build 200 lượt màn. Chưa push/deploy, chưa nghiệm thu máy thật.

## Tách toàn bộ handler legacy 11 module còn lại (24/12/2026, local chưa push)

- 255 handler route trong legacy `api()` trích nguyên văn sang
  `backend/modules/<module>/handlers.js` từng module một (checkpoint
  `/tmp/vitot-legacy11-checkpoint/` + SHA256.txt, check/build sau mỗi
  module): Admin 89, Kho 73, HCNS 36, Sale 24, Quản trị 15, MKT Ads 7,
  Thu ngân 4, Kế toán nội bộ 4, Giám đốc 2, Kế toán tổng hợp 1
  (cộng route đã trích trước: Admin 91, Kho 74, HCNS 37, Sale 26,
  Quản trị 16). Legacy `api()` còn 0 route chưa trích, chỉ dispatch
  tại đúng vị trí/thứ tự gate cũ, dependency tiêm từ legacy.
- HRM `hrmHandle/hrmHandleInner106` (1.690 dòng) chuyển vào HCNS
  handlers; root handler `handleAuth/handleSystemSettings/handleData/
  handleConnections` vào Admin, `handleWorkflow/handleActions/
  handleRuntimePolicy/handleAdminActivity` vào Quản trị,
  `handleSchedulePolicy` vào HCNS; 2 route Shopee schedule trích từ
  handleConnections sang Shopee handlers. Tổng registry 296 route.
- Legacy `backend/app-cu/server.js` 37.395 → 28.521 dòng, root
  `server.js` 9.059 → 6.523 dòng. Helper dùng chung (state, Neon/POS
  reader/writer, cache) còn ở legacy/root làm dependency tiêm —
  chưa gỡ `app-cu`, chưa xóa 305 đường dẫn cũ GitHub (công cụ
  push-files không xóa file).
- Giữ nguyên API/database/giao diện/chức năng, Ship/Vận đơn giữ
  nghiệp vụ. Không thêm polling/delta/query: dispatch chỉ tạo object
  deps nhỏ mỗi request, ước tính truyền Neon tăng 0 MB/ngày; chặn
  tải toàn bộ/đọc lặp/kéo chéo Neon giữ nguyên cơ chế delta/đệm cũ.
- Kiểm thử: harness 27 PASS (296 route, số route từng module),
  check 541 file/13 bộ phận, build 200 lượt màn, smoke local
  secondary version/healthz/root 200/404. Chưa push/deploy, chưa
  nghiệm thu PIN/ghi POS-Neon/máy thật PC/Mobile/Tablet.
- Rollback: khôi phục checkpoint `/tmp/vitot-legacy11-checkpoint/`
  (server.js, backend/, docs, tools), không migration dữ liệu.

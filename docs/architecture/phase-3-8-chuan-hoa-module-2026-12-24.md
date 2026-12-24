# Phase 3–8 — Chuẩn hóa module Vitot (local, chưa push/deploy)

Checkpoint trước: v2.221226.120 + sha256 887 file (lưu ngoài repo). Phạm vi đợt này chỉ metadata quản trị + validator độc lập; không đổi API, database, giao diện, chức năng; không chạm thư mục `quan-tri-mkt-shopee` (không đăng ký module 14).

## Phase 3 — Chuẩn hóa từng module một
13 module (Admin, Giám đốc, HCNS, Kế toán nội bộ, Kế toán tổng hợp, Kho, MKT Ads, Quản trị & Tối ưu, Sale, Ship, Shopee, Thu ngân, Vận đơn) cùng chuẩn: `giao-dien/` + `chuc-nang/` + `README.md` + `module.json` có trường `governance`. Kiểm thử: `npm run check` đạt 541 file/13 bộ phận. Rollback: gỡ trường `governance`.

## Phase 4 — Database ownership
Sale→Neon Sale; Kho→Neon Kho + Drive ảnh; HCNS/lịch/chấm công→Neon Nhân viên; Ship→app/RAM/local + POS nguồn gốc (Neon Ship cũ chỉ rollback); Vận đơn/Thu ngân/Kế toán đọc POS + dữ liệu Ship; Admin/Giám đốc/Quản trị đọc tổng hợp hr.*/ops.today; MKT đọc Inbox/POS; Shopee đọc POS Shopee. Không module nào ghi chéo dữ liệu module khác; không đổi schema/bảng/trường.

## Phase 5 — API communication
Giữ nguyên API hiện hữu qua backend dùng chung (`/api/kho`, `/api/sale`, `/api/ship-pos`, `/api/vandon`, `/api/hrm`, `/api/att`, `/api/settings`…), khai báo tiền tố API chủ quản trong `governance.phase5ApiCommunication` từng module. Không thêm/sửa/xóa endpoint.

## Phase 6 — Security đa chi nhánh/kho
Giữ nguyên PIN/phiên/quyền bộ phận hiện hữu; phạm vi chi nhánh/kho theo quyền tài khoản đã cấp, không mở quyền mới, không đổi khóa POS/secret. Thay đổi quyền thật phải June chốt riêng.

## Phase 7 — Reporting/integration
Báo cáo/đối soát chỉ đọc nguồn thuộc chủ sở hữu ở Phase 4; POS là nguồn gốc đơn/sản phẩm; không ghi ngược POS ngoài luồng Ship/Vận đơn đã chốt; không tích hợp mới.

## Phase 8 — Validation
`node tools/check-architecture.mjs` kiểm 13 module đủ README/giao-dien/chuc-nang/module.json/governance/dataKeys và thư mục phụ không thành module 14. Cộng `npm run check` + `npm run build` trước khi báo cáo. Validator độc lập, không nằm trong build/runtime.

## Rollback toàn đợt
Xóa `tools/check-architecture.mjs`, file tài liệu này và trường `governance` trong 13 `module.json` → về đúng v2.221226.120 local. Chưa push/deploy; June duyệt mới đẩy.

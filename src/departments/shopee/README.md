# SHOPEE — module pilot độc lập (chưa deploy Production)

Pilot tách module theo Architecture V1.2.2 / Giai đoạn 0
(`workspace/tai-cau-truc-vitot/giai-doan-0/07-de-xuat-pilot.md`).
Checkpoint rollback: v2.221226.120 (commit GitHub hiện hành) +
`workspace/tai-cau-truc-vitot/pilot-shopee/checkpoint-v120.sha256`.

## giao-dien/ — 10 file khai báo màn, mỗi màn một file
- `0155/0241-tong-quan-shopee.js` — Tổng quan, custom `spHome`.
- `0156/0242-don-shopee.js` — Đơn sàn, custom `spOrders`.
- `0157/0243-ban-giao-kho-san.js` — Bàn giao, custom `spBatches`.
- `0158/0244-hoan-huy-san.js` — Hoàn/hủy, custom `spReturns`.
- `0159/0245-doi-soat-san.js` — Đối soát, custom `spRecon`.

Nội dung file và thứ tự nạp trong `docs/source-manifest.json`
giữ nguyên byte-for-byte so v120; chỉ đổi thư mục `screens/`
thành `giao-dien/` theo mẫu Ship.

## chuc-nang/
Chưa di chuyển renderer 5 custom key ở pilot này: renderer hiện
nằm trong thư mục phụ `src/departments/quan-tri-mkt-shopee/`
(thư mục 14, ngoài phạm vi pilot — không chạm). Ánh xạ chủ sở
hữu ghi ở `module.json`; di chuyển renderer là đợt riêng cần
June duyệt vì chạm thư mục 14.

## Ngoài phạm vi pilot — không chạm
- 12 module còn lại, thư mục 14 `quan-tri-mkt-shopee`.
- API/backend dùng chung (`backend/app-cu/server.js`, gồm
  `/api/connections/shopee-schedule*` cập nhật thủ công).
- Database/Neon, khóa dữ liệu `pos.shopee`/`shopee.shop`.
- Giao diện, route, quyền, custom key: giữ nguyên.

## Điều kiện trước deploy
Railway phải đặt `VITOT_HOME_ROLE=secondary` (kiểm tra
24/12/2026: vẫn `unset`, ghi/nền bật) và June duyệt pilot.
Chưa push, chưa deploy Production.

# Checklist v2.221226.15 — Sửa sao chép Neon Kho lỗi column_name

## Lỗi thật 22/12/2026
- Kiểm kê: nguồn 5.715 dòng, đích 0. Bấm Xác nhận sao chép báo
  `Sao chép lỗi: column "column_name" does not exist`, đích vẫn 0 dòng.

## Nguyên nhân gốc
- Truy vấn lấy danh sách cột nguồn trong `migrateKhoRun` (mode copy,
  `backend/app-cu/server.js`) đọc từ `pg_attribute` nhưng chọn
  `SELECT column_name` — `pg_attribute` không có cột đó, cột tên là
  `attname`. `column_name` chỉ có trong `information_schema.columns`
  (truy vấn checksum dùng đúng nguồn này nên không lỗi).
- Lỗi nổ ở bảng đầu tiên có dữ liệu, sau khi DDL đã chạy, nên đích
  0 dòng và chép lại được (chặn chép chỉ khi đích đã có dòng).

## Đã sửa
- `SELECT a.attname AS column_name, format_type(...) AS type ...`
  giữ nguyên phần còn lại: ADD COLUMN IF NOT EXISTS cột thiếu,
  chép lô 500 dòng, đặt lại sequence, verify checksum/tổng tồn.
- Rà toàn bộ `column_name`/`pg_attribute` trong server.js +
  backend: các chỗ còn lại đều đúng nguồn.

## Kiểm chứng
- PGlite (Postgres thật WASM) tái hiện đúng lỗi cũ:
  `column "column_name" does not exist`.
- Harness `workspace/kiem-tra-vitot-vn-v2.221226.15/harness.js` chạy
  chính code migration trích từ server.js, 2 DB thật: nguồn 18 bảng
  seed 1.203 dòng (pos_stock_snapshot 1.200 thử lô 500, phiếu + dòng
  phiếu + kho, 1 cột thừa ngoài DDL), đích trống.
  - inventory: nguồn 1.203, đích 0.
  - copy: chép đủ 1.203, cột thừa được tạo ở đích.
  - verify: allOk, checksum 18 bảng khớp, tổng tồn khớp
    (posStockQty 1.080.900, posSellableQty 720.600, slipLineQty 2,5).
  - copy lần 2 bị chặn đúng vì đích đã có dòng.
- `npm run check` + build: xem báo cáo bàn giao.

## Chưa làm / chờ June
- Chưa push/deploy, chưa chép thật lại trên Neon.
- Sau deploy: Admin bấm Sao chép sang Neon Kho mới → Đối chiếu;
  app vẫn chạy Neon cũ, cắt chuyển ngoài khung 21:00–08:00.

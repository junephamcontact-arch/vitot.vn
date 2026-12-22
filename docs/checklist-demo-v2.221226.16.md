# Checklist v2.221226.16 — Sửa sao chép Neon Kho lỗi invalid input syntax for type json

## Lỗi thật 22/12/2026
- Kiểm kê: nguồn 5.721 dòng, đích 0. Sao chép báo
  `invalid input syntax for type json`, đích vẫn 0, thử lại 1 lần
  cùng lỗi.

## Nguyên nhân gốc
- `pg` đọc cột json/jsonb thành object/mảng JS. `migrateKhoRun`
  truyền nguyên giá trị đó vào INSERT đích: node-postgres
  (`prepareValue`) biến mảng JS thành literal mảng Postgres —
  `[]` → `{}`, `["a.jpg"]` → `{"a.jpg"}` — không phải JSON hợp lệ
  nên Postgres báo `invalid input syntax for type json`. Lô INSERT
  đầu tiên của `kho_slips` (cột `photos` jsonb) nổ, cả lô hủy,
  đích 0 dòng. Mảng rỗng còn lặng lẽ thành `{}` sai kiểu.
- Cùng họ lỗi: JSON `null` đọc thành JS `null` lẫn SQL NULL;
  date/timestamp đọc thành `Date` có thể lệch múi giờ khi ghi lại.
- Harness v2.221226.15 không bắt được vì FakePool đưa params thẳng
  vào PGlite, bỏ qua `prepareValue` của pg thật.

## Đã sửa (`backend/app-cu/server.js`, `migrateKhoRun` mode copy)
- Đọc cột nguồn kiểu json/jsonb/mảng/date/time/timestamp/interval
  dạng `::text` nguyên văn (JSON `null` giữ đúng, ngày/giờ không
  lệch múi giờ, phần tử mảng giữ nguyên).
- Chuyển giá trị theo kiểu cột **đích** (`migrateKhoParam`):
  json/jsonb stringify đúng + placeholder `::json`/`::jsonb`;
  cột mảng giữ mảng/literal mảng; null giữ null; Date → ISO;
  số/chuỗi/boolean/numeric/bigint giữ nguyên; text chứa JSON
  không parse, không đụng.
- Lỗi INSERT kèm tên bảng để lần sau biết bảng nào nổ.

## Kiểm chứng
- Tái hiện lỗi cũ bằng `prepareValue` thật của pg + PGlite:
  `prepareValue(['a.jpg'])` → `{"a.jpg"}` → đúng thông báo
  `invalid input syntax for type json`; `[]` → `{}` sai kiểu.
- Harness `workspace/kiem-tra-vitot-vn-v2.221226.16/harness.js`
  chạy chính code migration trích từ server.js, 2 DB PGlite thật,
  FakePool áp `prepareValue` thật của pg lên mọi param. Nguồn
  18 bảng seed 1.219 dòng đủ kiểu: json, jsonb (object/mảng/chuỗi/
  số/boolean/JSON null), text[], int[], date, timestamptz, text
  chứa JSON, numeric, boolean, SQL NULL, cột thừa ngoài DDL,
  pos_stock_snapshot 1.200 dòng thử lô 500.
  - inventory: nguồn 1.219, đích 0, đủ 18 bảng.
  - copy: chép đủ 1.219/1.219, 18/18 bảng có dòng.
  - verify: allOk, checksum 18 bảng khớp, tổng tồn khớp
    (posStockQty 1.080.900, posSellableQty 720.600, slipLineQty 2,5).
  - Đọc lại đích: photos/cot_json/cot_jsonb/cot_mang/text-JSON/
    numeric/boolean/null đúng từng giá trị, history cân đúng.
  - copy lần 2 bị chặn đúng vì đích đã có dòng.
- `npm run check` + build: xem báo cáo bàn giao.

## Chưa làm / chờ June
- Chưa push/deploy, chưa chép thật lại trên Neon.
- Sau deploy: Admin bấm Sao chép sang Neon Kho mới → Đối chiếu;
  app vẫn chạy Neon cũ, cắt chuyển ngoài khung 21:00–08:00.

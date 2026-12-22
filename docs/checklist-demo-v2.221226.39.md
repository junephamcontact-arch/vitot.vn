# Checklist v2.221226.39 — Tối ưu truyền Neon đợt panel 19:06 22/12/2026

## Panel 19:06 22/12/2026 (trước bản này)

- Kho-2 215,6MB / 7.107 truy vấn / 31KB, tốn nhất Kho 185,9MB.
- Nhân viên 83,6MB / 6.305, Nhân sự/Lịch 65,4MB.
- Sale 167,2MB / 31.612, Sale 164,1MB.
- Ship 356,8MB / 55.500, Nền/đồng bộ 177,1 + Ship/Vận đơn
  175,8MB, lỗi 188.

## Nguyên nhân gốc

- Ship nền: màn Vận đơn/Giám sát mở là kích đồng bộ orders
  khi dữ liệu cũ hơn 60 giây, mỗi lượt ghi lại toàn cửa sổ
  2 ngày (upsert stats + backfill lịch sử từng đơn) — chạy
  thực tế mỗi 1-3 phút thay vì 30 phút, gốc Nền/đồng bộ
  177,1MB.
- Delta SSE cụm cao điểm kéo lại endpoint full mỗi ~300ms,
  không min-gap theo scope; Giám sát Ship force bỏ TTL.
- Hồ Ship fresh gộp 4s, mỗi lượt ~4-16 query Neon Ship
  (outcome ×2, snapshot, ảnh, ghi snapshot history từng đơn
  mine, tra audit/ảnh từng thẻ) dù delta đã áp tại chỗ.
- Ghi qua app xóa đệm dataset /api/data, lượt tải kế kéo lại
  300 dòng/bảng priority của Neon đó.
- Sale sửa 1 báo cáo ghi lại toàn bảng từng dòng (hàng trăm
  query); vân tay Sale 30s, Kho 60s.
- Delta Kho kéo tồn phân trang 2 lần ở mọi màn; thông báo
  kéo toàn bảng + query cờ đã đọc mỗi poll; tab ẩn vẫn poll
  ví/hồ sơ/bảo mật.

## Bản sửa (không đổi nghiệp vụ/giao diện)

- Đồng bộ orders nền: mốc kích ở overview 60 giây → 10 phút
  (Giám sát vẫn đọc Neon ngay, số đối soát chậm tối đa 10
  phút); Sale lịch/OT/chương trình adopt vân tay sau ghi
  (trước thiếu, lượt đọc sau nạp lại cả 8 bảng); promos đệm
  60 giây dùng chung.
- Client: scope nặng (kho/sale/schedule/people/workflow/cod/
  ship-monitor) gộp tối thiểu 15-20s/lượt; cân/thông báo/
  chấm công giữ tức thì. Giám sát Ship bỏ force.
- Hồ Ship fresh gộp 12s (nút Làm mới tay vẫn ngay).
- Delta Kho: tồn 451 chỉ màn tồn/trang chủ/sổ Kho, đề xuất
  chỉ màn đề xuất/trang chủ.
- Server Ship: đệm tra sổ kết quả 10s, snapshot/ảnh 15s
  single-flight theo tập claim dùng chung 5 máy; ghi snapshot
  history chỉ khi thẻ đổi hoặc quá 10 phút; đệm âm tra
  audit/ảnh claim cũ.
- Dataset /api/data: ghi chỉ đánh dấu stale, trả đệm ngay,
  làm tươi nền gộp 180s/cổng (dataset tổng hợp chậm tối đa
  ~180s, màn nghiệp vụ vẫn tươi qua delta riêng).
- Sale: INSERT lô 100 dòng/query; vân tay Sale 120s, Kho 180s
  (ghi qua app vẫn tươi ngay).
- Thông báo: LIMIT 500, đệm cờ đã đọc 30s/người; tab ẩn dừng
  poll ví/hồ sơ/bảo mật; focus dedupe 30s; cache hồ sơ/bảo
  mật 60s.

## Kiểm chứng

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.39/harness.mjs`
  ALL PASS 17/17, mô hình trước/sau: hồ Ship fresh 6.300 →
  2.100 lượt/giờ cao điểm (7 máy), query Neon/lượt orders
  ~16 → ~0,6; Sale sửa 1 báo cáo ~271 → 4 query; dataset
  refresh tối đa 1 lượt/180s/cổng; đồng bộ orders nền tối
  đa ~6 lượt/giờ thay vì 20-60 lượt/giờ khi mở Giám sát.
- `npm run check` 527 file + `npm run build` đạt.

## Panel đo lại sau 1 giờ (June/Admin)

1. Sau khi bản lên, ghi mốc giờ + số panel lúc đó (MB/truy
   vấn/lỗi từng Neon, top feature).
2. Sau 1 giờ vận hành thường, bấm Cập nhật số đo, so nhịp
   MB/giờ + truy vấn/giờ từng Neon với nhịp trước bản
   (panel 19:06 chia số giờ vận hành trong ngày).
3. Mục tiêu: mỗi Neon dưới 100MB/ngày vận hành thường
   (~7,7MB/giờ trong khung 08:00-21:00).
4. Nghiệm thu máy thật: Ship giữ/hủy/xác nhận vẫn ngay,
   hồ hiện đơn mới trong ~12s, Kho cân/phiếu tươi, Sale
   báo cáo lưu xong hiện ngay, thông báo chuông đúng.

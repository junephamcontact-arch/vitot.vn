# Checklist v2.221226.40 — Cắt truyền toàn hệ thống + đo hoạt động 06:00–22:00

## Bối cảnh

- Panel 19:06 22/12/2026: Kho-2 215,6MB (Kho 185,9), Sale
  167,2MB, Ship 356,8MB, Nhân viên 83,6MB. v39 đã cắt đồng
  bộ orders nền 10 phút, hồ Ship fresh 12s, đệm outcome/
  snapshot, dataset stale 180s, Sale INSERT lô.
- June lệnh 20:36 22/12 tối ưu lại để đo ngày 23/12; 20:37
  bổ sung đo hoạt động nhân viên 06:00–22:00 hằng ngày từ
  23/12.

## Nguyên nhân gốc còn lại sau v39

- Server: shipClaimsRefresh đọc toàn ship_claims mỗi 2,5s;
  dataset canonical tự mở rộng HR common + refresh kéo rows
  kể cả không đổi; backfill Ship patch/upsert toàn cửa sổ
  2 ngày kể cả đơn không đổi, RETURNING *; bù SĐT hồ Ship
  tra lại kết quả âm mãi; deliveries DELETE+ghi lại 200
  dòng mỗi xác nhận; session activity UPDATE mỗi request;
  settings ghi cả khi không đổi; kick đồng bộ orders nền
  lọt ngoài khung 08:00–21:00.
- Client: delta Kho kéo inventory phân trang trùng hai
  loader ở mọi màn; hồ Ship fresh/poll cả tab ẩn, SSE Ship
  mở cho mọi bộ phận, lag-sample POST 30s; hook SSE khóa
  bộ phận không khóa màn + force bypass TTL; weigh/notifs/
  attendance không min-gap; pos-queue rỗng poll 15s vô hạn;
  dataset retry full 30s vô hạn kể cả tab ẩn/ngoài giờ;
  presence/runtime-policy chạy tab ẩn/ngoài giờ.

## Bản sửa (không đổi giao diện/nghiệp vụ/dữ liệu thật)

- Server: claims vân tay count+max+xmin, không đổi không
  kéo rows; canonical chỉ khóa đã xin, dataset vân tay
  từng bảng, timer kiểm khung; backfill hash từng đơn chỉ
  patch/upsert dòng đổi, SELECT lô, RETURNING id; cache
  SĐT theo đơn kể cả âm; deliveries ghi diff 1 dòng;
  session activity throttle 60s/người; settings hash;
  kick nền chỉ 08:00–21:00; outcome cache theo đơn.
- Client: Kho inventory/slips chỉ màn tồn/phiếu/lịch sử/
  trang chủ, loader tồn dùng chung, summary TTL; Ship tab
  ẩn dừng fresh/poll, SSE guard bộ phận, lag-sample 5
  phút; hook SSE khóa màn + bỏ force, min-gap 15s notifs/
  attendance, poll cân SSE sống Kho 60s/Sale 120s;
  pos-queue đệm rỗng 5 phút, lag Giám sát 5 phút, history
  theo nhu cầu; dataset retry giãn dần + hoãn ẩn/ngoài
  giờ + chỉ key thiếu; presence/policy/key/ví-bill giãn
  và dừng ẩn/ngoài giờ.
- Giữ ngay: Ship giữ/hủy/xác nhận ghi POS trực tiếp, Kho
  cân/chuông/phiếu, Sale phiếu/báo cáo — không qua nhịp
  nền nào bị giãn.

## Đo hoạt động 06:00–22:00 từ 23/12/2026

- Middleware gom RAM khóa giờ|bộ phận|nhân viên|màn|thao
  tác|thiết bị PC/Mobile|version, ok/fail, bucket thời
  lượng p50/p95, mã lỗi ngắn; đăng nhập/chấm công action
  riêng. Không PIN/Key/secret/nội dung khách/body, không
  chạm thô, đo sau response không làm chậm thao tác.
- Flush 60s trong khung 06:00–22:00 Asia/Bangkok, từ
  23/12/2026, upsert lô một bảng tổng hợp activity_hourly
  trên Neon Nhân viên. Ngoài khung không ghi nhận/flush.
- Admin Cài đặt → panel Hoạt động nhân viên: chọn ngày,
  bảng giờ/bộ phận/nhân viên/màn/thao tác/OK/Fail/p50/
  p95/lỗi, Xuất CSV. API GET /api/admin/activity?day= và
  /api/admin/activity/export.csv, chỉ Admin thật.
- Lỗi: chưa có hộp lỗi hệ thống sẵn (error_catalog là
  danh mục lỗi Sale) nên fail gom error_codes, panel/API
  hiện top lỗi — hộp lỗi riêng chờ June chốt nếu cần.

## Kiểm chứng

- Harness server `workspace/kiem-tra-vitot-vn-v2.221226.40/
  harness-server.mjs` ĐẠT: claims 4.000→160 rows/100
  refresh; dataset xin db.sale 6→1 khóa, không đổi kéo 0
  rows refresh sau; backfill ~6.000→~654 truy vấn; activity
  1.000 request→15 dòng flush, ngoài 06–22/trước 23/12
  ghi 0, không chứa PIN/body/Key.
- Harness client `harness-client.mjs` ĐẠT: mô hình cộng
  kịch bản 7.113→1.743 lượt/giờ (-75%).
- `npm run check` + `npm run build`: xem báo cáo bản.
- Chưa nghiệm thu máy thật/Neon thật; bảng activity_hourly
  tự tạo flush đầu tiên trong khung đo từ 23/12.

## Mốc đo ngày 23/12/2026 (June/Admin)

Bấm Cài đặt → Kết nối & đồng bộ → Cập nhật số đo, ghi MB/
truy vấn/lỗi/top từng Neon lúc: 08:00 (mốc đầu ngày),
12:00, 17:00, 21:00. So nhịp MB/giờ từng khoảng với mốc
100MB/ngày (~7,7MB/giờ khung 08:00–21:00). Cuối ngày mở
panel Hoạt động nhân viên xuất CSV phân tích giờ/bộ phận/
nhân viên/màn/thao tác/p95/lỗi.

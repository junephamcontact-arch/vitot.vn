# Tối ưu đường truyền 24/12/2026 (local, chưa push/deploy)

Khóa cứng giữ nguyên: không sửa logic/API/giao diện/dữ liệu Ship và Thu ngân.
Không tăng polling/delta. Checkpoint trước sửa:
`/tmp/vitot-transport-opt-checkpoint/source-before.tgz`
(sha256 48f985cd864c1aa7137bebd5c3d29d823e71b591a52fde1c0d6de570f5e7d463).
Rollback: giải nén checkpoint đè `server.js`, `backend/app-cu/server.js`
là về trạng thái trước đợt này; không migration, không chạm dữ liệu.

## Đã rà, giữ nguyên vì đã có cổng chặn

- Delta realtime một EventSource, gộp 300ms/scope, tab ẩn xếp hàng,
  SSE đứt poll dự phòng giãn 15s→120s đúng scope bộ phận/màn.
- Phiếu cân: realtime nối thì poll an toàn Kho 60s/Sale 120s/khác 180s,
  loa local 5s không gọi Neon/POS.
- Heartbeat online giãn 18s/30s theo realtime, chỉ RAM máy chủ.
- Giám sát Ship tick 5s nhưng đệm 20s/60s, history giãn 5 phút
  (không động vì khóa Ship).
- Backend nền: POS sync tick 60s single-flight + due-source RAM;
  conn-auto cổng khỏe kiểm lại 15 phút, lỗi backoff riêng;
  att sweep single-flight; archive/retention/bill-cleanup theo khung
  08:00–21:00; scope recheck 6 giờ.
- Bộ phận nào Neon đó, delta xmin/vân tay một truy vấn (v105),
  đệm dùng chung, chặn tải toàn bộ (v106). Không thấy đường kéo chéo
  Neon mới ngoài Admin/Kế toán đọc tổng hợp theo thiết kế.

## Đã sửa 3 điểm có bằng chứng

1. **Nén JSON tại root** (`server.js` `sendJson`): trước đây API legacy
   nén brotli/gzip ở hop nội bộ nhưng root parse JSON rồi gửi client
   không nén — mọi `/api/data`, `/api/workflow`, `/api/settings` và JSON
   proxy legacy đều thô. Nay payload > 1KB + client chấp nhận thì nén
   brotli chất lượng 4 (gzip mức 6 dự phòng), giữ nguyên
   `Cache-Control: no-store`, HEAD không thân, nội dung sau giải nén
   không đổi một byte.
   Đo thật: `/healthz` 1.079 → 516 byte (giảm 52%);
   `docs/source-manifest.json` 136,5KB → 13,1KB brotli (giảm 90%, 4ms);
   payload JSON 45KB → ~1,4–2,5KB trên mẫu lặp (mẫu thật giảm ít hơn).
   Ước tính thận trọng: JSON API lớn giảm 70–90% byte client↔Render,
   CPU nén 1–4ms/lượt payload chục–trăm KB, không đổi Neon/POS.
2. **Giãn flush metrics/activity 60s → 300s** (root + legacy metrics,
   root activity): khung 13 giờ tối đa 780 → 156 lượt flush/dept/lớp
   khi bucket liên tục có số. Panel đọc vẫn flush trước
   (`neonTransferReport` + `/api/internal/neon-flush`), báo cáo activity
   gộp bucket RAM, shutdown vẫn flush. Đánh đổi: sập máy đột ngột mất
   tối đa 5 phút số đo metrics/activity thay vì 1 phút (chỉ số đo,
   không phải dữ liệu vận hành).
3. **Chốt chặn ghi metrics Neon Ship ở root** như legacy đã có (v119
   Ship lưu app/RAM/local): root trước đây chưa chặn, bucket ship nếu
   phát sinh sẽ ghi vào Neon Ship. Nay bỏ qua dept ship khi flush.

## Ước tính MB/ngày từng Neon (chỉ phần thay đổi đợt này)

Giả định mỗi lượt flush INSERT lô wire ~0,5–2KB/dept tùy số feature,
bucket có số liên tục trong khung 13 giờ (trường hợp cao nhất):

| Neon | Trước | Sau | Tiết kiệm ước tính |
|---|---:|---:|---:|
| Sale | ≤780 lượt/lớp × 2 lớp | ≤156 lượt/lớp × 2 lớp | ~0,6–2,5 MB/ngày |
| Kho | ≤780 lượt/lớp × 2 lớp | ≤156 lượt/lớp × 2 lớp | ~0,6–2,5 MB/ngày |
| Ship | root có thể ghi metrics | 0 ghi metrics | về 0 phần metrics |
| Nhân viên | metrics 2 lớp + activity 1 lớp | giãn 5 lần cả ba | ~0,9–3,7 MB/ngày |

Ngày ít hoạt động bucket rỗng thì flush tự bỏ qua, tiết kiệm thực tế
nhỏ hơn trần trên. Nén JSON không đổi MB Neon, chỉ giảm byte
client↔Render và thời gian tải màn.

## Kiểm thử

- `npm run check`: đạt 541 file/13 bộ phận, harness backend 27 PASS.
- `npm run build`: đạt 200 lượt màn, 85 CSS + 456 JS.
- Smoke local secondary: `/api/version` v2.221226.120,
  `/healthz` Accept-Encoding br trả `Content-Encoding: br` 516 byte,
  giải nén JSON đúng version/status; không gọi Neon/POS thật.
- Chưa kiểm thử: máy thật PC/Mobile, đăng nhập PIN thật, panel Neon
  ngày vận hành thật sau deploy. Chưa push/deploy.

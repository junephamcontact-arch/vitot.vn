# Kế hoạch chuyển vitot.onrender.com sang bản gộp v1.201226.35

Nguyên tắc: **một repo `vitot.vn`, một service chạy cả giao diện demo +
backend app cũ nội bộ**; chuyển theo từng bước, mỗi bước quay lại được.
Không bước nào xóa dữ liệu/secret của service cũ.

## Trạng thái đích

- `vitot-vn.onrender.com`: giao diện demo + backend cũ tiến trình con
  nội bộ (không gọi `vitot.onrender.com`), ghi mở theo quyền backend cũ,
  lịch nền backend cũ **tắt** khi còn song song.
- `vitot.onrender.com`: giai đoạn đầu giữ nguyên repo/service cũ (lịch
  nền vẫn chạy ở đây); giai đoạn cuối đổi source sang repo `vitot.vn`
  (cùng bản gộp), bật lịch nền ở đúng một service.
- Rollback nhanh mọi lúc: đặt `VITOT_UPSTREAM=https://vitot.onrender.com`
  trên service bản gộp → auth/legacy quay về backend service cũ, không
  cần deploy lại code. Khóa ghi khẩn cấp: `VITOT_WRITES=0`.

## Bước 1 — Chuẩn bị env trên vitot-vn (trước deploy)

Sao chép từ service cũ `vitot` → service `vitot-vn` (Render Dashboard →
Environment), chỉ sao chép biến **đang có** trên service cũ, giữ nguyên
giá trị (đổi `STAFF_PIN_SECRET`/`SHIP_POS_KEY_SECRET`/`CONN_MANUAL_SECRET`
là PIN/key cũ mất hiệu lực):

- Bắt buộc: `DATABASE_URL`, `DATABASE_URL_SHIP`, `DATABASE_URL_KHO`,
  `DATABASE_URL_SALE`, `DATABASE_URL_NHAN_VIEN`,
  `GOOGLE_SERVICE_ACCOUNT_JSON`, `STAFF_PIN_SECRET`,
  `SHIP_POS_KEY_SECRET`, `CONN_MANUAL_SECRET`.
- Nếu service cũ có: `GOOGLE_OAUTH_CLIENT_ID/SECRET/REFRESH_TOKEN/
  REDIRECT_URI`, `SHEETS_DRY_RUN`, các `*_SHEET_ID`, `POS_MCP_URL`,
  `GEMINI_API_KEY`, `GEMINI_MODEL`.
- Lớp giao diện giữ như hiện tại trên vitot-vn: `VITOT_CONNECTION_SECRET`,
  `VITOT_CONNECTION_DATABASE_URL` (kho bền cổng kết nối).
- Đặt rõ: `VITOT_WRITES=1`, `VITOT_LEGACY_BACKGROUND=0`,
  `VITOT_BACKGROUND=1` (lịch Shopee 23:00 vẫn ở vitot-vn như hiện nay).
- **Không đặt `VITOT_UPSTREAM`** (đặt là quay về backend ngoài).
- Không tự nối lại POS đã gỡ ở lớp kết nối demo; POS backend cũ giữ
  env/settings cũ (key POS trong settings/Neon như trước).

## Bước 2 — Deploy vitot-vn trước, nghiệm thu song song

1. Đẩy code v35 lên GitHub `vitot.vn` → Render deploy `vitot-vn`
   (build `npm ci && npm run build`, health `/healthz`).
2. Kiểm `/healthz`: `version v1.201226.35`, `mergedBackend:true`,
   `writesEnabled:true`, `legacyMode:"internal"`, `legacyReady:true`,
   `legacyBackground:false`. `legacyReady:false` kéo dài >2 phút =
   dừng, xem log `[legacy]`, chưa cho nhân viên dùng.
3. Kiểm env đã ăn: đăng nhập PIN thật được và PIN mẫu trong mã
   backend cũ (fallback khi chưa có dữ liệu nhân sự) không vào được;
   vào được bằng PIN mẫu = thiếu env Neon/Google, dừng, chưa mở cho
   nhân viên.
4. Nghiệm thu PIN từng bộ phận theo `docs/checklist-demo-v35.md`
   (Admin/Giám đốc/Quản trị/HCNS/Sale/Kho/Vận đơn/Ship/Thu ngân/Kế toán/
   Kế toán TH/MKT/Shopee): đăng nhập đúng bộ phận, chỉ thấy màn của
   mình, thiết bị/vị trí đúng luật cũ.
5. Mở ghi thử an toàn: một thao tác ghi nhỏ, đảo ngược được, trên dữ
   liệu thật nhưng không ảnh hưởng vận hành (vd Admin sửa ghi chú nội
   bộ rồi sửa lại; Sale tạo phiếu cân thử rồi hủy theo quy trình) —
   kiểm kết quả hiện ở cả bản gộp và app cũ (cùng Neon/POS) khớp nhau.
6. Chạy song song tối thiểu 1 ngày vận hành đầy đủ (gồm lượt Shopee
   23:00): nhân viên dùng vitot-vn, service cũ vẫn chạy lịch nền +
   dự phòng đăng nhập.

**Tiêu chí dừng/quay lại ở bước 2:** đăng nhập PIN sai bộ phận/không
đăng nhập được hàng loạt; ghi lỗi hoặc ghi lệch so với app cũ; Kho/Ship
không thấy đơn; health `legacyReady:false` không tự hồi. Quay lại:
đặt `VITOT_UPSTREAM=https://vitot.onrender.com` (auth/legacy về backend
cũ ngay) hoặc cho nhân viên về `vitot.onrender.com`; dữ liệu đã ghi
nằm chung Neon/POS nên không mất.

## Bước 3 — Đổi source service vitot sang repo vitot.vn

Chỉ làm khi bước 2 đạt trọn 1 ngày + June chốt:

1. Chọn giờ thấp điểm (sau 22:00, tránh lượt Shopee 23:00). Thông báo
   nhân viên có thể phải đăng nhập lại.
2. Service `vitot`: đổi repo/branch sang `vitot.vn` (main), build
   `npm ci && npm run build`, start `npm start`, health `/healthz`.
   Env service vitot đã có sẵn Neon/Google/secret; bổ sung
   `VITOT_WRITES=1`, `VITOT_CONNECTION_SECRET` +
   `VITOT_CONNECTION_DATABASE_URL` (sao từ vitot-vn để cổng kết nối
   dùng chung), **không đặt `VITOT_UPSTREAM`**.
3. Lịch nền — bật ở **đúng một** service, tắt ở service còn lại:
   - Phương án A (vitot là chính): `vitot` đặt
     `VITOT_LEGACY_BACKGROUND=1` + `VITOT_BACKGROUND=1`;
     `vitot-vn` đặt cả hai `=0`.
   - Phương án B (vitot-vn là chính): ngược lại.
   Tuyệt đối không để hai service cùng `VITOT_LEGACY_BACKGROUND=1`
   (POS sync/archive/db4 auto/att sweep/bill cleanup chạy trùng) và
   không cùng `VITOT_BACKGROUND=1` (Shopee 23:00 chạy hai lượt).
   Timer đánh thức/keep-warm chỉnh theo service chính.
4. Deploy, kiểm `/healthz` hai service, đăng nhập thử Admin + 1 bộ
   phận vận hành (Kho hoặc Ship), kiểm log lịch nền chỉ chạy ở
   service chính.

**Rollback bước 3:** service `vitot` đổi source về repo cũ
(`quan-li-van-hanh-vitot`) + deploy lại; env giữ nguyên; lịch nền
service cũ tự chạy như trước (code cũ không có cổng
`VITOT_LEGACY_BACKGROUND`). Nếu đã bật lịch nền ở vitot bản gộp thì
tắt ở vitot-vn trước khi rollback để không trùng. Dữ liệu chung
Neon/POS/Sheets nên không cần khôi phục dữ liệu.

## Bước 4 — Giữ dự phòng và đóng chuyển đổi

- Giữ service/repo cũ nguyên trạng tối thiểu **7 ngày vận hành** sau
  bước 3 (không xóa env/secret, không xóa repo cũ). Trong 7 ngày:
  theo dõi log `[legacy]`, lượt Shopee 23:00, đối soát COD/Kho hằng
  ngày khớp như trước chuyển.
- Sau 7 ngày ổn định + June chốt: mới cân nhắc tắt service dự phòng
  hoặc giữ làm staging. Secret chỉ thu hồi/đổi khi June chốt riêng.
- Tiêu chí dừng hẳn chuyển đổi (quay về bước 2 song song): lỗi ghi
  lặp lại, lịch nền trùng/thiếu lượt, Neon truyền tăng bất thường,
  nhân viên không đăng nhập được trên thiết bị thật.

## Ghi chú kỹ thuật

- Backend cũ là tiến trình con 127.0.0.1, cổng tự lấy trống
  (`VITOT_LEGACY_PORT` cố định khi cần); con chết → log `[legacy]`,
  health `legacyReady:false`, tự spawn lại giãn cách tối đa 30 giây,
  giao diện không treo.
- `pg` nằm ở root `package.json`; backend con resolve từ root
  `node_modules`. Render Free ngủ khi không dùng: keep-warm/wake
  timer phải trỏ service chính như hiện tại.
- Token phiên giữ phía server, cookie `HttpOnly` như trước; đổi
  service không đổi PIN/thiết bị/vị trí (backend cũ quyết định).

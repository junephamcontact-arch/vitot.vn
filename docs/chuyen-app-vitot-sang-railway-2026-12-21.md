# Chuyển app Vitot sang Railway miễn phí

Ngày: 21/12/2026. Lý do: Render tạm ngưng cả workspace, hai địa chỉ trả 503 Service Suspended.

## Nguyên tắc
- Dữ liệu vẫn ở 4 Neon và Google Drive, không chuyển dữ liệu.
- Chỉ chạy 1 service Railway duy nhất, không chạy trùng lịch nền với Render.
- Secret chỉ nhập thẳng vào Railway Variables, không gửi qua chat/GitHub.
- Khi Railway chạy ổn, tắt giữ ấm Render và không mở lại hai service Render cùng lúc.

## June làm trên Railway
1. Vào railway.com, đăng nhập bằng GitHub của June.
2. New Project → Deploy from GitHub repo → chọn `junephamcontact-arch/vitot.vn`, nhánh `main`.
3. Vào service vừa tạo → Variables → Raw Editor, dán toàn bộ biến môi trường chép từ Render service `vitot` sang. Tối thiểu phải có:
   - NODE_ENV=production, HOST=0.0.0.0, VITOT_WRITES=1
   - VITOT_LEGACY_BACKGROUND=1, VITOT_BACKGROUND=1
   - DATABASE_URL, DATABASE_URL_SALE, DATABASE_URL_KHO, DATABASE_URL_SHIP, DATABASE_URL_NHAN_VIEN
   - GOOGLE_SERVICE_ACCOUNT_JSON, GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, GOOGLE_OAUTH_REFRESH_TOKEN
   - GEMINI_API_KEY
   - STAFF_PIN_SECRET, SHIP_POS_KEY_SECRET, CONN_MANUAL_SECRET, VITOT_CONNECTION_SECRET, VITOT_CONNECTION_DATABASE_URL nếu Render đang có
   - Các biến còn lại Render đang có thì chép hết, trừ PORT và VITOT_UPSTREAM.
4. Settings → Networking → Generate Domain để lấy địa chỉ `*.up.railway.app`.
5. Deploy, chờ healthcheck /healthz xanh, gửi địa chỉ Railway cho trợ lý kiểm tra version và 4 Neon.

## Lưu ý gói miễn phí
- Railway Free cho 5 USD tài nguyên mỗi tháng, không cần thẻ.
- Không ai dùng 5–10 phút service ngủ, người đầu tiên mở lại chờ thức dậy.
- Dùng hết 5 USD trong tháng service dừng tới chu kỳ sau; theo dõi Usage trong Railway.
- Oracle Always Free vẫn là đích lâu dài khi tài khoản được gỡ.

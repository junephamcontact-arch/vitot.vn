# Vitot — app mới v1.191226.21

**Phiên bản hiện tại: `v1.191226.21`** — hiện ở màn đăng nhập, sidebar/header mobile và tài liệu này.

Quy tắc tăng phiên bản app mới: dạng `v<phiên bản chính>.<DDMMYY>.<số thứ tự 1–99>`. Mỗi bản phát hành tăng số cuối; sau `v1.191226.99` bản kế tiếp là `v2.191226.1` (tăng phiên bản chính, số cuối về 1; đoạn ngày là ngày phát hành). Nguồn version duy nhất phía trình duyệt: `src/config/app-config.js` (`VITOT_APP_VERSION`).

Bản tách nguyên trạng giao diện demo June gửi thành mã nguồn từng màn, giữ thứ tự CSS/JS gốc để không đổi diện mạo bên trong. Thanh demo trên cùng đã bỏ: mở app là đăng nhập PIN thật, bộ phận lấy từ tài khoản, route từng màn `/<bộ-phận>/<màn>`, không chuyển bộ phận tự do. Toàn bộ số liệu/tên/đơn/biểu đồ snapshot demo đã bỏ: mọi màn ở trạng thái trống “Chưa kết nối dữ liệu” cho tới khi June chốt điểm kết nối dữ liệu từng màn.

## Cây thư mục

```text
index.html                         Khung trang; build nạp bundle CSS/JS
server.js                          Node Web Service: dist/ + /api/auth/* proxy đăng nhập app cũ, health /healthz
assets/
  brand/                           Logo, favicon (lưu .png.b64 text)
  images/                          Ảnh hero/rau củ (lưu .jpg.b64 text)
src/
  config/app-config.js             Cấu hình công khai, không chứa secret
  styles/
    base/ layout/ components/      Nền tảng, bố cục, thành phần dùng chung
    departments/ screens/          Kiểu dáng theo bộ phận/màn
    responsive/                    PC, tablet, mobile
  app/
    data/ navigation/ events/      Dữ liệu demo, điều hướng, sự kiện
    view-state/ layers/            Trạng thái màn, lớp cập nhật về sau
  common/                          Lịch/chấm công/đơn từ, cây vận hành, tùy chỉnh
  components/                      Bảng, biểu mẫu, hộp thoại, chọn sản phẩm
  departments/
    admin/ giam-doc/ sale/ kho/ van-don/ ship/
    hcns/ ke-toan-noi-bo/ ke-toan-tong-hop/ thu-ngan/
    quan-tri-toi-uu/ mkt-ads/ shopee/
      screens/                     Mỗi màn một file định nghĩa
      logic/                       Xử lí riêng của bộ phận
tools/
  build-static.mjs                 Ghép source đúng thứ tự thành dist/ cho server
  check-source.mjs                 Kiểm tra file tham chiếu và cú pháp JS
docs/
  screens.md                       Danh mục 122 màn định nghĩa tĩnh
  source-manifest.json             Thứ tự nạp và nguồn gốc từng file
render.yaml                        Render Node Web Service (free)
```

Số ở đầu tên file CSS/JS là **thứ tự nạp bắt buộc**. Demo gốc có nhiều lớp cập nhật ghi đè màn/hàm cũ; không sắp xếp lại, gộp hoặc xóa file trùng tên nếu chưa đối chiếu giao diện và hành vi.

## Chạy local

```bash
npm run check
npm run serve
# Mở http://localhost:4173
```

Không cần cài package. `npm run serve` build rồi chạy `server.js` tại cổng `PORT` (mặc định 4173), giống Render Web Service.

## Build

```bash
npm run build
```

Kết quả nằm ở `dist/` gồm `index.html`, `assets/` (gồm `app.css`, `app.js`).

Ảnh trong source lưu dạng `.b64` (text UTF-8) để đẩy GitHub bằng push-files; `npm run build` tự giải mã về đúng đường dẫn ảnh gốc trong `dist/assets/` (vd `assets/brand/favicon.png.b64` → `dist/assets/brand/favicon.png`). Không sửa tay file `.b64`.

## Đưa lên Render

1. Đẩy toàn bộ thư mục này lên GitHub `vitot.vn`, nhánh `main`.
2. Render Dashboard → **New → Blueprint** → chọn repo `vitot.vn`.
3. Render đọc `render.yaml`: **Web Service**, runtime Node, gói Free, build `npm run build`, start `npm start`, health check `/healthz`.
4. Kiểm tra bản deploy PC/mobile trước khi gắn tên miền.

Nếu tạo thủ công: **New → Web Service** → chọn repo `vitot.vn`, Runtime **Node**, Branch `main`, Build Command `npm run build`, Start Command `npm start`, gói **Free**. Render tự cấp biến `PORT`; server nghe `0.0.0.0:$PORT`.

## Đăng nhập thật và phân quyền

- `server.js` proxy PIN tới app đang dùng (`VITOT_UPSTREAM`, mặc định `https://vitot.onrender.com`): PIN, thiết bị, IP, khóa dò PIN, PIN tạm, cổng vị trí và phiên 30 phút không dùng đều theo luật app cũ.
- Token app cũ chỉ giữ phía server; trình duyệt nhận cookie phiên `HttpOnly`. Đăng nhập ở đây thay phiên cũ của cùng tài khoản như đăng nhập app cũ (một tài khoản một phiên, thiết bị chính tự gắn lại khi đúng PIN).
- Bộ phận giao diện lấy từ tài khoản: Admin/Giám đốc/HCNS/Quản trị & Tối ưu/Kế toán tổng hợp/Kế toán nội bộ/MKT Ads/Sale/Shopee/Kho/Vận đơn/Ship/Thu ngân. Không có thanh chuyển bộ phận; route màn bộ phận khác bị kéo về màn của bộ phận mình.
- Quên PIN, đổi PIN, đăng xuất và cổng vị trí (khi Admin bật) là thật qua `/api/auth/*`.

## Cổng kết nối Admin tự thêm

- Màn **Cài đặt → 04 Kết nối & đồng bộ**: form chính chỉ có tên nền tảng (không bắt buộc), API Key ẩn, nút **Quét shop** và **Kết nối**. App tự nhận nền tảng/địa chỉ/cách gửi khóa (Pancake POS qua MCP `X-Api-Key`; chuỗi PostgreSQL/Neon tự nhận từ khóa), quét shop rồi Admin tick chọn. Các trường loại/mục đích/bộ phận/địa chỉ/cách gửi khóa/ghi chú nằm trong **Nâng cao** khi cần. Giám đốc chỉ xem tổng quan.
- API Key chỉ gửi lên server một lần, lưu mã hóa AES-256-GCM phía server (`data/connections.enc.json` hoặc `VITOT_CONNECTION_STORE`), không trả lại trình duyệt và không hiện lại khi sửa (để trống = giữ khóa cũ).
- **Kiểm tra đọc thử** chạy từ server: API HTTPS đọc thử bằng GET kèm khóa theo cách gửi đã chọn; Neon/PostgreSQL kiểm tra nối được tới máy chủ dữ liệu. Danh sách hiện trạng thái Đang chạy/Lỗi kết nối/Chưa kiểm tra/Đã tắt, bật/tắt, sửa, xóa có xác nhận và nhật ký.
- **API Key nhiều shop/tài khoản (v1.191226.4):** sau khi Admin nhập xong khóa, app tự quét danh sách khóa có quyền (Pancake POS qua MCP `pos_shop list`; API HTTPS/Pancake Inbox qua endpoint danh sách Admin nhập) và hiện ô tick chọn nhiều. App **không tự chọn tất cả**: chưa tick thì trạng thái Chờ chọn shop và chưa đồng bộ mục nào; chỉ shop/tài khoản đã tick mới được đồng bộ. Bỏ tick là ngắt đồng bộ, Admin chọn giữ dữ liệu cũ (mặc định) hoặc xóa dữ liệu đã đồng bộ của mục bỏ chọn. Server kiểm tra lại quyền định kỳ (`VITOT_SCOPE_RECHECK_MS`, mặc định 6 giờ): shop mới hiện chưa tick, shop đã chọn mà mất quyền bị đánh dấu Mất quyền và ngừng đồng bộ, không tự xóa dữ liệu cũ.
- Đặt `VITOT_CONNECTION_SECRET` trên Render. Render Free không có đĩa bền: kho file có thể mất khi redeploy, cần đĩa bền/kho lưu ngoài để giữ cổng lâu dài.

## Kết nối dữ liệu thật sau này

- Chỉ đặt URL công khai trong `src/config/app-config.js`.
- Không đặt khóa Pancake POS, Neon, token hoặc secret trong mã trình duyệt/GitHub.
- Nối từng màn trong `src/departments/<bộ-phận>/screens/` bằng dữ liệu API, giữ nguyên component/CSS; màn đã nối thì gỡ khỏi lớp trống `src/app/data/0385-trang-thai-trong-chua-ket-noi.js`.
- June kiểm tra dữ liệu từng màn rồi mới chốt điểm kết nối; hiện tại mọi màn trống, chưa kết nối dữ liệu.

- **Màn hình đang tải (v1.191226.5):** thiết kế nguyên từ demo `giao-dien-admin-vitot-xem-truoc` (nền mint, logo Vitot, rau củ nền dưới, thẻ trắng, thanh tiến trình + % + 3 bước). Hiện khi mở app tới khi màn đăng nhập/app sẵn sàng; khi `healthz` báo version khác bản đang chạy thì hiện “Đang cập nhật bản mới…” rồi tự tải lại đúng 1 lần (chống lặp bằng sessionStorage); mất mạng/máy chủ lỗi khi đang dùng thì hiện “Đang kết nối lại…”, tự kiểm tra lại mỗi 5 giây, nối được tự đóng, có nút Thử kết nối lại và Esc để đóng. Kiểm tra bản mới mỗi 5 phút + khi quay lại tab/focus/có mạng. Chỉ lớp phủ trạng thái, không đổi chức năng/dữ liệu/phân quyền.

- v1.191226.5 (19/12/2026): màn hình loading Vitot khi mở app/cập nhật bản mới/mất kết nối lại; sửa lỗi HTTP 400 khi tick shop Pancake POS (kiểm tra/đồng bộ qua MCP `pos_order` + `pos_product`, `shop_id` số nguyên, chỉ shop đã tick, trạng thái Đang chạy khi đọc được); Kết nối & đồng bộ PC nằm ngang (thông tin trái, trạng thái hàng đầu, lưới shop ngang, nút cùng hàng), Mobile dọc.

- **Cập nhật Shopee hằng ngày (v1.191226.7):** trong Kết nối & đồng bộ, mặc định tự cập nhật **23:00 Asia/Bangkok**, Admin sửa giờ/bật tắt, nút **Cập nhật ngay**. Chỉ shop Shopee Admin đã tick ở cổng Pancake POS đang bật mới cập nhật, không tự chọn thêm shop; chống chạy trùng, ghi lần chạy/kết quả/lỗi vào lịch sử + nhật ký. Máy chủ ngủ qua giờ hẹn thì chạy bù một lượt khi thức dậy.
- **Màn trống giữ khung (v1.191226.7):** Đăng kí lịch chưa kết nối vẫn hiện lịch tháng đủ thứ/ngày + ô chọn tháng, lịch tuần đủ 7 ngày + ô chọn tuần + lọc bộ phận; nhãn “Chưa kết nối dữ liệu” nhỏ, không che lịch. Rà toàn bộ màn trống: bảng giữ đầu cột + dòng khung, biểu đồ giữ khung vùng vẽ, lịch giữ ô ngày; chỉ số liệu/tên/đơn demo bị bỏ.
- **Chọn nền tảng, mỗi API một form riêng (v1.191226.7):** Thêm kết nối chọn Pancake POS (API Key → quét shop tick), Pancake Inbox (Page ID + Access Token → trang), Neon (chuỗi kết nối → quét database/schema/bảng tick; bản .10 đọc/ghi theo quyền khóa), Google Sheets (link + tên tab; có API Key Google quét đủ tab), Google Drive (link thư mục; có API Key quét file/thư mục con), Shopee (Shop ID + Partner ID/Key + Access Token, ký HMAC kiểm tra shop), Khác (địa chỉ API + cách gửi khóa/header). Chỉ mục đã tick mới đồng bộ.
- **Loading cập nhật mọi deploy (v1.191226.7):** kiểm tra bản mới mỗi 30 giây + khi quay lại tab/focus/có mạng; có bản mới hiện **Đang cập nhật bản cũ → bản mới**, lưu thao tác đang làm (màn, cuộn, ô nhập/lọc/tick chọn — không lưu PIN/mật khẩu/API Key) rồi tải lại 1 lần; mở lại khôi phục thao tác và báo **Đã cập nhật bản cũ → bản mới**.
- **Nhận diện shop Shopee (v1.191226.8):** shop đã tick nhận diện theo mã (kể cả dạng chuỗi) hoặc tên chứa Shopee; lưu kèm tên shop đã tick, panel **Cập nhật shop hằng ngày** áp cho mọi shop đã tick (Shopee chỉ là một trường hợp, shop mới tick tự hiện dữ liệu không cần sửa code), hiện tên + ID + số đơn/sản phẩm đọc được từng shop; chưa khớp thì app tự quét lại quyền một lượt trước khi báo lỗi.

- **Lớp dữ liệu trung tâm (v1.191226.9):** mỗi cổng kết nối đăng ký provider phía server (`DATA_PROVIDERS`), mỗi màn khai báo khóa dữ liệu chuẩn (`SCREEN_KEYS`, ánh xạ đầy đủ ở `docs/anh-xa-du-lieu.md`: 55/122 màn tĩnh đã có nguồn, 67 màn chưa có nguồn giữ trống Chưa kết nối). Kết nối/tick shop POS, tất cả bảng Neon, tab Sheets… là số thật tự đổ vào dashboard và mọi màn dùng khóa đó, kèm nhãn nguồn + giờ cập nhật; bỏ tick là rút số. POS chỉ kéo cửa sổ hôm nay Asia/Bangkok, doanh thu trường `total_price` từ trạng thái Đã xác nhận, tổng hợp server, đệm 3 phút. Nút **Cập nhật ngay** hiện kết quả/lỗi đích danh từng shop ngay trên panel.

- **Neon full quyền theo khóa + form 2 trường + loading từng nguồn (v1.191226.10):** bỏ giới hạn chỉ đọc Neon — đọc/ghi/thêm/sửa/xóa dòng bảng theo đúng quyền chuỗi kết nối Admin gắn (khóa chỉ đọc thì database từ chối ghi và lỗi hiện đích danh); xóa dòng xác nhận 2 bước, nhật ký thao tác không chứa chuỗi kết nối, chỉ Admin ghi. Form kết nối chính chỉ 2 trường tên + API Key/chuỗi kết nối cho Pancake POS/Inbox (`PageID|token`), Neon, Shopee (`PartnerID|PartnerKey|ShopID|AccessToken`), Khác (`https://địa-chỉ|APIKey`); Sheets/Drive giữ link bản chất + khóa tùy chọn. Kết nối thành công dữ liệu tự đổ màn liên quan qua lớp dữ liệu trung tâm. Mọi luồng kết nối/quét/lấy/cập nhật/làm mới hiện màn chờ loading Vitot với bước hiện tại từng nguồn, lỗi rõ + nút Thử lại, xong ở lại màn đang thao tác.

- **Neon tất cả bảng, bỏ tick chọn (v1.191226.11):** form Neon chỉ tên + chuỗi kết nối + **Kết nối**; app kết nối **tất cả database/schema/bảng** chuỗi kết nối chạm tới được, không giao diện/logic chọn bảng, full quyền đọc/ghi/thêm/sửa/xóa theo khóa (chỉ Admin ghi, xóa xác nhận, nhật ký). Quét lại mỗi lần mở màn Kết nối/làm mới/lấy dữ liệu: bảng thêm sau tự vào danh sách thẻ cổng + lớp dữ liệu `db.tables` đổ màn liên quan, CRUD được ngay không tick lại; cổng Neon cũ từng tick một phần tự chuyển sang tất cả bảng. Loading Vitot khi quét/lấy dữ liệu.
- **Màn Kết nối gọn (v1.191226.13):** ngoài Pancake POS giữ lưới tick shop, mọi cổng khác chỉ hiện tên, nền tảng, trạng thái Kết nối thành công/Lỗi/Chưa kiểm tra/Đã tắt, kiểm tra gần nhất và nút Kiểm tra/Sửa/Bật tắt/Xóa. Ẩn danh sách bảng/tab/file, mục đích, bộ phận, địa chỉ, cách gửi khóa; bỏ Nhật ký và lịch sử cập nhật khỏi giao diện. Backend giữ nguyên kết nối tất cả bảng/full quyền/lớp dữ liệu.

- **Dữ liệu sẵn có tự đổ màn (v1.191226.13):** Neon Nhân Viên tự cấp nhân sự/chấm công/thông báo/nhắc việc/lỗi vào Admin/HCNS và màn bộ phận liên quan, không hiện PIN/mật khẩu/hash/token; POS shop VITOT SHOPEE đã tick tự cấp đơn/doanh thu/trạng thái/sản phẩm vào màn Shopee và tách shop trên dashboard. Ánh xạ 82/122 màn, 40 màn chưa nguồn giữ trống.
- **Thu gọn chọn shop POS (v1.191226.13):** thẻ Pancake POS mặc định đóng danh sách shop, chỉ hiện shop đang đồng bộ + nút Mở chọn shop; mở để tick, lưu xong tự thu gọn, nhớ trạng thái trong phiên.

- **Nút X màn chờ (v1.191226.14):** thẻ loading Vitot có nút X ở góc trên phải ở mọi trạng thái đang tải/cập nhật/kết nối/quét/lấy dữ liệu/lỗi; bấm X hoặc Esc đóng ngay, quay lại đúng màn đang thao tác, tác vụ nền không tự mở lại màn chờ; nút Thử lại khi lỗi giữ nguyên.
- **Nhiều cổng Neon + đo hệ thống (v1.191226.17):** 4 cổng Neon Sale/Kho/Ship/Nhân viên cùng lúc phân biệt theo tên cổng (trùng tên tự thêm số), mỗi cổng tự nhận tất cả bảng, dữ liệu tách khóa `db.sale`/`db.kho`/`db.ship`/`db.nhanvien` đổ đúng màn bộ phận, HR chỉ từ cổng Nhân viên, mọi dòng gắn tên cổng không lẫn. Các cổng lấy song song, chỉ kéo khóa màn đang mở, đếm bảng 1 truy vấn/database, đệm client + server 15 phút, không tự làm mới nền (nút Làm mới mới kéo tươi/quét bảng mới). Nhãn nguồn trên màn hiện ms + lượt gọi API + KB + đệm từng cổng và tổng.
- **Cài đặt hệ thống có dữ liệu thật (v1.191226.17):** 01 Tài khoản & tổ chức nhận danh sách nhân sự/bộ phận/vai trò/trạng thái từ Neon Nhân Viên kèm tìm kiếm + lọc bộ phận; 02 Vai trò & phân quyền, 03 Bảo mật (không đọc sessions/token), 05 Cấu hình nghiệp vụ, 06 Dữ liệu & sao lưu, 07 Nhật ký & giám sát nối nguồn sẵn có; 04 Kết nối giữ màn cổng thật; 08 Giao diện + Cài đặt cá nhân giữ khung chức năng, bỏ hộp Cần chú ý/trống che màn khi đã có dữ liệu hoặc chưa nguồn.
- **Đúng form mẫu + đo hôm nay (v1.191226.17):** bỏ danh sách bảng Neon thô khỏi mọi màn; số thật vào đúng ô KPI/bảng/biểu đồ/panel mẫu từng màn, thiếu trường giữ — kèm lý do; Admin Tổng quan/Cài đặt dữ liệu có panel Hoạt động hệ thống hôm nay (POS theo shop, workflow theo bộ phận, chấm công, Shopee gần nhất, đo từng nguồn, lỗi hôm nay).
- **Thân màn chi tiết không trống oan (v1.191226.19):** màn con Cài đặt dùng đầu `.set-head` nên lớp trống từng xóa sạch thân panel, bấm vào Tài khoản & tổ chức trống trơn dù huy hiệu ngoài đủ số và dữ liệu đã về. Nay giữ khung cấu hình `.set-panel`, điền dữ liệu trước khi dọn hộp trống, và bảo đảm thân màn chi tiết hiện dữ liệu thật đúng nhóm (nhân sự tìm/lọc ở 01, vai trò ở 02, chấm công ở 03, đơn/chấm công ở 05, thông báo/nhắc việc/lỗi ở 07).
- **Giảm gọi nguồn + đối chiếu app cũ (v1.191226.19):** June đã gỡ cổng POS, app không tự kết nối lại, màn phụ thuộc POS hiện Chưa kết nối POS trung tính. Bỏ tự làm mới 10 giây/2 phút, đệm 15 phút, chỉ lấy khi mở màn hoặc bấm Làm mới, đứng yên một màn 0 lượt gọi sau lượt đầu. Đối chiếu app cũ → app mới đạt/thiếu ở `docs/doi-chieu-app-cu.md`.

- **HCNS chuẩn demo (v1.191226.20):** Nhân sự/Lương-Thưởng-Phạt 13 cột/Nghỉ phép/Hợp đồng hồ sơ/Chấm công/Lịch/Hình thức mặc định dùng dữ liệu Neon + workflow/settings lưu database, đúng bảng/cột demo, không panel thô; checklist toàn hệ thống ở `docs/checklist-demo-v20.md`.
- **Chống màn trắng toàn hệ thống (v1.191226.21):** sửa gốc chồng lớp async/cache độc/ACL lệch/timer mất lượt trước auth; ánh xạ khóa theo quy tắc mọi màn menu, dataset thiếu nguồn hiện khung form mẫu + trạng thái + Thử lại, lớp cuối 0392 bảo đảm không màn trắng oan. Checklist: `docs/checklist-demo-v21.md`.

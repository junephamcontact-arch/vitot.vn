# Kiểm tra — app mới v1.191226.22

Phiên bản hiện tại `v1.191226.22`; sau `v1.191226.99` là `v2.191226.1`.

# Kiểm tra đối chiếu demo gốc

- `npm run check`: 434 file nguồn, không thiếu, JS đúng cú pháp.
- `npm run build`: 49 file CSS + 384 file JS ghép đúng thứ tự thành `dist/assets/app.css` và `dist/assets/app.js`.
- Chromium headless PC 1440×900 và Mobile 390×844: ảnh chụp bản gốc và bản build trùng SHA-256 từng cặp (PC `a22607a6767bc42ca0fb080cbcf1b632b0d5892431231b91cc9b613a05bf36bb`, Mobile `e9164307e234248cf68d35ef67d51ea380afee498b5cb562b7719405c14f4d43`); file ảnh chụp không đưa vào repo (binary), chỉ giữ hash đối chiếu.
- Ảnh assets lưu `.b64` text trong source, build giải mã vào `dist/assets/` đúng đường dẫn gốc; SHA-256 ảnh sau giải mã: favicon `fdc82abd76fc0686151084e5dd62b8720ccac06e4b1294e0c23eda5df5dfb1de`, logo `ce3c7f8ee0c9d6ee1a51763937496e442f3f12d62718c1b3ed3304c52cb50f50`, hero `2bacd70e29b7f6e2cd4c6aa46b04792b0390c2df491b40ebd87f8f22ff30e4e8`.
- Runtime: 13 bộ phận, 283 khóa màn ở cả bản gốc và bản build; không lỗi trang.
- Đã mở trang chủ 13 bộ phận và 12 màn đại diện Admin/Sale/Kho/Vận đơn/Ship/HCNS/Kế toán/Kế toán tổng hợp/Thu ngân/Quản trị/MKT/Shopee; tiêu đề và độ dài nội dung khớp bản gốc.
- Sau chuyển ảnh assets sang `.b64`: `npm run check` + `npm run build` đạt; ảnh giải mã trong `dist/assets/` trùng SHA-256 ảnh gốc (hash ở trên); chụp lại Chromium headless PC 1440×900 (`a22607a6…`) và Mobile 390×844 (`97b48dbd…`) từ `dist/` trùng SHA-256 từng cặp với chụp trực tiếp file demo gốc cùng cách. Toàn bộ source ngoài `dist/` là text UTF-8, không còn file binary.

## Bỏ thanh demo, đăng nhập thật, phân quyền, route (19/12/2026)

- Gỡ `.toolbar` (chuyển bộ phận/PC–Mobile/Đăng nhập/Khóa vị trí/Tối); PC/Mobile theo bề rộng thật, giao diện sáng, khung toàn màn hình, bên trong giữ component demo.
- `server.js` thêm `/api/auth/*` proxy app đang dùng (`VITOT_UPSTREAM`): login/me/logout/activity/change-pin/pin-reset/loc-verify; token app cũ chỉ phía server, cookie phiên HttpOnly; bộ phận lạ bị từ chối.
- Route `/<bộ-phận>/<màn>`; deep link màn bộ phận khác kéo về màn bộ phận tài khoản; `setDept`/nút `go dept:screen`/quét mã nhảy bộ phận đều bị chặn.
- Kiểm bằng upstream giả lập local (không dùng PIN thật): sai PIN báo còn lần thử; Sale vào `/sale/trang-chu` tên thật, không sang Admin bằng `setDept` hay deep link; deep link `/sale/lich-lam-viec` đúng màn; Admin vào `/admin/tong-quan`; Quên PIN lấy danh sách bộ phận + gửi yêu cầu; tài khoản bắt đổi PIN đổi xong vào `/ship/don-cua-toi`; Kho bật cổng vị trí không có vị trí thì hiện màn khóa; đăng xuất về màn PIN, `/` .
- `npm run check`: 436 file nguồn đạt. `npm run build`: 50 CSS + 385 JS, assets gắn mã phiên bản theo nội dung để trình duyệt không giữ bản cũ.
- Số liệu từng màn vẫn snapshot demo; chưa nối dữ liệu nghiệp vụ thật.

## Cổng kết nối Admin tự thêm (v1.191226.4)

- Màn Kết nối & đồng bộ form chính rút gọn: tên nền tảng tùy chọn + API Key ẩn + Quét shop + Kết nối; app tự nhận nền tảng/địa chỉ/cách gửi khóa, trường khác trong Nâng cao. Khóa mã hóa phía server, trạng thái, bật/tắt/sửa/xóa xác nhận, nhật ký.
- Kiểm local bằng upstream giả lập + nền tảng đọc thử local: thêm/sửa/tắt/xóa, khóa không xuất hiện trong phản hồi API/danh sách, file kho lưu không chứa khóa rõ.
- v1.191226.4 quét/chọn shop: mock MCP Pancake POS trả nhiều shop, Admin chỉ tick 2 shop thì chỉ 2 shop được chọn đồng bộ, shop còn lại không tự kết nối; bỏ tick giữ dữ liệu cũ mặc định hoặc ghi yêu cầu xóa khi Admin chọn; kiểm tra quyền định kỳ phát hiện shop mới (chưa tick) và shop đã chọn mất quyền (ngừng đồng bộ).

- v1.191226.4 sửa không quét được shop: form rút gọn gửi `autoDetect` không có `type`, hàm quét bản .3 chặn ngay nên bấm Quét shop không phản ứng. Nay quét chạy, khóa dán dính nhãn/ngoặc/khoảng trắng được làm sạch phía server, Pancake trả 401/403/429/timeout hiện đúng nguyên nhân. Test mock Admin + mock MCP: quét thấy 2 shop; khóa sai báo Pancake từ chối API Key HTTP 401; khóa giả tới endpoint Pancake thật cũng trả 401 đúng định dạng.

## Màn hình đang tải / cập nhật / kết nối lại (v1.191226.5)

- Overlay `vtLoad` trong `index.html`, CSS `0053-man-hinh-dang-tai.css` trích nguyên thiết kế demo, JS `0387-man-hinh-dang-tai-cap-nhat.js`; `healthz` trả `version` từ `package.json`.
- Mở app: loading phủ tới khi login overlay hoặc app authed sẵn sàng, tiến trình chạm 100 rồi tự đóng.
- Bản mới: healthz version khác `VITOT_APP_VERSION` → “Đang cập nhật bản mới…”, tự reload 1 lần; vẫn lệch sau reload thì báo lỗi + Thử kết nối lại, không lặp vô hạn.
- Lỗi/mất mạng: offline hoặc healthz hỏng 2 lần → “Đang kết nối lại…”, retry 5 giây; nối lại được tự đóng “Đã kết nối lại”.

- v1.191226.5: mock MCP 8 shop, tick VITOT SHOPEE 430292047 + VITOT STORE 1 714266322 — chỉ gọi đơn/sản phẩm đúng 2 shop, shop_id số, không GET MCP, trạng thái Đang chạy, khóa giả không lộ trong response/file mã hóa. Ảnh PC/Mobile màn Kết nối & đồng bộ + loading trong workspace kiểm tra.

## Cập nhật Shopee + màn trống giữ khung (v1.191226.7)

- Lịch Shopee: mặc định 23:00 Asia/Bangkok, Admin sửa giờ/bật tắt, Cập nhật ngay, chỉ shop Shopee đã tick, chống chạy trùng, lịch sử lần chạy/kết quả/lỗi + nhật ký.
- Đăng kí lịch trống: lịch tháng đủ Thứ 2–CN + đủ ngày + ô chọn tháng, lịch tuần đủ 7 ngày + ô chọn tuần + lọc bộ phận, nhãn chưa kết nối nhỏ không che.
- Rà màn trống: bảng giữ đầu cột/dòng khung, biểu đồ giữ khung, lịch giữ ô ngày; không còn số liệu demo hiển thị.
- Nền tảng riêng: mock quét Pancake POS shop, Inbox trang, Neon 3 bảng (tick 1, chỉ đọc), Sheets 2 tab, Drive file/thư mục con, Shopee shop ký HMAC, Khác tài khoản — đều trả đúng danh sách tick.
- Loading cập nhật: ghi version cũ → mới, giữ thao tác đang làm qua lần tải lại, xong báo Đã cập nhật cũ → mới; kiểm tra bản mới mọi deploy.

## Nhận diện shop Shopee đã tick (v1.191226.8)

- Quét Pancake POS lấy thẳng tầng `shops` (id + name), trang con không chen lệch tên/mã shop.
- Scheduler nhận shop Shopee theo mã `430292047` (số/chuỗi), tên chứa Shopee, hoặc tên đã tick lưu kèm lựa chọn; danh sách quét cũ thiếu dòng shop đã tick vẫn đồng bộ theo mã đã tick.
- Cập nhật ngay chưa khớp thì tự quét lại quyền một lượt rồi xét lại; panel **Cập nhật shop hằng ngày** áp cho mọi shop đã tick, hiện tên + ID + số đọc được từng shop; thêm/bỏ tick thì dữ liệu hiện/ngắt tương ứng.

## Lớp dữ liệu trung tâm (v1.191226.9)

- Mock POS 2 shop tick (VITOT SHOPEE + VITOT STORE 1) + 1 shop chưa tick + Neon bảng + Sheets tab: `/api/data` doanh thu 350.000đ/5 đơn đúng tổng 2 shop tick, không tính shop chưa tick; Neon 42 dòng, Sheets 3 dòng.
- Bỏ tick STORE 1: doanh thu rút còn 150.000đ/3 đơn. Restart server kho file trống: cổng/shop còn từ kho bền, số về nguyên.
- Chromium PC 1440×900 + Mobile 390×844: dashboard hiện panel Dữ liệu thật 350.000đ/5 đơn, tách theo shop/trạng thái/giờ, nhãn nguồn + giờ cập nhật.
- Bấm Cập nhật ngay (kể cả bấm trùng): thành công hiện đích danh 2 shop; lỗi một shop hiện tên shop + nguyên nhân ngay trên panel.

## Neon full quyền + form 2 trường + loading từng nguồn (v1.191226.11)

- Mock Neon HTTP SQL: quét bảng tick, xem dòng, thêm/sửa/xóa dòng (xác nhận xóa), nhật ký đủ thao tác không chứa chuỗi kết nối, khóa chỉ đọc bị database từ chối ghi với lỗi đích danh.
- Form chính Pancake POS/Inbox, Neon, Shopee, Khác chỉ tên + khóa; Sheets/Drive giữ link + khóa tùy chọn. PC + Mobile không tràn.
- Loading Vitot từng nguồn khi kết nối/quét/Cập nhật ngay/làm mới dashboard: bước hiện tại, lỗi + Thử lại, xong ở lại màn đang thao tác.

## Neon tất cả bảng, bỏ tick chọn (v1.191226.11)

- Mock Neon HTTP SQL 2 database: tạo cổng chỉ tên + chuỗi kết nối, không tick, tất cả bảng tự kết nối; thêm bảng mới sau kết nối → mở/làm mới tự hiện ở thẻ cổng + `/api/data` `db.tables`, xem/thêm/sửa/xóa dòng bảng mới được (xóa xác nhận), chỉ Admin ghi, nhật ký đủ, không lộ chuỗi kết nối.
- Chromium PC 1440×900 + Mobile 390×844: form Neon không còn checkbox/tick bảng, chỉ tên + chuỗi kết nối + Kết nối; thẻ cổng hiện tất cả bảng + nút Xem dòng, không tràn ngang.

## Màn Kết nối gọn, bỏ Log (v1.191226.13)

- POS giữ lưới tick shop; Neon/Inbox/Sheets/Drive/Shopee/Khác chỉ tên + nền tảng + trạng thái thành công/lỗi + kiểm tra gần nhất + nút tối thiểu.
- Không còn danh sách bảng/tab/file, mục đích, bộ phận, địa chỉ API, cách gửi khóa, Nhật ký, lịch sử cập nhật trên giao diện. Backend không đổi.

## Dữ liệu nhân sự + Shopee từ kết nối sẵn có (v1.191226.13)

- Neon bảng staff/attendance/notifications/reminders/error_catalog tự nhận cột an toàn, đổ `hr.*` vào Admin/HCNS/bộ phận; không PIN/hash/token.
- POS VITOT SHOPEE đổ `pos.shopee` vào màn Shopee; dashboard vẫn `pos.today` tách từng shop.
- Ánh xạ 82/122 màn có nguồn, 40 màn chưa nguồn giữ trống Chưa kết nối.
- Thẻ POS mặc định thu gọn danh sách shop, chỉ hiện shop đang đồng bộ + Mở chọn shop; lưu lựa chọn xong tự đóng, trạng thái nhớ trong phiên.

## Nút X màn chờ (v1.191226.14)

- Nút X góc trên phải thẻ loading hiện ở mọi trạng thái; bấm X/Esc đóng ngay về màn đang thao tác, Thử lại khi lỗi giữ nguyên.
- Kiểm Chromium PC 1440×900 + Mobile 390×844 trạng thái lỗi có X, bấm X đóng và không tự mở lại.
- Nhiều cổng Neon: mock 4 cổng Sale/Kho/Ship/Nhân viên cùng nền tảng, tên cổng phân biệt, dữ liệu tách đúng khóa bộ phận, HR không lẫn cổng khác, số đo ms/lượt gọi/byte/đệm trong `/api/data` và nhãn nguồn.

## Cài đặt hệ thống dữ liệu thật (v1.191226.15)

- Màn Tài khoản & tổ chức hiện nhân sự thật từ Neon Nhân Viên, tìm theo tên/vai trò và lọc bộ phận hoạt động; hộp Cần chú ý trống bị gỡ khi có dữ liệu.
- Rà 8 màn Cài đặt: 01/02 hr.people, 03 hr.people+hr.attendance, 04 cổng thật, 05 db.kho+hr.attendance, 06 mọi khóa, 07 thông báo/nhắc việc/lỗi, 08 + cá nhân giữ khung chức năng không hộp trống che màn.

## Chức năng thật liên bộ phận (v1.191226.16)

- Workflow server `/api/workflow` + hành động `/api/actions`, kho bền cùng hộp mã hóa Neon: đơn MỚI → ĐÃ XÁC NHẬN → ĐANG ĐÓNG HÀNG → CHỜ CHUYỂN HÀNG → ĐÃ GỬI HÀNG → ĐÃ NHẬN → ĐÃ THU TIỀN đúng bộ phận từng bước, chặn nhảy trạng thái/sai bộ phận, hủy/hoàn bắt lý do.
- Cân Sale tạo → Kho cân kg thật → Sale thấy; đăng kí lịch + vào/ra ca → HCNS thấy lịch/chấm công/giờ công lương; đề xuất/đơn từ → Admin/HCNS/Giám đốc duyệt, từ chối bắt lý do.
- Mọi nút còn lại: form/modal thật ghi server + nhật ký, xóa/hủy xác nhận, lọc/tìm/sắp xếp bảng thật, xuất CSV thật, quét mã đối chiếu chuỗi. Chỉ báo thành công sau khi server ghi xong.
- Panel chuỗi tự làm mới 10 giây trên màn liên quan, màn sau thấy ngay không tải lại thủ công.
- Harness mock auth 9 bộ phận: chuỗi đơn/cân/lịch/chấm công/đề xuất/đơn từ/hành động/restart còn dữ liệu 28/28 đạt; Chromium headless bấm Tạo đơn trên Tổng quan ghi server và hiện panel.

## Đúng form mẫu + đo hoạt động hôm nay (v1.191226.19)

- Bỏ hoàn toàn danh sách bảng thô khỏi mọi màn; server không gửi tên bảng ra client, chỉ số đếm gọn để đo nguồn.
- Dữ liệu thật đổ đúng form mẫu: KPI theo nhãn, hero, bảng đúng cột mẫu, biểu đồ khung mẫu, thân panel mẫu; thiếu trường nguồn giữ — kèm lý do. Panel phụ chỉ là nhãn nguồn nhỏ + panel đo hôm nay ở Admin Tổng quan/Cài đặt dữ liệu.
- Đo hoạt động hôm nay Asia/Bangkok: POS theo shop, thao tác workflow theo bộ phận, chấm công, cập nhật Shopee gần nhất, ms/lượt gọi/KB từng nguồn, lỗi nguồn hôm nay.

## Thân màn chi tiết Cài đặt (v1.191226.19)

- Bấm từng thẻ Cài đặt: 01 hiện danh sách nhân sự tìm/lọc, 02 vai trò, 03 chấm công, 04 cổng kết nối, 05 đơn/chấm công, 06 nguồn dữ liệu, 07 thông báo/nhắc việc/lỗi, 08 khung giao diện — thân màn không trống oan.
- Quét màn Admin có khóa dữ liệu: thân màn có nội dung thật, không còn màn chỉ nhãn nguồn + ô tìm.

## v1.191226.19 — 8 màn Cài đặt chuẩn form mẫu demo
- Lớp 0390 dựng lại thân 01/02/03/05/06/07/08 đúng cấu trúc `.set-panel` demo; 04 giữ lớp kết nối 0386. Lớp dữ liệu 0388 không còn đổ panel bộ phận khác vào Cài đặt (Cấu hình nghiệp vụ hết danh sách chấm công/đơn POS).
- Cấu hình thật lưu server `/api/settings` (hộp bền Neon): bảo mật, nghiệp vụ Kho/Cân hàng/Chấm công & vị trí/Cập nhật app, dữ liệu & sao lưu, tổ chức, phân quyền. Chỉ Admin sửa, Giám đốc xem (02/03 khóa như demo).
- Harness mock Admin + Neon Nhân Viên: nối cổng 201, lưu cấu hình nghiệp vụ rồi đọc lại còn giá trị, 3 nhân sự vào đúng 01/02, quét tổng quan + 8 màn PC 1440×900 và Mobile 390×844 không tràn ngang, không danh sách chấm công trong màn cấu hình. Ảnh: `~/workspace/kiem-tra-vitot-vn-v19/`.

## HCNS chuẩn demo (v1.191226.20)

- 11 màn HCNS/Admin nhân sự nối hr.people/attendance/leave/contracts/payroll/schedule + workflow.
- Form Thêm/Sửa nhân sự, hợp đồng, lương, chốt kỳ, hình thức mặc định, duyệt nghỉ lưu server.
- Checklist từng bộ phận: `docs/checklist-demo-v20.md`.

## v1.191226.21
- Sửa gốc màn trắng toàn hệ thống (HCNS Nhân sự v20): chồng lớp async,
  cache độc 15 phút, ACL server cắt hr.* của bộ phận thường, wanted
  rỗng rò khóa, timer mất lượt trước auth, lớp trống gọt form/nút.
- Kiểm: `npm run check`, `npm run build`, harness mock đủ nguồn
  (POS shop tick, 4 Neon Sale/Kho/Ship/Nhân Viên, Inbox/Sheets/Drive/
  Shopee) quét từng bộ phận/màn PC + Mobile, đếm màn trắng oan.
- Checklist từng bộ phận: `docs/checklist-demo-v21.md`.

## v1.191226.22 — Production chuẩn demo, không tràn/chữ dọc
- Cơ chế: code demo là nền duy nhất; layout/màu/font/padding/margin/bo góc/hover/transition/responsive/icon/badge/component và CSS variables của demo giữ nguyên. Mock demo thành State động qua API/DB phía sau (`/api/data`, `/api/workflow`, `/api/actions`, `/api/connections`, `/api/settings`, env phía server), dữ liệu điền vào đúng phần tử demo sẵn có (KPI/bảng/biểu đồ/thẻ), không dựng lại cấu trúc thẻ/bảng/CSS demo.
- Gỡ/thu hẹp lớp phủ chèn panel: panel đo hôm nay chỉ cuối Admin Tổng quan/Cài đặt dữ liệu, panel chi tiết chỉ khi thân màn demo không có nội dung, HCNS/workflow dùng component demo. Loading/Empty/Error giữ khung demo, có nút X/Thử lại.
- Chặn chữ dọc/tràn: bỏ `overflow-wrap:anywhere` ở panel dữ liệu, cột bảng tối thiểu 72px (cột đầu 140px, lương 1180px), bảng cuộn ngang trong khung `.dt-wrap` của demo (lớp 0393 tự bọc bảng thiếu khung), lưới KPI `minmax(min(180px,100%),1fr)`, mobile giữ thẻ dọc demo.
- Kiểm: quét chụp từng màn 13 bộ phận PC 1440×900 + Mobile 390×844 đo tràn ngang/chữ dọc bằng script, `npm run check`, `npm run build`.

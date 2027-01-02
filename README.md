# VITOT FOOD — App nội bộ v6.020127.84

App vận hành nội bộ Vitot Food, nhà chính duy nhất trên Render:
`https://vitot.onrender.click` (`VITOT_HOME_ROLE=primary`).

> **Kiến trúc đích: Modular Monolith Architecture V1.2.2 — Giai đoạn 0.**
> Một ứng dụng/một Render service duy nhất, tách dần thành 13 module
> bộ phận độc lập bên trong (chức năng, quyền, dữ liệu, màn hình riêng),
> dùng chung Design System và các dịch vụ dùng chung có ranh giới rõ.
> Giai đoạn 0 chỉ khảo sát, lập manifest/checkpoint và pilot tách module
> ở local; **chưa deploy pilot lên Production**.

## Hiện trạng thật (v6.020127.84)

- Bản đang chạy Production: **v6.020127.84** trên Render primary — June 18:05 02/01/2027 Sale không thoát ca được: state/đệm thiếu giờ Vào không còn chặn Ra ca (nút Ra ca hiện cạnh Vào ca khi chưa thấy giờ Vào, hàng chờ bền luôn gửi, máy chủ ghi giờ Ra thật + đánh dấu thiếu giờ Vào cho HCNS/Admin bổ sung, không bịa giờ Vào/giờ công 0 tới khi đủ cặp; Partner đã có giờ Vào vẫn Ra ca đóng ca được); ghi chấm công xong xóa đệm hr.attendance để đệm cũ không ghi đè giờ Vào vừa chấm làm mất nút Ra ca. Trước đó June 17:08 02/01/2027 Sale Tâm tạo phiếu cân báo Kho đang bận: cổng Neon luôn chừa 1/4 chỗ cho câu ghi (đọc thường tối đa 3, nền tối đa 2), tạo phiếu không chờ nạp Kho nền quá 1,2 giây khi đã có danh mục đệm, bỏ SELECT kiểm mã trước ghi và thử hậu tố khi trùng mã UNIQUE, event/thông báo phụ lỗi cổng thử lại một lần không báo tạo thất bại khi phiếu đã commit. Trước đó June 15:17 02/01/2027 Ví từng Ship lấy dòng “Ship: Tên - xác nhận đã nhận” trong ghi chú nội bộ POS làm nguồn đẩy về Ví: đọc mọi dòng sự kiện, ưu tiên xác nhận mới nhất, chuẩn tên/SĐT về đúng nhân sự, một mã đơn một dòng/khử trùng, Đang giữ/Hủy giữ không vào Ví; bỏ khối snapshot toàn công ty 0đ, tổng Ví là tổng cá nhân từ đúng danh sách; cache Ví chỉ ghi khi đủ sổ app + ghi chú POS, một nguồn lỗi giữ/hợp nhất cache cũ không ghi đè dữ liệu thiếu. Trước đó June 11:28 02/01/2027 cập nhật Kho mượt hơn: heartbeat SSE sự kiện ping có tên để watchdog bắt kênh chết im lặng, reconnect/resync/poll dự phòng bù weigh/notifs, delta tới lúc GET phiếu cân cũ đang bay xếp một lượt tải lại không chờ poll 60 giây; tách thông báo kg trống/không phải số/quá 3 thập phân/<=0/vượt trần 500 kg ở giao diện + máy chủ, gợi ý ô kg báo đỏ vượt trần. Trước đó June 10:48 02/01/2027 khẳng định dữ liệu Admin đã chuẩn vì lấy POS: một nguồn chung Admin/POS (sổ app + ghi chú Ship POS + kết quả POS, đúng mergeMax Admin) sinh adminRows/adminOrdersByShip cho Kế toán Phí ship nhà, cùng kỳ/công thức/chi tiết Admin, Tháng này cùng mốc Admin, sổ thanh toán nguyên trạng, posPartners ĐVVC giữ nguyên văn. Trước đó June duyệt sửa 08:47 02/01/2027: nút lịch Kế toán/Phí ship nhà nhận diện nút đã ở thanh cố định theo khóa màn+nhóm lọc, giữ nguyên node không xóa/tạo lại gây click không mở lịch; điền Từ/Đến cùng lúc rồi mới phát sự kiện để Tháng trước/khoảng tùy chọn không bị chặn trạng thái trung gian; kiểm chứng node ổn định/click lịch Phí ship nhà, Sale, select, Chấm công, Marketing. Trước đó June duyệt dựng 08:25 02/01/2027: Phí ship nhà Kế toán một trạng thái lịch, bỏ modal kỳ cũ, báo cáo tối đa 31 ngày không cắt 2 ngày, một tập đơn POS chuẩn theo ngày thành công/đã nhận cho KPI/bảng/chi tiết, không gộp/max hai nguồn, Đang tải/Lỗi hiện rõ không 0 giả, đơn chưa khớp Ship hiện riêng. Trước đó 08:13 02/01/2027: Quy trình & Quy định bỏ tab Tất cả, chỉ Quy trình | Quy định mặc định Quy trình, nút Thêm/Sửa/Xóa nổi bật; thay toàn bộ mã cũ L/K/VD/SH sang QT/QD theo bộ phận + loại, giữ ánh xạ mã gốc để tìm/đối soát, migration idempotent sao lưu + đối chiếu số bản ghi/tổng tiền, bản ghi phạt giữ tiền/trạng thái. Trước đó 23:06 01/01/2027 tách lỗi Quy trình/Quy định, mã mới QT/QD, hai bảng riêng, modal ghi phạt chia nhóm. Trước đó June duyệt dựng hết 22:56 01/01/2027: bỏ thanh thông tin thừa/nút Xem ảnh cân (bấm thumbnail xem ảnh), lịch Chấm công chỉ nút lịch góc phải thanh cố định bỏ chip panel, modal ghi phạt thẳng cột, Quy định bảng STT-Mã lỗi tự tạo theo bộ phận-Nội dung lỗi-Phạt tiền một nguồn catalog máy chủ Admin/HCNS thêm/sửa/xóa ẩn mềm không tái dùng mã, ghi lỗi máy chủ tự lấy mức phạt. Trước đó June duyệt dựng ngay 22:45 01/01/2027: luồng cân mới Sale order, Kho chụp ảnh cân/Báo hết hàng bỏ quét kg, ảnh xong Chờ xác nhận, nút Cân lại, Sale xem ảnh bấm Xác nhận mua điền mã POS đúng 6 số + số kg (cảnh báo >10kg) mới Đã mua/xuất, dữ liệu cũ giữ. Trước đó June duyệt dựng ngay 22:34 01/01/2027: sửa OT đã đăng ký không hiện do map lệch who/status/from/to/decidedBy/rejectReason, áp cả mảng OT rỗng, HCNS mở Chấm công quản lí mới nạp đúng sale?part=ot; không tạo lại phiếu June, không gộp lịch thanh cố định/modal phạt/mã lỗi quy định chưa duyệt. Trước đó June duyệt 22:25 01/01/2027: OT mở liên tục tách khóa lịch, Chờ HCNS duyệt mới tính công/lương, HCNS duyệt chính/Admin thay, không tự duyệt, từ chối bắt lý do, ngày qua chỉ HCNS/Admin bổ sung; Quy trình & Quy định một nguồn máy chủ Admin+HCNS sửa, cập nhật/thông báo/xóa mềm, thẻ/modal chuyên nghiệp không vỡ dọc. Trước đó June duyệt 22:14 01/01/2027: Chấm công nút lịch chuẩn góc phải panel, mặc định tháng hiện tại hiện từng ngày, chọn kỳ kéo đúng kỳ của chính mình tối đa 92 ngày; thẻ tìm sản phẩm Sale bỏ Sắp về/Có thể bán/Tồn/Hết hàng (Kho giữ tồn); Chương trình Sale tài khoản Sale bỏ Tạo chương trình, Đang chạy lên đầu/Sắp chạy/Đã kết thúc chìm cuối mờ dòng; Báo cáo Sale chỉ tháng hiện tại không quá hôm nay, xác nhận trước nộp, nộp rồi khóa không sửa, máy chủ chặn trùng/ngoài tháng, Admin sửa bắt lý do giữ vết/thông báo; lọc thời gian/tìm kiếm giữ mượt PC/Mobile. bỏ panel Chức năng Sale cuối Tổng quan Sale vì đã có thanh cố định 4 tab Tổng quan/Kế hoạch/Chương trình Sale/Đánh giá (June 21:09 01/01/2027); khung thanh tab/nút chức năng gắn đồng bộ ngay khi chuyển màn từ registry theo màn, không chờ dữ liệu/render muộn, Chương trình Sale không mất nút khi quay lại màn từ đệm DOM (June 20:23 01/01/2027); giao diện PC/Mobile shape phân tách nội dung, bảng PC đầy đủ cột, Mobile chỉ cột quan trọng và nút Chi tiết mở center modal toàn bộ dòng, toast dưới thanh cố định không đè thao tác, thanh cố định hiện ngay dữ liệu thay vào nội dung (June 20:02 01/01/2027); Mobile tìm kiếm trên thanh tab chỉ icon 30x30 bên phải, bấm mở ô gọn phủ kín thanh, tab cuộn trái, nút chức năng đủ chữ không cắt/tràn, PC giữ ô tìm kiếm (June 19:35 01/01/2027); giao diện Kho PC/Mobile responsive chuyên nghiệp (June 19:26 01/01/2027); ô nhập/chọn/tìm kiếm/nút/tab toàn app đồng bộ cao đúng 30px bo 5px, chữ 13px căn giữa dọc, nhãn/hàng lọc thẳng hàng (June chốt 18:15 01/01/2027, thay chuẩn 20px v51); mọi màn chức năng chính một thanh tab cố định cùng hàng như mẫu KPI, chip lọc cấp màn + nút chức năng (Thêm nhân sự/bộ phận...) cùng thanh, nội dung thay đổi bên dưới, thanh Done giữ nguyên vị trí/cao 42px không nhảy (June 18:19), Mobile vùng chạm mở rộng vô hình; bỏ Báo cáo Sale khỏi Admin/Giám đốc (Sale tự báo cáo giữ nguyên); thanh tab chính cố định thật dưới topbar ngoài vùng cuộn theo mẫu Marketing (render/chuyển tab/cuộn không đẩy xuống), ngày/lọc lịch cạnh phải cùng hàng PC/Mobile; Key POS nhân viên thêm/sửa/xóa có xác nhận + nhật ký + kiểm tra key ngay sau lưu, bảng gọn STT/Mã NV/Nhân viên/Bộ phận/Trạng thái/Thao tác dùng mã NV thật; bỏ thanh tab thừa Kết nối/Dữ liệu/Tổng quan hệ thống/Luồng kín/Vấn đề/Cải tiến, lối vào giữ ở Cài đặt + Giám sát vận hành; tab chính segmented gọn/chuyên nghiệp; ô tìm kiếm cao bằng nút toàn app PC/Mobile; Kết nối & đồng bộ 5 nhóm Tổng quan/Neon & đường truyền/POS · Drive · Máy chủ/Key POS nhân viên/Cảnh báo & xử lí, nút chuẩn chung; Nhật ký thao tác bỏ hẳn thanh tìm kiếm và lọc bộ phận, chỉ giữ bảng gọn + phân trang; tiêu đề màn chỉ hiện một lần trên topbar PC/Mobile, không lặp ở đầu nội dung/panel/Cài đặt/băng đánh số; dọn code an toàn đợt 01/01/2027 (gỡ file trùng chết 0193, seed demo rút gọn, registry runtime rút gọn, registry backend chết 8 module ngoài vùng khóa + hàm chết ngoài Ship/Thu ngân/phiếu cân); bỏ Cây vận hành · Luồng kín khỏi mọi tài khoản nhân viên (Admin/Giám đốc giữ Giám sát vận hành); phiếu cân qua ngày tự hủy dòng chưa hoàn tất, chỉ hiển thị phiếu hôm nay, tab Hết hàng tách khỏi Chờ cân; đăng xuất/hết phiên xóa tiêu đề tab, cookie phiên/thiết bị và cache nhận diện người cũ trên máy dùng chung; dòng đã mua/xuất giữ nguyên, lịch sử Neon không xóa.
- Phiếu chế biến chỉ lấy phiếu xuất có mục đích **Sang chế biến** còn lượng dùng được; không lấy Xuất bán/Hủy hàng hỏng/Chuyển kho.
  Pilot Shopee/HCNS ở local **chưa push, chưa deploy**; checkpoint
  rollback của pilot là chính bản v120 này.
- **Chỉ Render primary.** Railway đã bỏ khỏi kiến trúc/vận hành theo
  chốt 24/12/2026: không nhà dự phòng, không nhà phụ/secondary vận
  hành. Render primary là nhà duy nhất ghi dữ liệu, chạy lịch nền/
  scheduler và phân xử claim Ship. File `railway.json` còn trong repo
  là file cũ chờ đợt dọn code riêng được duyệt, không còn là đường
  deploy/vận hành.
- Backend hiện vẫn là monolith một file `backend/app-cu/server.js`
  (~40,8 nghìn dòng, toàn bộ 13 bộ phận) chạy tiến trình con nội bộ
  sau nhà chính `server.js` (~9,2 nghìn dòng: proxy, healthz, khung
  vận hành 08:00–21:00 Asia/Bangkok, auth/connections/realtime).
  Tách backend theo module là các đợt sau, từng đợt có kiểm thử hồi
  quy; Giai đoạn 0 chưa tách backend.
- Frontend JS thuần nạp toàn cục đúng thứ tự `docs/source-manifest.json`,
  build ghép CSS/JS giữ nguyên cascade/thứ tự ghi đè. Giao diện demo
  June duyệt khóa 100% PC/Mobile: không đổi màu, font, sidebar, thẻ,
  nút, khoảng cách, bố cục khi tách module.
- Dữ liệu: POS Pancake là nguồn gốc đơn/sản phẩm; Neon theo bộ phận
  (Sale/Kho/Nhân viên; Ship từ v119 lưu trực tiếp trên app RAM/local,
  không đọc/ghi Neon Ship trong vận hành, bảng cũ giữ để rollback).
  Khóa thật chỉ đặt trên Render phía server, không vào Git.

## 13 module bộ phận

Mỗi module một thư mục trong `src/departments/`, route `/<bộ-phận>/<màn>`
(danh mục màn/route/quyền: `docs/cau-truc-man-route-quyen.md`, sinh từ
`node tools/gen-screen-registry.mjs` → `src/config/screen-registry.js`,
200 lượt màn):

| Module | Thư mục | Ghi chú tách module |
|---|---|---|
| Admin | `admin/` | Toàn quyền hệ thống |
| Giám đốc | `giam-doc/` | Chốt vận hành/kinh doanh |
| Sale | `sale/` | Neon Sale |
| Kho | `kho/` | Neon Kho |
| Vận đơn | `van-don/` | Điều phối Ship, POS/đơn |
| Ship | `ship/` | Mẫu tách chuẩn: `giao-dien/` mỗi màn một file + `chuc-nang/` mỗi chức năng một file |
| HCNS | `hcns/` | **Pilot Giai đoạn 0, local, chưa deploy** |
| Kế toán nội bộ | `ke-toan-noi-bo/` | |
| Kế toán tổng hợp | `ke-toan-tong-hop/` | Module mỏng nhất hiện nay |
| Thu ngân | `thu-ngan/` | |
| Quản trị & Tối ưu | `quan-tri-toi-uu/` | |
| MKT Ads | `mkt-ads/` | |
| Shopee | `shopee/` | **Pilot Giai đoạn 0, local, chưa deploy** |

Thư mục thứ 14 `src/departments/quan-tri-mkt-shopee/` **nằm ngoài
phạm vi 13 module**: không phải module, chưa chốt chủ sở hữu, không
chạm trong Giai đoạn 0/pilot. Renderer còn nằm ở thư mục này chỉ được
di chuyển trong đợt riêng được duyệt.

## Pilot Giai đoạn 0 — Shopee và HCNS (local, chưa deploy)

Theo mẫu Ship (`giao-dien/` + `chuc-nang/`), hai pilot đã làm ở local:

- **Shopee** (`src/departments/shopee/README.md`, `module.json`):
  10 file khai báo màn chuyển `screens/` → `giao-dien/`, nội dung và
  thứ tự nạp manifest giữ nguyên byte-for-byte so v120. Renderer 5
  custom key chưa di chuyển (còn ở thư mục 14, ngoài phạm vi).
- **HCNS** (`src/departments/hcns/README.md`, `module.json`):
  26 file khai báo màn chuyển `screens/` → `giao-dien/`, nội dung và
  thứ tự nạp manifest giữ nguyên byte-for-byte so v120. Logic/renderer
  HRM chưa di chuyển (còn ở lớp dùng chung `src/app/data|events` và
  một phần thư mục 14, ngoài phạm vi pilot).

Cả hai pilot: không đổi giao diện, route, quyền, custom key, API,
database hay logic nghiệp vụ; chưa push, chưa deploy Production.
Deploy pilot cần được duyệt riêng, push đúng phạm vi pilot lên Render
primary, chờ `/api/version` đổi và nghiệm thu PC/Mobile máy thật;
rollback về checkpoint v2.221226.120.

Tài liệu Giai đoạn 0 (manifest 13 module, dependency map, registry,
checkpoint, đề xuất pilot) nằm ngoài repo app tại
`workspace/tai-cau-truc-vitot/` (`giai-doan-0/`, `pilot-shopee/`,
`pilot-hcns/`, `SYSTEM_ARCHITECTURE.md`, `MODULE_OWNERSHIP.md`,
`DATA_OWNERSHIP.md`, `DEPENDENCY_MAP.md`, `MIGRATION_PLAN.md`).

## Nguyên tắc tái cấu trúc

- Phát triển thêm nhưng không phá hủy chức năng đang hoạt động;
  tương thích ngược trừ khi được phê duyệt rõ.
- Mỗi module trách nhiệm rõ, mỗi chức năng một nơi chịu trách nhiệm
  chính; thành phần dùng chung tách Shared Components/Services,
  sửa thành phần dùng chung phải đánh giá tác động 13 module trước.
- Không tự xóa/đổi tên bảng/trường/khóa dữ liệu, không đổi API/quyền/
  quy trình ngoài phạm vi được duyệt; đổi cấu trúc bằng migration có
  kiểm soát, có checkpoint/rollback.
- Mỗi đợt: kiểm tra hiện trạng → phân tích phạm vi ảnh hưởng →
  phương án ít xâm lấn → checkpoint → thực hiện đúng phạm vi →
  kiểm thử hồi quy (chức năng mới, chức năng cũ liên quan, module
  khác, dữ liệu, API, quyền, Desktop/Tablet/Mobile) → báo cáo phân
  biệt đã kiểm thử / chưa kiểm thử / chưa làm / còn lỗi.

## Chạy local / build / kiểm tra

```bash
npm run build   # sinh registry + ghép CSS/JS đúng thứ tự manifest vào dist/
npm run check   # kiểm tra nguồn, registry 13 bộ phận, cú pháp server/backend
npm start       # node server.js (PORT mặc định 3000)
```

Kiểm tra sức khỏe: `GET /healthz` trả `version: v6.020127.79`,
`homeRole: primary`, `writesEnabled`, `legacyReady`, `legacyBackground`;
`GET /api/version` trả bản đang chạy. Render build
`npm ci && npm run build`. Tên biến môi trường xem `.env.example`
(chỉ tên biến, giá trị đặt trên Render, không vào Git).

Đăng nhập PIN thật qua `/api/auth/*`; bộ phận lấy từ tài khoản, chỉ
thấy màn của bộ phận mình (Admin ở nguyên giao diện Admin, toàn quyền
mọi màn). Khóa khẩn cấp ghi dữ liệu: `VITOT_WRITES=0`.

# Vitot demo — source theo bộ phận và màn hình

Bản tách nguyên trạng giao diện demo June gửi thành mã nguồn từng màn, giữ thứ tự CSS/JS gốc để không đổi diện mạo và hành vi. Chưa nối dữ liệu thật.

## Cây thư mục

```text
index.html                         Khung trang; build nạp bundle CSS/JS
server.js                          Node Web Service phục vụ dist/, health /healthz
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

## Kết nối dữ liệu thật sau này

- Chỉ đặt URL công khai trong `src/config/app-config.js`.
- Không đặt khóa Pancake POS, Neon, token hoặc secret trong mã trình duyệt/GitHub.
- Dùng chính `server.js`/backend API giữ secret phía server, kiểm tra đăng nhập và phân quyền; frontend gọi API qua HTTPS và cấu hình CORS đúng tên miền.
- Nối từng màn trong `src/departments/<bộ-phận>/screens/`, thay snapshot demo bằng dữ liệu API nhưng giữ nguyên component/CSS.
- June kiểm tra dữ liệu từng màn rồi mới chốt điểm kết nối; bản này vẫn là demo snapshot.

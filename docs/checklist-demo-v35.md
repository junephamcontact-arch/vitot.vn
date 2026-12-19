# Checklist v1.201226.35 — gộp backend cũ, mở ghi, nghiệm thu ngày mai

## Thay đổi v35

- Backend app cũ (`backend/app-cu`) chạy tiến trình con nội bộ trong
  cùng service/repo; mặc định không phụ thuộc `vitot.onrender.com`.
  `VITOT_UPSTREAM` chỉ còn dự phòng/rollback khi đặt rõ.
- `/api/legacy/*` đọc/ghi mặc định mở theo quyền backend cũ; khóa
  khẩn cấp `VITOT_WRITES=0` (423). Không mở endpoint ngoài quyền user.
- Lịch nền backend cũ mặc định tắt (`VITOT_LEGACY_BACKGROUND=1` mới
  bật); lịch lớp giao diện tắt bằng `VITOT_BACKGROUND=0` ở service trùng.
- Root `package.json` thêm `pg`; Render build `npm ci && npm run build`;
  `.env.example`/`render.yaml` liệt kê tên biến sao chép từ service cũ.
- `/healthz`: `version v1.201226.35`, `mergedBackend:true`,
  `writesEnabled`, `legacyMode`, `legacyReady`, `legacyBackground`.
- Kế hoạch chuyển: `docs/ke-hoach-chuyen-vitot-onrender-v35.md`.

## Kiểm thử local (mock, không chạm dữ liệu thật/PIN thật/POS/Neon thật)

Điền kết quả ở báo cáo bàn giao; harness ở `~/workspace/kiem-tra-vitot-vn-v35/`.

- [ ] `npm run build` + `npm run check` đạt.
- [ ] Server local không env thật: backend con tự spawn, `/healthz`
      đúng v35 + `mergedBackend:true` + `legacyReady:true` +
      `writesEnabled:true` + `legacyBackground:false`; log lịch nền tắt.
- [ ] Mock upstream: đăng nhập PIN mock từng bộ phận, ghi
      `/api/legacy/*` không còn 423, backend mock nhận đúng token;
      `VITOT_WRITES=0` → ghi trả 423 `WRITES_LOCKED`, đọc vẫn qua.
- [ ] Luồng ghi liên bộ phận mock qua `/api/workflow`: Sale tạo đơn →
      xác nhận → phiếu cân; Kho đóng hàng + cân; Vận đơn gán ship;
      Ship gửi → khách nhận; Thu ngân nhận COD → ĐÃ THU TIỀN.
      Sai bộ phận bị 403, nhảy trạng thái bị 409, thiếu lý do hủy bị 400.
- [ ] Quét 13 bộ phận PC 1440×900 + Mobile 390×844: 0 trắng/tràn
      ngang/chữ dọc/console error; thiếu nguồn hiện khung + `—`/thông
      báo rõ, không trắng màn.

## Nghiệm thu ngày mai trên dữ liệu thật (chỉ June/nhân viên thật làm)

Thứ tự: Admin trước, rồi Sale → Kho → Vận đơn → Ship → Thu ngân (chuỗi
vận hành), còn lại sau. Mỗi bộ phận: 1 tài khoản thật, PC + điện thoại
thật. Ghi kết quả mong đợi; lệch = dừng theo điểm rollback cuối file.

### Chung mọi bộ phận

- [ ] **Env đã sao chép đủ**: đăng nhập bằng PIN thật của mình được;
      PIN mẫu trong mã backend cũ (chỉ dùng khi chưa có dữ liệu nhân
      sự) **không** đăng nhập được trên bản deploy — nếu vào được là
      thiếu env Neon/Google, dừng ngay, chưa cho nhân viên dùng.
- [ ] Đăng nhập PIN thật vào đúng bộ phận mình, không thấy màn bộ phận
      khác, không thanh chuyển demo; sai PIN báo rõ, không trắng.
- [ ] Thiết bị/vị trí theo luật cũ (bật vị trí mở, tắt khóa cứng với
      bộ phận áp cổng; Admin/Giám đốc miễn).
- [ ] Màn chính hiện số thật hoặc khung trống `—` + lý do; không số
      demo, không tràn/chữ dọc trên điện thoại.
- [ ] Để yên 30 phút: cảnh báo rồi tự đăng xuất như cũ; đăng nhập lại
      không mất dữ liệu đang xem dở ngoài ý muốn.

### Từng bộ phận — thao tác thật an toàn + kết quả mong đợi

- [ ] **Admin**: mở Cài đặt/Kết nối thấy cổng đã gắn như trước, không
      tự nối lại POS đã gỡ; xem danh sách nhân viên/PIN trạng thái;
      sửa một cài đặt nhỏ rồi sửa lại → lưu bền sau tải lại trang.
- [ ] **Giám đốc**: xem tổng quan/báo cáo, không ghi được chỗ chỉ xem.
- [ ] **Quản trị tối ưu**: xem tổng quan + nhật ký/audit, số khớp Admin.
- [ ] **HCNS**: danh sách nhân sự thật, chấm công/bảng công hôm nay;
      tạo/sửa một ghi chú nhân sự thử rồi hoàn lại → hiện đúng sau tải lại.
- [ ] **Sale**: tạo 1 đơn thử ghi rõ khách "TEST" theo quy trình thật
      (hoặc đơn thật đầu ngày) → ĐÃ XÁC NHẬN; tạo phiếu cân cho đơn đó;
      đơn + phiếu cân hiện ngay phía Kho. Gửi báo cáo Sale, giờ gửi
      ghi nhận đúng. Đăng kí lịch/chấm công vào ca thành công.
- [ ] **Kho**: thấy đơn ĐÃ XÁC NHẬN + phiếu cân của Sale; nhận đóng
      hàng → cân kg thật + ảnh → ĐANG ĐÓNG HÀNG → CHỜ CHUYỂN HÀNG;
      phiếu cân ĐÃ CÂN hiện lại phía Sale; tồn kho không tự trừ ngoài
      đối soát chốt phiên như luật cũ.
- [ ] **Vận đơn**: thấy đơn CHỜ CHUYỂN HÀNG, gán ship nhà/book ngoài,
      phí partner_fee ghi đúng, không sửa shipping_fee của Sale.
- [ ] **Ship**: hồ hôm nay chỉ đơn của mình, thẻ đủ khách/SĐT/địa
      chỉ/COD; quét/nhận đơn, chụp ảnh bill, xác nhận ĐÃ GỬI HÀNG →
      ĐÃ NHẬN; mất mạng thử 1 lần: ghi "Chờ ghi POS" rồi tự ghi bù.
- [ ] **Thu ngân**: thấy COD đơn ĐÃ NHẬN, nhận COD → ĐÃ THU TIỀN;
      đối soát COD ship trả trước 22:00 khớp bill, phí ship tách riêng.
- [ ] **Kế toán nội bộ**: đối soát thu ngân/COD thiếu hiện đúng đơn;
      trả phí ship nhà ghi nhận, không trừ vào COD.
- [ ] **Kế toán tổng hợp**: tổng quan doanh thu (trường Doanh thu)
      khớp báo cáo POS cùng kỳ; COD còn thiếu khớp Thu ngân.
- [ ] **MKT Ads**: xem tổng quan Sale/lead, không ghi ngoài quyền.
- [ ] **Shopee**: trạng thái đồng bộ + lịch 23:00 đúng giờ Admin đặt;
      sáng hôm sau kiểm lượt 23:00 đã chạy đúng một lượt (không trùng,
      không thiếu) khi POS lớp kết nối đang nối.

### Luồng liên bộ phận trọn chuỗi (1 đơn thật đầu ngày)

- [ ] Sale tạo/xác nhận + phiếu cân → Kho đóng/cân → Vận đơn gán →
      Ship giao/COD → Thu ngân nhận COD: mỗi bước bộ phận sau thấy
      ngay, trạng thái đi đúng chuỗi MỚI → ĐÃ XÁC NHẬN → ĐANG ĐÓNG
      HÀNG → CHỜ CHUYỂN HÀNG → ĐÃ GỬI HÀNG → ĐÃ NHẬN → ĐÃ THU TIỀN,
      không bước nào phải F5/đăng nhập lại mới thấy.
- [ ] Lỗi/thiếu nguồn (tắt mạng điện thoại 1 lần, nguồn chưa kết nối):
      hiện thông báo ngắn rõ ràng, giữ nguyên màn/dữ liệu đang nhập,
      không trắng, không mất thao tác đã lưu.

## Điểm dừng / rollback ngày mai

Dừng cho nhân viên dùng bản gộp, quay lại ngay khi có một trong các dấu:

- Đăng nhập PIN không được hàng loạt hoặc vào sai bộ phận.
- Ghi thành công trên giao diện nhưng app cũ/Neon/POS không có, hoặc
  ngược lại; COD/tồn kho lệch không giải trình được.
- Kho/Ship không thấy đơn đã xác nhận; Ship không xác nhận được giao.
- `/healthz` `legacyReady:false` kéo dài >2 phút hoặc log `[legacy]`
  spawn lại liên tục.

Cách quay lại (không mất dữ liệu, chung Neon/POS): đặt
`VITOT_UPSTREAM=https://vitot.onrender.com` trên vitot-vn (auth/legacy
về backend cũ) hoặc cho nhân viên về `vitot.onrender.com`; khóa ghi
khẩn cấp `VITOT_WRITES=0` nếu nghi ghi lệch. Chi tiết:
`docs/ke-hoach-chuyen-vitot-onrender-v35.md`.

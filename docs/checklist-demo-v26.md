# CHECKLIST v1.191226.26 — CHUẨN 01-admin.html

Chuẩn June gửi 22:23 19/12/2026: `workspace/user/files/01-admin.html`
(SHA-256 `d05a8a37085d2d9c1532aed17c470270bb50bbd2a7f9d7f5016795473689bb95`).
Đối chiếu tĩnh: mọi hàm/data-act trong file chuẩn đã có trong source tách
màn v25; v26 không dựng lại giao diện, chỉ nối chức năng thật vào đúng
state/bảng/form demo.

## Cơ chế

- Lớp 0385: làm trống dữ liệu mẫu một lần, không chặn nút/modal,
  không làm trống DOM sau mỗi lần vẽ, không chèn panel.
- Lớp 0394: dataset thật (`hr.*`, `pos.today`, `pos.shopee`,
  workflow đơn/cân/đề xuất/nhật ký) đổ vào đúng state demo
  (`ktRoster`, `ktLeave`, `ktSalary`, `salePeople`, `orders`,
  `weighTickets`, `attendanceToday`, `scheduleWeek`, `SNAP`...),
  bảng demo tự vẽ đúng cột + lọc/tìm/phân trang demo.
- Bảng chưa có `data-paged` được gắn thuộc tính để dùng đúng
  `initPagedLists/applyPaged` và thanh `.pager` của demo;
  không tạo bảng/panel mới.
- Nút/modal/form demo chạy logic gốc, sau đó lưu bền server qua
  `POST /api/workflow` action `record-upsert` (snapshot state đã
  lọc PIN/mật khẩu/token/ảnh data URL) + nhật ký; tải lại khôi phục.
- Chỉ lấy dữ liệu khi đăng nhập/mở bộ phận, đệm 15 phút;
  POS June đã gỡ thì không tự nối lại, màn POS giữ khung/`—`.

## Phạm vi màn

13 bộ phận, 186 lượt màn route riêng (admin/giamdoc 24, kho 19,
sale 16, hcns 13, vandon/thungan/quantri 12, ketoan/mkt/shopee/
ketoan-th 11, ship 10). Kiểm trình duyệt PC 1440×900 + Mobile
390×844 từng màn: trắng, tràn ngang, chữ dọc, lỗi console,
bảng/phân trang/tìm/lọc/form/nút; bấm nút chính + mở/lưu form
ở màn trọng yếu từng bộ phận. Kết quả: `kiem-tra-vitot-vn-v26/report.json`.

Kết quả quét mock auth/dữ liệu (không chạm POS/upstream thật):
372/372 lượt màn, trắng 0, tràn ngang 0, chữ dọc 0; vòng đầu còn
26 lượt lỗi console do shape rỗng (shipMon/recon/spRecon/saleWeek/
salePeople/orders.items), đã sửa gốc rồi quét lại 26 lượt màn lỗi
PC+Mobile: lỗi console 0, trắng/tràn/chữ dọc 0. Form HCNS Nhân sự/
Lương, Kho cân/nhập, Vận đơn gán ship mở đúng modal demo và gửi
`record-upsert` kèm snapshot state.

## Còn thiếu nguồn thật (không bịa số)

- POS đang gỡ theo lệnh June: đơn POS từng dòng, Shopee chi tiết,
  COD/phí từng đơn chỉ có khi June tự gắn lại cổng POS.
- Kho tồn/phiếu nhập-xuất-chế biến, Sale lead/KPI/báo cáo, Thu ngân
  partner_fee/ĐVVC, Kế toán đối soát POS, MKT Ads/lead: form/bảng
  demo hoạt động và lưu snapshot server; số tự động cần nguồn thật
  tương ứng mới đổ vào.
- Ảnh bill/upload: chưa có kho file, ảnh data URL không lưu snapshot.
- June chưa nghiệm thu máy thật; v26 để local, chưa đẩy GitHub/deploy.

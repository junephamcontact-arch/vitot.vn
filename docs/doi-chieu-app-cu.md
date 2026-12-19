# Đối chiếu app cũ → app mới (v1.191226.18, 19/12/2026)

Chuẩn vận hành: app cũ `vitot.onrender.com` (Kho/Ship/Sale/Admin đang chạy thật).
App mới `vitot-vn.onrender.com` giữ form mẫu demo, dữ liệu từ cổng June đã kết nối.
June đã gỡ cổng POS 20:43 19/12/2026 vì gọi nhiều ảnh hưởng hiệu năng:
app mới không tự kết nối lại POS, màn phụ thuộc POS hiện "Chưa kết nối POS".

## Tải nhanh, ít gọi (chốt 20:43–20:44 19/12/2026)

- Bỏ tự làm mới nền 10 giây (workflow) và 2 phút (dữ liệu).
- Chỉ lấy dữ liệu khi mở màn; đệm client + server 15 phút;
  nút Làm mới thủ công mới kéo tươi/quét bảng mới.
- Workflow chỉ tải khi mở màn, sau thao tác, hoặc bấm Làm mới.
- Chỉ gọi nguồn/khóa màn đang dùng; các cổng lấy song song, gộp lượt.
- Đứng yên một màn sau lượt đầu: 0 lượt gọi (đo harness 20 giây).
- Kiểm tra bản mới: mỗi 5 phút + khi quay lại tab/focus/có mạng.

## Đạt (tương đương vận hành hằng ngày)

| App cũ | App mới |
|---|---|
| Đăng nhập PIN, phân quyền bộ phận, một phiên | Đạt: dùng chung tài khoản app cũ, route từng màn |
| Sale đăng kí lịch, chấm công vào/ra | Đạt: lịch/chấm công Neon + workflow ghi giờ server, HCNS thấy |
| Sale tạo phiếu cân, Kho cân kg | Đạt trong chuỗi workflow app mới |
| Chuỗi đơn Sale → Kho → Vận đơn → Ship → Thu ngân → Kế toán | Đạt trong app mới, đúng 7 trạng thái, chặn nhảy/sai bộ phận |
| Đề xuất/đơn từ phê duyệt | Đạt, từ chối bắt lý do, không tự duyệt |
| Admin nhân sự/tài khoản/vai trò | Đạt: Neon Nhân Viên đổ màn Nhân sự + Cài đặt 01/02, tìm/lọc |
| Admin kết nối nguồn, chọn shop POS | Đạt: form tên + khóa, tick shop, thu gọn mặc định |
| Neon đọc/ghi theo quyền khóa, bảng mới tự nhận | Đạt, không chọn bảng |
| Dashboard doanh thu/đơn hôm nay theo shop | Đạt khi có cổng POS; hiện POS đã gỡ nên hiện Chưa kết nối POS |
| Shopee cập nhật 23:00 tùy chỉnh giờ | Đạt khi có cổng POS/shop Shopee; chưa nối POS thì chưa chạy |
| Đo hoạt động hôm nay, lỗi nguồn đích danh | Đạt ở Admin Tổng quan/Cài đặt dữ liệu |
| Màn chờ loading, nút X, ở lại màn đang thao tác | Đạt |

## Thiếu / chưa tương đương (ưu tiên vận hành trước)

| Hạng mục | Trạng thái |
|---|---|
| Ghi ngược Pancake POS (trạng thái đơn, partner SHIP VITOT, phí, COD) | Chưa: POS chỉ đọc, cần June cho phép + kiểm chứng tool ghi |
| Ship giữ đơn POS 8/9, quét mã đơn, chụp ảnh bill, xác nhận ĐÃ NHẬN/HỦY/HOÀN trên POS | Chưa: chuỗi workflow nội bộ chưa nối đơn POS thật |
| Kho phiếu nhập/xuất/chế biến/đối soát trừ kho, tồn kho thật | Chưa đủ: mới số POS/workflow, chưa phiếu kho đầy đủ như app cũ |
| Sale báo cáo ngày/KPI/lead, KH cũ | Thiếu trường nguồn, ô giữ — |
| Thu ngân sửa partner_fee, đối soát ĐVVC chi tiết | Chưa: mới COD workflow tổng |
| Kế toán đối soát app ↔ POS, trả phí ship nhà | Chưa đủ chi tiết |
| HCNS lương/hợp đồng/đơn từ đầy đủ | Chưa: mới giờ công từ chấm công |
| MKT Ads/lead Inbox, Drive/Sheets số nghiệp vụ sâu | Chưa nguồn sâu |
| Ảnh bill/upload file | Chưa kho file |
| Lọc số theo từng Sale/Ship ("của tôi") từ POS | Chưa: số POS theo shop |

## Thứ tự hoàn thiện đề xuất

1. Vận hành hằng ngày: Kho phiếu/tồn, Ship giữ/quét/xác nhận, Thu ngân COD/partner_fee.
2. Ghi POS khi June cho phép và nối lại cổng POS với đệm dài như trên.
3. Sale báo cáo/KPI, Kế toán đối soát, HCNS lương.
4. Tính năng phụ: MKT/Ads, Drive/Sheets sâu, upload ảnh.

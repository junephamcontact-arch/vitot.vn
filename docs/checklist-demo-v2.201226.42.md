# CHECKLIST v2.201226.42 — THÔNG BÁO ĐÃ ĐỌC, BẢNG NHÂN SỰ, HỦY GIỮ SHIP (LOCAL, CHƯA ĐẨY)

June báo 21/12/2026: thông báo đã đọc một lúc lại chưa đọc; bảng
Nhân sự thừa cột PIN/Key POS; Ship hủy giữ đơn ẩn rồi quay lại
Đơn của tôi. June chưa nghiệm thu máy thật.

## Nguyên nhân gốc và đã sửa

- Thông báo: dataset chung `hr.notifications` có đệm ghi đè danh
  sách `/api/legacy/messages` theo tài khoản bằng bản chưa đọc cũ.
  Đã bỏ đường ghi đè đó; thông báo chỉ còn một nguồn theo tài khoản.
  Lượt nạp đang bay trước khi bấm đọc bị vô hiệu theo số thứ tự;
  id đã đọc được chốt một chiều trong phiên, payload cũ không hạ
  lại thành chưa đọc. Máy chủ đồng bộ cờ đã đọc từ Neon Nhân viên
  trước khi trả danh sách; đọc một tin ghi bền đúng người nhận xong
  mới báo thành công, lỗi trả rõ để giao diện hoàn trạng thái.
- Bảng Nhân sự: bỏ hai cột PIN và Key POS ở renderer chính và các
  renderer trùng còn trong source. Nút PIN, Nhập/Sửa key ở cột Thao
  tác và thông tin trong chi tiết nhân sự vẫn giữ.
- Hủy giữ Ship: trước đây xóa claim trước khi ghi lịch sử hủy giữ,
  lượt nạp hồ/reconcile chen giữa dựng claim lại từ dòng lịch sử
  còn active; dòng lịch sử trùng cũng chỉ được vá một dòng. Nay ghi
  lịch sử hủy giữ cho mọi dòng active trùng trước, ghi bền xong mới
  xóa đúng một claim; reconcile không dựng lại claim đã có hủy giữ
  của cùng lượt. Giao diện chuyển thẻ ngay về Đang đóng hàng (8)
  hoặc Chờ chuyển hàng (9), xóa người giữ/nút xác nhận; payload cũ
  còn xếp ở Đơn của tôi bị chuyển về đúng hồ, không hiện lại.
  Vận đơn hủy gán dùng cùng chốt. Lỗi máy chủ dứt khoát thì thẻ
  quay lại Đơn của tôi và báo lỗi, không báo thành công giả.

## Kiểm chứng

- `npm run check`: đạt 509 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 72 CSS + 438 JS.
- Kiểm tra logic/source: 9/9 đạt (bảng không còn 2 cột, nút PIN/Key
  còn, thông báo một nguồn + chốt đã đọc, hủy giữ ghi lịch sử trước
  xóa claim, reconcile chống hồi sinh, payload stale về hồ).
- Healthz local đúng v2.201226.42, legacyReady=true, legacyError="".
- Chưa đẩy GitHub, chưa deploy, chưa nghiệm thu máy thật.

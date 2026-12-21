# CHECKLIST v2.201226.40 — TRUYỀN NEON HÔM NAY 21/12 (LOCAL, CHƯA ĐẨY)

Ngày: 21/12/2026. June chưa nghiệm thu máy thật. Không đẩy GitHub,
không deploy theo lệnh.

## Số thật hôm nay — điểm mù phải nói rõ
- Live lúc kiểm tra: v2.201226.39, legacyReady=true, legacyError="",
  4 Neon Sale/Kho/Ship/Nhân viên đều configured + ok (healthz
  08:08 Asia/Bangkok, độ trễ probe 198–507ms).
- Endpoint số đo `/api/connections/neon-transfer` trả 401
  NO_SESSION khi không có phiên Admin. Vì vậy KHÔNG có số thật
  MB gửi/nhận, số truy vấn, chức năng tốn nhất, % mốc 100 MB hay
  dự kiến cuối ngày của từng Neon trong báo cáo này — không đoán.
- June/Admin mở Cài đặt → Kết nối & đồng bộ → Cập nhật số đo
  (sau khi bản này live) sẽ thấy đủ từng nguồn + dự kiến cuối ngày.

## Bất thường tìm thấy trong code đo/polling
- Panel số đo tự làm phồng số truyền: mỗi lần mở/bấm Cập nhật,
  máy chủ đếm count(*) mọi bảng của cả 4 Neon và các truy vấn đếm
  đó bị tính vào số truyền vận hành (feature mặc định).
- Panel chưa có dự kiến cuối ngày, chỉ có % mốc hiện tại; chỉ hiện
  1 chức năng tốn nhất.
- Polling còn lại đã có đệm/giãn khi realtime nối: phiếu cân
  Kho 30s/Sale 60s/khác 120s (đứt realtime về 4/10/20s), thông báo
  120s, lịch 15–60s, heartbeat online 30s (không Neon), giám sát
  Ship 4 API mỗi 60s khi realtime nối (20s khi đứt), hồ Ship SSE +
  poll dự phòng 15s chỉ khi SSE đứt. Không thấy vòng poll trùng
  không đệm gây tải Neon liên tục trong code hiện hành.

## Đã sửa local
- Lượt tự đo (đếm bảng/đọc báo cáo) không tính vào số truyền
  vận hành; đếm lưu trữ đệm 10 phút từng Neon, bấm Cập nhật liên
  tục không quét count(*) lại.
- Báo cáo thêm top 3 chức năng tốn nhất từng kỳ.
- Thêm dự kiến cuối ngày từng Neon: nhịp MB/giờ trung bình từ
  00:00 Asia/Bangkok tới lúc đo (tối thiểu 1 giờ), dự kiến tổng
  ngày, % mốc 100 MB và số giờ nữa chạm mốc. Panel hiện ở kỳ
  Hôm nay. Đây là dự kiến theo nhịp hiện tại, không phải số thật;
  giờ cao điểm trưa/tối có thể làm nhịp thật cao hơn buổi sáng.

## Kiểm chứng local
- `npm run check`: đạt 509 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 72 CSS + 438 JS; bundle có
  "Dự kiến cuối ngày".
- Healthz local đúng v2.201226.40, legacyReady=true,
  legacyError=""; endpoint số đo không phiên trả 401 đúng quyền.
- Stub công thức: 30 MB lúc 8,14 giờ → dự kiến 88,5 MB
  (88,5% mốc), chạm mốc sau ~19 giờ.

## Chờ June
- Duyệt đẩy v2.201226.40 rồi mở panel số đo gửi ảnh/số để kết
  luận bất thường thật từng Neon hôm nay; trước đó mọi con số
  MB/truy vấn/tốn nhất đều chưa có bằng chứng.

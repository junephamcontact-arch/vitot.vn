# CHECKLIST v2.221226.24 — HỒ SHIP KHÔNG HIỆN ĐƠN (22/12/2026)

June chụp 15:42 tài khoản Ship mobile: Đơn của tôi (0), Đang đóng hàng (0), Chờ chuyển hàng (0), toast "Chưa tải được, thử lại."

## Nguyên nhân → bằng chứng

- Toast đó chỉ hiện khi `GET /api/legacy/ship-pos/orders` bị reject (400/timeout/mạng) trong `0415-ho-ship-pos-8-9.js`, không phải hồ trống thật; payload rỗng hợp lệ không hiện toast.
- Endpoint hồ chờ tuần tự nhiều phụ trợ Neon Ship không giới hạn thời gian: tra sổ kết quả `shipOutcomeOrderIds` (2 lượt/hồ, truy vấn NOT EXISTS trên `ship_order_history`), snapshot claim, ảnh bằng chứng kèm `dbEnsureShipBillSchema`, đối chiếu chủ ghi chú, xóa claim ma awaited. Neon Ship chậm/pool chờ là cả hồ 400/timeout, client hiện 0/0/0.
- v23 thêm unique index ảnh trong `dbEnsureShipBillSchema`: một DDL lỗi (trùng dữ liệu/khóa/timeout) làm `shipBillSchemaReady` không bao giờ true, mọi lượt sau chạy lại toàn bộ DDL trên đường hồ/ảnh.
- v23 lag metric gửi POST mỗi lượt tải hồ, tranh đường truyền mobile.
- Local giả lập POS 8/9/2 + PG giả: hồ tải được khi phụ trợ nhanh (counts packing 1, waiting 2, mine 1), chứng minh logic hồ/delta không rỗng; lỗi nằm ở phụ trợ chặn endpoint trên Neon thật.

## Sửa v24

- Tra sổ kết quả: giới hạn 2 giây, quá hạn dùng tombstone đã biết, hồ vẫn hiện.
- Snapshot claim giới hạn 2 giây, ảnh bằng chứng 1,5 giây, đối chiếu ghi chú 3 giây; quá hạn bỏ phụ trợ lượt này.
- Xóa claim ma chạy nền, không await trên đường hồ.
- Schema ảnh: unique index lỗi không sập, schema lỗi đánh dấu đã thử, không chạy lại DDL mỗi lượt; migration phụ không chặn hồ.
- Client: lượt hồ đầu lỗi thử lại một lượt đầy đủ `fresh=2` bỏ delta trước khi báo lỗi; lỗi DB vẫn giữ màn cũ lastGood.
- Lag pool giãn mẫu 30 giây.

## Kiểm chứng

- Harness v24 hồ POS 8/9 + Đơn của tôi: PASS, hồ <3,5 giây.
- Hồi quy v18 backend, v19–v23 harness theo báo cáo.
- Chưa nghiệm thu máy Ship thật.

## June/Ship test máy thật

1. Mở tài khoản Ship trong ảnh, hồ hiện đơn 8/9, không toast lỗi.
2. Đơn của tôi đúng đơn đang giữ/ĐÃ GỬI HÀNG.
3. Tắt mạng mở hồ: giữ màn cũ, hiện "Chưa tải được, thử lại.", không mất đơn đang hiện.
4. Bật mạng, kéo làm mới: đơn hiện lại, không nháy/mất cuộn.

## Bổ sung bằng chứng Admin 15:41–15:47

- Giám sát Ship toàn 0, Độ trễ Mở hồ trung vị 40.618ms, 10 mẫu, 10 lỗi tăng dần: hồ treo ~40 giây rồi lỗi, không phải trống thật.
- Gốc cộng dồn: timeout POS 10 giây/lượt HTTP nhưng phiên MCP + phân trang + 2 key + 3 trạng thái + phụ trợ Neon tuần tự; chưa có đệm tốt thì chờ hết.
- Sửa thêm: có đệm hồ tốt trả ngay + làm tươi nền; chưa đệm giới hạn 12 giây; quét ĐÃ GỬI HÀNG phụ giới hạn 6 giây, lỗi trả rỗng không chặn hồ 8/9.
- Nút Kiểm tra 5 Ship v23 chỉ nằm ở bảng Key POS trong Cài đặt/Nhân sự nên Admin ở Giám sát Ship không thấy. v24 thêm nút ngay panel Độ trễ Ship ở Giám sát Ship, gọi cùng kiểm tra tầm nhìn; kiểm tra phụ chỉ chạy khi Admin bấm, hồ chính không chờ.

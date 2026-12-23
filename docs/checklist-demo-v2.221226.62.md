# Checklist v2.221226.62 — Vận đơn–Ship tiết kiệm đường truyền, thao tác mượt

June chốt 23/12/2026: luồng hiện tại tốt, chỉ tối ưu tiết kiệm đường truyền + thao tác mượt không độ trễ. Dữ liệu đẩy lên POS để đo lường; ưu tiên ghi POS nhanh/đúng, app không giữ dữ liệu nặng thừa. Không đổi nghiệp vụ/giao diện. Sửa local, chưa push.

## Đã tối ưu

- **Gỡ khối chết trong `/api/ship-history`**: đoạn copy từ màn Ship đang giữ tham chiếu `date/today/histRows` không tồn tại ở endpoint này, mỗi lượt lịch sử ném lỗi — Giám sát Ship gọi 2 API lịch sử đều hỏng, tốn đường truyền vô ích. Nay lịch sử trả dữ liệu thật như thiết kế.
- **Bỏ `SELECT *` sổ Ship**: lịch sử/chi tiết Vận đơn/xuất/đối soát COD chỉ đọc đúng cột payload (`SHIP_HIST_PUB_COLS`), bỏ cột marketer/hàng chờ/source_key/thời gian tạo thừa qua Neon. Số liệu hiển thị giữ nguyên.
- **Tổng hợp từng Ship** (`ship-history/stats`) chỉ đọc 10 cột cần cộng.
- **Danh sách Ship** đệm RAM 60 giây + một lượt bay chung, bỏ quét DISTINCT toàn sổ mỗi lượt overview/lịch sử.
- **Overview/chi tiết Vận đơn**: Admin + Vận đơn mở Giám sát cùng lúc chỉ một lượt truy vấn Neon dùng chung (gộp lượt đang bay, không đệm số cũ nên không stale).
- **Dọn sổ ngoài cửa sổ**: lọc ứng viên xóa ngay ở DB theo ngày sự kiện, không kéo toàn bộ dòng đã kết thúc về RAM mỗi ngày.
- **Index** `(ship_confirmed_date, ship_id)` + `(claimed_date, ship_id)` cho truy vấn cửa sổ theo Ship.
- **Chuyển tab Ship** (Đơn của tôi/Đang đóng/Chờ chuyển): vẽ ngay từ đệm; SSE đang nối + hồ vừa nạp dưới 30 giây thì không gọi thêm lượt hồ, delta tự đẩy thay đổi. Thao tác giữ/hủy/xác nhận giữ nguyên khóa bấm đúp + claim nguyên tử + ghi POS key riêng như cũ.
- Giữ nguyên: luồng cũ + hố chờ Vận đơn v60, retention sổ Ship/COD 7 ngày, ảnh bill Drive 3 ngày, nhịp polling/delta hiện có (không tăng).

## Ghi nhận đơn giao thành công 3 ngày có nặng không

Không nặng. Ước tính Ship nhà giao thành công 60–120 đơn/ngày:

- 3 ngày: **180–360 dòng** sổ.
- Lưu Neon: khoảng **0,26–0,53 MB** (dòng rộng ~1,5 KB).
- Đọc overview toàn cửa sổ 3 ngày: khoảng **62–123 KB/lượt**; chi tiết khoảng 123–246 KB/lượt.
- Phần nặng thật là ảnh bill trên Drive (giữ 3 ngày) và lượt đọc POS nền, không phải dòng ghi nhận giao thành công. Sổ hiện giữ 7 ngày theo chốt cũ, vẫn chỉ khoảng 0,6–1,3 MB.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.62/harness.mjs`: 20 PASS, 0 FAIL.
- `npm run check`: 541 file/13 bộ phận. `npm run build`: 200 lượt màn, 85 CSS + 456 JS.
- Chưa push/deploy, chưa nghiệm thu máy thật.

## June nghiệm thu sau khi bản lên

1. Vận đơn đẩy hố chờ, Ship chụp/giữ/hủy/xác nhận như cũ, không chậm hơn.
2. Chuyển 3 tab Ship qua lại: hiện ngay, không chờ tải.
3. Giám sát Ship mở cùng lúc Admin + Vận đơn: số khớp, chi tiết/lịch sử hiện đủ.
4. Panel truyền Neon Ship mốc 12:00/17:00/21:00 so mốc 100 MB/ngày.

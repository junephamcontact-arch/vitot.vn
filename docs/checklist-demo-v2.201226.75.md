# Checklist v2.201226.75

## Phân tích bảng Theo từng ship còn dòng tổng 0
- Bảng luôn dựng đủ 5 ship nhà + Ahamove từ `NAMES` trong `0423-giam-sat-ship-hom-nay.js`; `shipMonVisible` chỉ lọc theo ship được chọn và từ khóa tìm, chưa lọc ship không có đơn trong kỳ.
- Vì vậy Hoàng và Ahamove tổng 0 vẫn hiện dòng toàn số 0, làm bảng dài và khó nhìn.
- Phương án chọn: lọc ngay tại `shipMonVisible` — một chỗ dùng chung cho bảng, thẻ tổng và xuất Excel — thay vì ẩn riêng ở renderer để số tổng/xuất file không lệch bảng.
- Chỉ ẩn sau khi dữ liệu của kỳ đã nạp xong (`cache[period]` có dữ liệu). Khung 0 tạm trong lúc chờ nạp nền vẫn giữ nguyên để màn không nháy trống rồi hiện lại, đúng yêu cầu dữ liệu chạy nền/cập nhật nền mượt của June.
- Dòng tổng 0 nhưng còn COD/phí vẫn hiện: đó là lệch dữ liệu cần nhìn thấy, ẩn đi sẽ giấu tiền khỏi tổng bảng và xuất Excel.

## Đã sửa
- `src/app/data/0423-giam-sat-ship-hom-nay.js`: `shipMonVisible` ẩn dòng `total=0` và `cod=0` và `fee=0` sau khi kỳ đã nạp; áp dụng cả khi chọn riêng ship đó hoặc tìm theo tên.
- Không đổi giao diện, không tăng lượt gọi POS/Neon, không đụng backend/POS.

## Kiểm chứng local
- Logic mock nguồn giám sát: 8/8 đạt (chưa nạp giữ khung 6 dòng; Hoàng tổng 0 ẩn; Ahamove tổng 0 ẩn; ship có đơn/đang giữ/hủy giữ vẫn hiện; tổng 0 còn COD vẫn hiện; chọn riêng/tìm tên ship tổng 0 vẫn ẩn; kỳ chưa nạp giữ khung).
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 443 JS.
- Healthz local: version=v2.201226.75, legacyReady=true, legacyError="".
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

## Nghiệm thu
- [ ] Mở Giám sát Ship hôm nay: Hoàng/Ahamove không có đơn thì không hiện dòng trong bảng Theo từng ship.
- [ ] Ship có đơn, đang giữ hoặc hủy giữ vẫn hiện đúng số; dòng TỔNG khớp các dòng còn hiện.
- [ ] Đổi kỳ Hôm qua/7 ngày/Tháng này: chỉ ship có đơn trong kỳ mới hiện, màn không nháy trống khi đang nạp nền.
- [ ] Xuất Excel giám sát ship không còn dòng ship tổng 0.

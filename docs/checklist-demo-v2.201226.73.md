# Checklist v2.201226.73

## Phân tích
- Biểu đồ Tổng quan Vận đơn do lớp biểu đồ dùng chung tự chèn (`vandon:tong-quan-dvvc` và `admin:vh-van-don`, cấu hình "Khối lượng điều phối" từ KPI), không nằm trong file màn Vận đơn riêng; xóa cấu hình mà không khóa thì đường dự phòng KPI/bảng vẫn vẽ lại.
- Biểu đồ Giám sát Ship trước đây lấy cột Tổng đơn, trong đó có Đã gửi hàng/Hủy giữ/Đang giữ chưa xác nhận kết quả; Admin vào Giám sát Ship còn đi đường dự phòng.
- Phương án chọn: khóa bỏ biểu đồ đúng 2 màn tổng quan Vận đơn; biểu đồ Giám sát Ship chỉ cộng ĐÃ NHẬN/HỦY/HOÀN/HOÀN 1 PHẦN theo kỳ ngày đang chọn, không dự phòng lấy Tổng đơn. Bảng vận hành giữ đủ cột để điều phối. Không đụng file phiếu cân/quét cân.

## Đã sửa
- `SKIP_KEYS`: `vandon:tong-quan-dvvc`, `admin:vh-van-don` không chèn biểu đồ, kể cả dự phòng.
- `confirmedShipSeries`: cộng đúng 4 cột kết quả đã xác nhận theo từng ship, bỏ dòng TỔNG, ship chỉ có đơn chưa xác nhận không vào danh sách biểu đồ.
- Biểu đồ đổi tên "Đơn đã xác nhận theo ship" cho cả Vận đơn và Admin/Giám đốc; biểu đồ Kết quả giao giữ 4 kết quả đã xác nhận.
- Chưa có đơn đã xác nhận trong kỳ: hiện "Chưa có đơn đã xác nhận trong kỳ", không lấy đơn chưa xác nhận thay thế.

## Kiểm chứng local
- Logic/source mock: 10/10 đạt (Sơn tổng 20 chỉ tính 10 đã xác nhận; Chiến chỉ có đơn chưa xác nhận bị loại; dòng TỔNG bị loại).
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS; bundle không còn cấu hình biểu đồ Tổng quan Vận đơn.
- `npm run check`: 518 file, registry 13 bộ phận.
- Healthz local: version=v2.201226.73, legacyReady=true, legacyError="".
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

## Nghiệm thu
- [ ] Tổng quan Vận đơn và Admin Vận đơn: không còn biểu đồ, 5 số chính/bảng giữ nguyên.
- [ ] Giám sát Ship Hôm nay/Hôm qua/7 ngày/Tháng này: biểu đồ chỉ đơn đã xác nhận kết quả trong kỳ, Đã gửi/Hủy giữ/Đang giữ không vào biểu đồ nhưng vẫn ở bảng.
- [ ] Kỳ chưa có đơn đã xác nhận: biểu đồ trống đúng thông báo, không hiện đơn chưa xác nhận.

## Quét số cân OpenCV.js → Gemini → nhập tay (June chốt)
- Chỉ quét trọng lượng kg, không đơn giá/thành tiền. 3 ảnh thật VICHITA V600-30KG: 0,890 / 1,765 / 0,435 kg.
- OpenCV nguyên mẫu đúng thuật toán app: tìm đúng khung TRỌNG LƯỢNG cả 3, nhưng 7 đoạn đơn độc sai chữ số thứ 3 dù điểm 0,85–0,89 (loang LED tạo nét giả 3→9, 6→8, 9→8) nên cổng nhận cực chặt (điểm ≥0,88, nét bật ≥0,30, nét tắt ≤0,18, cách biệt ≥0,02); không qua cổng thì Gemini quyết định.
- Gemini ảnh 1024px JPEG ~95–116KB: đúng 0,890 conf 0,99 và 0,435 conf 0,95; ảnh 1,765 bị 503/timeout lúc thử, chưa kết luận. Backend đổi sang model đã chứng minh gemini-3.5-flash-lite → gemini-3.5-flash, timeout 12 giây/model, khóa chỉ ở env Render.
- OpenCV.js gốc 10,4MB nạp lười từ CDN chính thức khi chụp ảnh cân, cache trình duyệt; lỗi/quá 15 giây bỏ qua sang Gemini, không chặn chụp/lưu Drive.
- Lớp `0448-quet-so-can-opencv-gemini.js`: máy chỉ điền sẵn ô kg + trạng thái ngắn, không tự lưu, không ghi đè số gõ tay; không quét được hiện “Chưa quét được cân, nhập tay.”
- Lưu cân kèm machineQty/machineConf/machineSource; backend lưu `machine_qty/machine_conf/machine_source` + nguồn quét trong sự kiện phiếu để đo tỉ lệ đúng.
- Kiểm chứng: logic 12/12 (7 đoạn tổng hợp 0,890/1,765/0,435/2,500 đúng); check 518 file/13 bộ phận; build 200 lượt màn, 75 CSS + 443 JS; healthz local v2.201226.73 legacyReady=true.
- Nghiệm thu máy thật: chụp ảnh cân ô kg tự điền đúng, sửa được, chưa Lưu chưa ghi phiếu; ảnh lóa/nghiêng nhập tay lưu bình thường; thử 20–30 ảnh thật đo tỉ lệ trước khi bỏ bước Kho kiểm tra số.

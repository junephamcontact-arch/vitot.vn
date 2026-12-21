# Checklist v2.201226.76

## Phân tích quét mã cân không đọc được
- Cổng OpenCV 7 đoạn cực chặt từ chối gần như mọi ảnh thật vì loang LED: 3 ảnh thật 0,890 / 1,765 / 0,435 kg đều sai chữ số dù điểm cao. Vì vậy thực tế toàn bộ phụ thuộc Gemini.
- Luồng cũ nạp OpenCV.js CDN 10,4MB và chờ tối đa 15 giây trước khi gọi Gemini; lần đầu trên điện thoại chậm, sau đó Gemini còn có thể thử 2 model, tổng chờ rất lâu và Kho tưởng không đọc được.
- Gemini cũ chỉ nhận ảnh toàn cảnh 1024px: ô TRỌNG LƯỢNG nhỏ, hàng/dây đỏ trên cân gây nhiễu; lỗi Gemini bị client nuốt thành một thông báo chung, không audit nên không biết thiếu khóa/hết hạn mức/model lỗi/độ tin cậy thấp.
- Model đầu trả độ tin cậy thấp vẫn bị trả ngay, không thử model dự phòng; ảnh điện thoại còn có thể lệch hướng EXIF khi vẽ canvas.

## Phương án chọn
- Bỏ chờ OpenCV CDN. Định vị LED đỏ thuần JS trên canvas 960px ngay trên điện thoại, giải mã 7 đoạn vẫn giữ cổng chặt để không điền sai kg.
- Khung LED tìm được cắt phóng to gửi Gemini trước, ảnh toàn cảnh gửi cuối trong cùng một lượt; prompt chỉ đọc ô TRỌNG LƯỢNG dạng x.xxx, bỏ đơn giá/thành tiền.
- Gemini độ tin cậy thấp/không đọc được thì thử model dự phòng; mọi lượt quét ghi audit kết quả/lý do/model/số ảnh, không ghi ảnh hay khóa.
- Ảnh chụp điện thoại vẽ theo hướng EXIF; form bị vẽ lại trong lúc quét thì tìm lại ô kg trước khi điền.

## Đã sửa
- `0448-quet-so-can-opencv-gemini.js`: mặt nạ LED đỏ + thành phần liên thông + gom khung + xếp hạng ứng viên thuần JS; bỏ `loadOpenCv/opencvRead` và CDN; gửi tối đa 2 ảnh cắt + 1 ảnh toàn cảnh; lưu chẩn đoán lượt quét vào `window.__vtWeighScanLast`.
- Backend `weighReadScale`: nhận `dataUrls` tối đa 3 ảnh, prompt theo thứ tự ảnh cắt/toàn cảnh, thử model dự phòng khi conf < 0,7 hoặc không đọc được, audit lượt quét.
- Không tự lưu phiếu, không ghi đè số Kho gõ tay; không quét được vẫn hiện “Chưa quét được cân, nhập tay.”

## Kiểm chứng local
- 3 ảnh thật: định vị đúng khung TRỌNG LƯỢNG cả 3 trong 76–118ms ở canvas 960px; 7 đoạn đọc sai nên cổng chặt từ chối cả 3, chuyển Gemini với ảnh cắt phóng to thay vì điền sai.
- `npm run check` và `npm run build`: xem report v76.
- Healthz local: version=v2.201226.76, legacyReady=true, legacyError="".
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật. Nếu live vẫn không đọc được, audit “Cân hàng — quét số cân” sẽ chỉ rõ lý do Gemini.

## Nghiệm thu
- [ ] Kho chụp ảnh cân: ô kg tự điền trong vài giây, không chờ nạp thư viện.
- [ ] Ảnh 0,890 / 1,765 / 0,435 kg đọc đúng hoặc báo nhập tay, không điền sai số.
- [ ] Ảnh nghiêng/lóa: nhập tay lưu bình thường.
- [ ] Admin xem audit lượt quét để biết model/lý do nếu Gemini lỗi.

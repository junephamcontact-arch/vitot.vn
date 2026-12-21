# Checklist v2.201226.77

## Phân tích
- June chốt không cho nhập tay; quét cân phải đọc được, chưa đọc được thì chụp lại.
- Kiểm chứng thật 21/12/2026 bằng khóa Gemini connector: `gemini-3.5-flash-lite` đọc đúng 3/3 ảnh thật 0,890 / 1,765 / 0,435 kg, confidence 0,99, thời gian 2,53 / 7,33 / 2,50 giây với ảnh cắt ô TRỌNG LƯỢNG + ảnh toàn cảnh.
- `gemini-3.5-flash` trả 503 ở 2/3 ảnh cùng lượt thử, nên không thể chỉ dựa model thường; khóa connector còn hạn mức lúc thử. Khóa trên Render có thể khác khóa connector, cần Admin bấm Kiểm tra đọc số nếu live báo invalid_key/not_configured/quota.
- Cổng 7 đoạn vẫn từ chối ảnh thật do loang LED để tránh điền sai; Gemini là đường đọc chính.

## Đã sửa
- Ô kg khóa chỉ đọc ngay khi mở/chạm form Cân hàng; nhãn “Số kg máy quét”, placeholder “Chụp ảnh cân để quét”.
- Chụp ảnh xong tự quét; lỗi tạm thời tự quét lại tối đa 3 lượt, hiện “Đang quét lại lần n/3…”.
- Backend thử lần lượt `gemini-3.5-flash-lite` → `gemini-flash-lite-latest` → `gemini-3.1-flash-lite` → `gemini-3.5-flash`; conf ≥0,7 nhận ngay, conf thấp cần 2 model đồng thuận cùng số mới nhận.
- Chưa quét được: hướng dẫn chụp thẳng màn hình cân gần hơn rồi chụp lại; khóa/hạn mức lỗi thì báo Admin. Không còn hướng dẫn nhập tay.
- Máy chủ chặn lưu phiếu cân nếu thiếu số máy quét/nguồn/độ tin cậy hoặc số lưu lệch số máy quét.

## Kiểm chứng local
- Logic/source: 9/9.
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 443 JS.
- Healthz local: version=v2.201226.77, legacyReady=true, legacyError="".
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

## Nghiệm thu
- [ ] Kho mở Cân hàng: ô kg không gõ được.
- [ ] Chụp ảnh cân: tự điền đúng kg, Kho kiểm tra rồi Lưu.
- [ ] Ảnh mờ/nghiêng: app tự quét lại, chưa được thì yêu cầu chụp lại, không cho lưu số tự gõ.
- [ ] Nếu báo máy quét chưa sẵn sàng: Admin kiểm tra GEMINI_API_KEY/hạn mức trên Render.

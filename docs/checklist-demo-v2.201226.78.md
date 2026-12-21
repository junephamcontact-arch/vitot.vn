# Checklist v2.201226.78

## Phân tích
- June chốt camera quét cân trực tiếp như mã vạch: quét được số ổn định thì ấn Chụp là xong, tối ưu ít sửa, không nhập tay.
- Ảnh thật IMG_2028.jpeg: ô TRỌNG LƯỢNG 0,890 kg đọc rõ bằng mắt; 7 đoạn máy vẫn có thể sai do loang LED nên không dùng làm đường chốt duy nhất.
- Phương án chọn: camera sau trực tiếp + khung ngắm TRỌNG LƯỢNG + định vị LED đỏ trên điện thoại + Gemini đọc ảnh cắt liên tục có tiết lưu; số ổn định mới mở nút Chụp.

## Đã sửa
- Bấm Chụp ảnh trong form Cân hàng mở camera quét trực tiếp toàn màn hình, khung ngắm và số kg lớn.
- Quét khung hình mỗi 650ms; chỉ gọi Gemini khi thấy LED, một lượt tại một thời điểm, cách nhau tối thiểu 1,6 giây, tối đa 12 lượt rồi tự quét tiếp sau 4 giây.
- Số ổn định khi 2 lượt cùng số, hoặc Gemini conf ≥0,97 và khung LED đứng yên 3 khung hình; khung chuyển xanh, nút Chụp mở, rung nhẹ.
- Số/khung đổi sau khi ổn định thì khóa Chụp và quét lại, tránh chụp số cũ.
- Ấn Chụp: giữ đúng khung hình đã đọc số làm ảnh bằng chứng, điền kg máy quét, đóng camera, ảnh đi tiếp luồng Drive/phiếu cân cũ; không quét lại trùng.
- Camera bị chặn/không có HTTPS: quay về chụp ảnh hệ thống cũ, vẫn quét sau chụp và không nhập tay.
- Đóng camera/ẩn tab dừng stream ngay.

## Kiểm chứng local
- Logic/source: 12/12.
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 443 JS.
- Healthz local: version=v2.201226.78, legacyReady=true, legacyError="".
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

## Nghiệm thu
- [ ] Kho bấm Chụp ảnh: camera sau mở, đưa ô TRỌNG LƯỢNG vào khung.
- [ ] Số kg hiện lớn, ổn định thì khung xanh và nút Chụp mở.
- [ ] Ấn Chụp: kg tự điền, ảnh cân hiện trong form, bấm Lưu là xong.
- [ ] Đổi số cân sau khi ổn định: nút Chụp khóa lại và quét số mới.

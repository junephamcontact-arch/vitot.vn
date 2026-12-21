# Checklist v2.201226.81

## Phân tích quét mã cân không hoạt động (sau v78–v80)
- Gốc 1 (chạm icon): nút Chụp ảnh chứa icon SVG (`ic("camera")`); handler kiểm tra `e.target.id==="photoCapture"` nên chạm vào icon thì target là svg/use, handler bỏ qua, rơi về camera hệ thống — camera quét trực tiếp không mở. Chạm phần chữ mới mở.
- Gốc 2 (cổng LED chặn Gemini): `tickLive` không định vị được LED đỏ là return ngay, không bao giờ gọi Gemini, không audit. Ảnh tĩnh thật IMG_2028.jpeg (0,890 kg) mô phỏng redMask 720×960: raw 8.033, eroded 5.779, khung TRỌNG LƯỢNG 176,610–284,659 (ratio 2,2, cao 5,1%) qua lọc live; nhưng video trực tiếp phơi sáng/rung làm LED lóa trắng (r−g nhỏ) thì candidates rỗng và quét đứng im "Chưa thấy số cân".
- Gốc 3 (treo + đốt hạn mức): mỗi lượt live gửi 3 ảnh, backend thử tới 4 model × 12 giây = 48 giây > client abort 40 giây; màn quét treo "Đang quét", gọi lặp đốt quota Gemini tới 429 rồi chết hẳn.
- Gốc 4 (quyền camera im lặng): getUserMedia lỗi (chặn quyền/không camera sau) đóng overlay im lặng mở file input, Kho không biết lý do; thiếu `video.play()`.
- Gốc 5 (chốt số chậm): boxStable không tăng trong lúc Gemini busy nên conf 0,99 hiếm khi sẵn sàng sau 1 lượt, phải chờ lượt 2.
- Healthz live trước sửa: v2.201226.80, legacyReady=true; GEMINI_API_KEY có/không chưa lộ trong healthz nên chưa kết luận khóa Render từ ngoài — v81 bổ sung presence (chỉ tên/có-không).
- Phương án: (A) chỉ sửa chạm icon — vẫn chết khi LED lóa; (B) sửa chạm + fallback cắt khung ngắm gửi Gemini + 1 ảnh/lượt live + backend live 2 model×8 giây + báo lỗi quyền rõ + chốt 1 lượt conf cao khi khung đứng yên — chọn B; (C) bỏ Gemini chỉ 7 đoạn — đã kiểm chứng đọc sai chữ số, không chọn.

## Đã sửa
- `0448-quet-so-can-opencv-gemini.js`: click dùng `closest("#photoCapture")`; không có LED candidate thì cắt vùng khung ngắm giữa màn hình gửi Gemini; mỗi lượt live 1 ảnh; `video.play()`; lỗi camera hiện rõ trên màn quét kèm nút Chụp ảnh hệ thống; khung đứng yên ≥1,2 giây + conf ≥0,97 chốt ngay 1 lượt; 12 lượt chưa đọc được nghỉ 15 giây bảo vệ hạn mức rồi quét tiếp; diag `window.__vtWeighLiveDiag` (candidates/reads/stableQty/ready).
- `backend/app-cu/server.js`: lượt live tối đa 2 model × 8 giây, conf thấp trả ngay cho client quét khung kế tiếp; audit ghi "(camera trực tiếp)" kèm kết quả/lý do/model.
- `server.js`: healthz `legacyEnv` thêm `GEMINI_API_KEY`/`GEMINI_MODEL` (chỉ có/không, không giá trị) để Admin kiểm tra khóa Render.
- Không nhập tay giữ nguyên; ô kg khóa chỉ đọc; ấn Chụp khi khung xanh lưu ảnh + số quét như v78.

## Kiểm chứng local
- Logic/source: 11/11 đạt (closest icon, fallback khung ngắm, 1 ảnh live, live flag/timeout, lỗi camera hiện rõ, video.play, boxSince, cooldown quota, diag, backend 2 model×8s, audit live).
- `npm run check`: 521 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 76 CSS + 444 JS.
- Healthz local: version=v2.201226.81, legacyReady=true, legacyError="".
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

## Nghiệm thu
- [ ] Chạm đúng icon Chụp ảnh trong Cân hàng: mở camera quét trực tiếp toàn màn hình.
- [ ] Đưa ô TRỌNG LƯỢNG vào khung, giữ yên: số kg hiện, khung xanh, nút Chụp mở trong vài giây; ấn Chụp kg tự điền kèm ảnh.
- [ ] LED lóa/che một phần: app vẫn quét qua khung ngắm, không đứng im "Chưa thấy số cân".
- [ ] Chặn quyền camera: thấy thông báo rõ + nút Chụp ảnh hệ thống; bật quyền lại quét trực tiếp được.
- [ ] Nếu vẫn không đọc: Admin mở Cài đặt → Kiểm tra đọc số (khóa/hạn mức Gemini trên Render) và xem audit "quét số cân (camera trực tiếp)" + `__vtWeighLiveDiag`/`__vtWeighScanLast`.

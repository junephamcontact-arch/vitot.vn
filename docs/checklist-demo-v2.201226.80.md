# Checklist v2.201226.80

## Phân tích cân đồ vẫn chưa có loa (sau v74)
- Phiếu cân tới Kho qua `/api/legacy/weigh` (Neon Kho), phiếu chưa Nhận cân (`ack_by=''`, dòng `waiting`) vào `announceWeigh`; điểm nghẽn còn lại ở phát tiếng phía thiết bị, không phải phiếu không tới.
- Gốc 1: hai AudioContext riêng (0404 loa cân, 0408 loa quét mã). Context của 0404 tạo lúc poll ngoài cử chỉ chạm nên kẹt `suspended`, `resume()` không chạy, chuông im; `unlockAudio` còn tự ghi `audioReady=true` bất kể context có chạy hay không.
- Gốc 2: loa chỉ phát khi `state.dept="kho"`. Admin/Giám đốc/Quản trị Admin mở màn Phiếu cân trong giao diện Admin (`phieu-can-admin`) không bao giờ nghe, June kiểm tra trên máy Admin thấy im hẳn.
- Gốc 3: Chrome hay kẹt `speechSynthesis` ở trạng thái `paused` không bắn `onend`; câu đọc dài liệt kê sản phẩm càng dễ kẹt. Máy không có giọng tiếng Việt thì giọng đọc có thể im/rất khó nghe, chuông phải là tiếng báo chính.
- Gốc 4: màn hình thiết bị Kho tắt/tab ẩn thì poll dừng (`document.hidden`), không có wake lock giữ màn hình khi còn phiếu chờ.
- Phương án thử đã cân nhắc: (A) chỉ sửa hàng chờ TTS — vẫn phụ thuộc giọng máy; (B) chuông WebAudio dùng chung context mở trong cử chỉ + TTS ngắn có resume chống kẹt + Admin mở phiếu cân cũng nghe + wake lock khi còn phiếu chờ — chọn B, không tăng poll POS/Neon, không đổi giao diện; (C) audio tạo từ máy chủ — nặng/chậm, không chọn.

## Đã sửa
- `0404-phieu-can-neon-thong-bao-doc-ben.js`: một `window.__vtAudioCtx` dùng chung, tạo/resume + xung mở khóa ngay trong cử chỉ chạm/phím; chuông 3 nốt là tiếng báo chính; `audioReady` chỉ đúng khi context thật sự `running`.
- Thiết bị nghe loa: tài khoản Kho mọi màn; Admin/Giám đốc/Quản trị Admin khi đang mở màn phiếu cân/Kho. Sale/Ship không nghe loa Kho; Admin màn khác không nghe.
- Câu đọc rút ngắn "Có X đơn chờ cân. Phiếu … Sale …", `speechSynthesis.resume()` trước khi đọc và định kỳ 4 giây khi đang đọc, `onvoiceschanged` xử lí lại hàng chờ, câu phiếu chờ không bỏ sau 3 lần lỗi.
- Wake lock màn hình khi còn phiếu chờ cân trên thiết bị nghe loa, nhả khi hết phiếu; quay lại tab thì resume audio + đọc hàng chờ + nạp phiếu ngay.
- `0408-phieu-gon-loa-tu-mo-nut-ngan.js`: loa quét mã dùng chung context với loa cân.
- Chẩn đoán nhanh trên máy thật: `window.__vtWeighSpeakerDiag` (dept/screen/pending/queue/unlocked/ctxState/policyOff/lastError/voices).
- Admin tắt Loa Kho trong Cài đặt vẫn im hẳn; phiếu đã Nhận cân không nhắc; banner/toast giữ nguyên.

## Kiểm chứng local
- Logic mock trình duyệt: 14/14 đạt (Kho đọc + chuông; Admin phiếu cân nghe, Admin màn khác/Sale không nghe; đã nhận/tắt loa im; chưa chạm giữ hàng chờ, chạm đầu tiên đọc ngay, một AudioContext; không giọng vi vẫn báo tiếng; resume chống kẹt).
- `npm run check`: 521 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 76 CSS + 444 JS.
- Healthz local: version=v2.201226.80, legacyReady=true, legacyError="".
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

## Nghiệm thu
- [ ] Máy Kho mở app, chạm màn hình một lần, Sale tạo phiếu: chuông + loa đọc "Có 1 đơn chờ cân" ngay, chưa Nhận cân nhắc lại theo chu kỳ.
- [ ] Máy Admin mở Phiếu cân, Sale tạo phiếu: nghe chuông/loa như máy Kho; sang màn khác không nghe.
- [ ] Kho bấm Nhận cân: loa dừng nhắc phiếu đó.
- [ ] Thiết bị để yên còn phiếu chờ: màn hình không tự tắt (wake lock); tắt/bật lại Loa Kho trong Cài đặt Admin đúng im/đọc.
- [ ] Nếu vẫn im: kiểm tra âm lượng/gạt im lặng thiết bị, công tắc Loa Kho trong Cài đặt, và `__vtWeighSpeakerDiag` (ctxState/policyOff/lastError).

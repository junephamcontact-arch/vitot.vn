# Checklist v2.201226.34 — Vào/ra ca tức thì + hàng chờ bền

June 20/12/2026: Phạm Nhật vào ca phản hồi rất chậm, ra ca báo
"Chưa ra ca được: Máy chủ trả lỗi 502" (vào 19:06, bấm ra 19:07).

## Nguyên nhân

- Client chờ GPS tối đa 4 giây mới gửi lượt chấm, không hiện kết
  quả ngay; lỗi mạng/502 là mất lượt chấm, phải bấm lại.
- Backend mỗi lượt vào/ra ca DELETE + INSERT lại TOÀN BỘ bảng
  attendance trên Neon, rồi chờ ghi bằng chứng + xét cờ +
  thông báo xong mới trả lời. Neon chậm là chạm timeout 25 giây
  của lớp ngoài, thành lỗi 502 dù lượt chấm có thể đã ghi.

## Đã sửa

- Bấm Vào ca/Ra ca hiện giờ ngay trên màn hình (tức thì), ghi
  hàng chờ bền trên máy theo tài khoản rồi gửi nền.
- GPS chỉ chờ tối đa 800ms, ưu tiên vị trí đệm 2 phút.
- Mất mạng/502: giữ nguyên lượt chấm trong hàng chờ, tự gửi lại
  giãn dần (2s→60s) với đúng giờ bấm gốc; tải lại app/vào lại
  vẫn hiện và gửi tiếp; có mạng lại gửi ngay.
- Máy chủ nhận giờ bấm gốc (hôm nay/hôm qua, không tương lai
  quá 5 phút); gửi trùng lượt đã ghi trả thành công, không lỗi.
- Backend ghi đúng MỘT dòng attendance (UPSERT theo tên+ngày),
  không xóa/ghi lại toàn bảng.
- Bằng chứng GPS/IP, cờ chấm công và thông báo dừng định vị
  chạy hàng chờ nền có thử lại, không chặn đáp vào/ra ca.

## Kiểm chứng local

- Stub hàng chờ: bấm Ra ca hiện giờ ngay, lượt đầu 502 vẫn giữ
  hàng chờ (attempts=1), gửi lại đúng giờ gốc + đúng mã lượt,
  thành công thì hàng chờ rỗng — PASS.
- `npm run check`: đạt 507 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 71 CSS + 436 JS.
- Healthz local: `v2.201226.34`, `legacyReady=true`,
  `legacyError=""`.
- Chưa đẩy GitHub/deploy. June chưa nghiệm thu máy thật.

## June nghiệm thu máy thật

- [ ] Phạm Nhật bấm Ra ca: hiện giờ ra ngay, không báo 502.
- [ ] Vào ca phản hồi tức thì, không chờ GPS.
- [ ] Tắt mạng bấm chấm, bật mạng lại: tự ghi đúng giờ đã bấm.
- [ ] Tải lại app sau chấm: giờ vào/ra giữ nguyên.

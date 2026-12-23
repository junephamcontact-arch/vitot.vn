# Checklist v2.221226.59 — Vận đơn gán đơn cho Ship

June báo Vận đơn không gán được đơn cho Ship. Phân tích/sửa local, chưa push, không gán đơn thật.

## Nguyên nhân gốc

- Đơn chưa gán (partner rỗng) nằm ngoài tầm nhìn Key POS riêng của Ship nhận. Bằng chứng Kiểm tra 5 Ship 23/12/2026: Sơn/Dần key đọc POS đạt nhưng hồ 8/9 thấy 0/4 đơn so key đọc hồ.
- Endpoint gán bản cũ đọc thẻ đơn bằng đúng key Ship nhận nên thẻ luôn rỗng, mọi lượt gán bị bỏ qua với lý do sai "Đơn không còn ở Đang đóng hàng/Chờ chuyển hàng" — kể cả gán cho Sơn/Dần key đạt.
- Lỗi hiển thị generic che nguyên nhân thật: chưa key/không giải mã được, key 401, sai trạng thái, ghi ghi chú POS lỗi quyền đều hiện câu chung.

## Đã sửa (tối thiểu, không tăng truyền)

- Đọc thẻ/trạng thái/ghi chú hiện tại khi gán bằng key Ship đọc hồ (chỉ đọc, đúng chốt key đọc hồ) — vẫn 1 lượt đọc/đơn như cũ; dự phòng key Ship nhận/đệm hồ khi key đọc hồ lỗi.
- Claim nguyên tử Neon Ship + ghi dòng `Ship: tên - SĐT` vào ghi chú nội bộ vẫn bằng Key POS riêng của Ship nhận; không key Admin/chung, không ghi ĐVVC/partner. Ghi ghi chú lỗi thì hoàn claim, đơn quay hồ chung.
- Key Ship nhận xét theo người (alias ID/tên) như đường ghi ghi chú.
- Chỉ gán đơn Đang đóng hàng (8)/Chờ chuyển hàng (9). Đơn Đã gửi hàng (2)/trạng thái khác báo rõ trạng thái thật, không gán.
- Lý do bỏ qua nêu tên Ship + nguyên nhân thật: chưa có Key POS dùng được (Chiến/Bảo không giải mã được), Key POS không còn hiệu lực (Hoàng 401), ghi ghi chú lỗi quyền/khác hiện nguyên văn đã lọc.

## Ship nào gán được (theo trạng thái key 23/12/2026)

- Gán được: Sơn, Dần (key riêng đạt; quyền ghi ghi chú chưa kiểm chứng trên đơn thật).
- Chưa gán được: Chiến, Bảo (bản ghi key không giải mã được — June nhập lại Key POS riêng tại Cài đặt → Kết nối), Hoàng (key POS trả 401 — nhập lại key còn hiệu lực). Sau nhập lại bấm Kiểm tra 5 Ship.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.59/harness.mjs`: 21 PASS, 0 FAIL.
- `npm run check`: 541 file/13 bộ phận. `npm run build`: 200 lượt màn, 85 CSS + 456 JS.
- Chưa push/deploy, chưa gán đơn thật, chưa nghiệm thu máy thật.

## June nghiệm thu sau khi bản lên

1. Vận đơn gán 1 đơn Chờ chuyển hàng cho Sơn và 1 đơn cho Dần: gán thành công, đơn vào Đơn của tôi đúng người, ghi chú POS có dòng Ship.
2. Gán cho Chiến/Bảo/Hoàng trước khi nhập lại key: báo rõ tên Ship + chưa có key dùng được/key không còn hiệu lực, đơn ở lại hồ chung.
3. Đơn đã Đã gửi hàng không hiện ở Điều phối; nếu gán qua đường khác báo rõ trạng thái Đã gửi hàng.

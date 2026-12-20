# Checklist v2.201226.26 — ĐÃ GỬI HÀNG bỏ chặn ảnh, nút đã hiện là xác nhận xong

Ngày: 20/12/2026. Trạng thái: xong local, chưa đẩy GitHub/deploy. June chưa nghiệm thu máy thật.

## Lỗi June báo

- Đơn 251666 ĐÃ GỬI HÀNG, giữ bằng nút chưa chụp ảnh: thẻ hiện 4 nút Đã nhận/Hủy/Hoàn/Hoàn 1 phần nhưng bấm báo "Đơn giữ bằng nút Giữ đơn chưa chụp ảnh".
- June chốt cứng: đã hiện nút xác nhận là xong, không bị chặn bất kỳ điều kiện phụ nào.

## Nguyên nhân

- Client v25 mở nút cho đơn POS 2, nhưng backend `shipClaimResultGate` không biết trạng thái POS nên vẫn trả `PROOF_REQUIRED` cho claim reserve chưa ảnh ở confirm/outcome/offline.
- Client còn khóa chờ gắn ảnh (`proofAttachRequired`, `proofSignalWait`) và handler kiểm tra lại điều kiện phụ trước khi mở hộp xác nhận.

## Đã sửa

- [x] POS ĐÃ GỬI HÀNG (2): bỏ chặn ảnh toàn Ship — giữ bằng nút chưa chụp, ảnh đang tải nền, mất kết nối gắn ảnh đều xác nhận được; thẻ hồ trả `proofRequired=false`, `resultReady=true`.
- [x] Backend gate nhận trạng thái POS; khi sắp chặn vì ảnh thì kiểm chứng POS thật (đệm hồ, key Ship/key đồng bộ, snapshot sổ Ship), đúng POS 2 thì mở.
- [x] Chốt cứng nút đã hiện: client gửi `buttonShown`, handler không kiểm tra lại điều kiện phụ, không chờ tín hiệu/gắn ảnh; backend không chặn ảnh, thiếu Key POS, POS lệch trạng thái, claim mất/lệch, POS không đọc được hoặc ghi POS lỗi — ghi nhận sổ + Đối soát COD/phí ngay, POS ghi bù hàng chờ.
- [x] Áp cả Đã nhận, Hủy, Hoàn, Hoàn 1 phần và đường ghi nhận ngoại tuyến/thiếu key; xác nhận một loạt Admin/Vận đơn giữ nguyên (đã không qua gate ảnh).
- [x] Chỉ còn chặn chính đáng: đơn đã có kết quả khác (một đơn một kết quả), Ship khác đang giữ, thiếu lý do Hủy/Hoàn/Hoàn 1 phần trong hộp xác nhận.
- [x] Luật ảnh ở Chờ chuyển hàng (9) trước khi hiện nút giữ nguyên: Giữ đơn chưa chụp vẫn hiện Chụp ảnh, chưa hiện 4 nút.

## June nghiệm thu máy thật sau khi đẩy

- [ ] Đơn 251666 (hoặc đơn ĐÃ GỬI HÀNG giữ nút chưa ảnh bất kỳ): bấm Đã nhận là xong, thẻ rời Đơn của tôi, đối soát COD/phí có dòng.
- [ ] Hủy/Hoàn/Hoàn 1 phần trên đơn ĐÃ GỬI HÀNG chưa ảnh: nhập lý do, xác nhận xong không báo chặn ảnh.

## Kiểm chứng local

- `npm run check`: đạt 500 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 54 CSS + 431 JS; bundle có `buttonShown`, index đúng v2.201226.26.
- Server local `/healthz`: đúng v2.201226.26, `legacyReady=true`, `legacyError=""`.

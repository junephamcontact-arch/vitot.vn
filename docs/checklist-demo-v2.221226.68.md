# Checklist v2.221226.68 — Hồ Ship chỉ hiện đơn không ghi chú nội bộ

June chốt 23/12/2026: không có ghi chú nội bộ mới hiển thị hồ chung Ship. Sửa local, chưa push.

## Nguyên tắc hồ chung

- [ ] Đơn 8/9 ghi chú nội bộ rỗng/trắng, partner rỗng, chưa claim: hiện đúng tab Đang đóng hàng/Chờ chuyển hàng.
- [ ] Đơn 8/9 mọi ghi chú nội bộ không rỗng đều ẩn 2 tab hồ chung, kể cả ghi chú thường "chú", giờ giao, SĐT book ngoài, dòng Ship.
- [ ] Ghi chú dòng Ship đúng người: chỉ Ship đó thấy ở Đơn của tôi; Ship khác không thấy hồ chung.
- [ ] Hố chờ Vận đơn: đúng Ship được chọn thấy/chụp ảnh ở Đơn của tôi; Ship khác không thấy hồ chung, kể cả đơn không ghi chú.
- [ ] Đã hủy giữ và không còn dòng Ship đang giữ: đơn quay hồ chung 8/9.
- [ ] Còn dòng Ship đang giữ kèm Đã hủy giữ cũ: vẫn ẩn hồ chung, đúng chủ ở Đơn của tôi.
- [ ] Đơn đã có đối tác giao hàng và chưa claim: ẩn hồ chung; đúng chủ claim/hố chờ vẫn Đơn của tôi.
- [ ] Đối chiếu POS thật 23/12: 252579/252578 không ghi chú, partner rỗng phải hiện hồ chung nếu chưa claim/kết quả; 252559/252229/252517/252558 ghi chú "chú"/dòng Ship ẩn hồ chung; 252572/252575 book ngoài ẩn hồ chung.

## Sửa đơn không ghi chú không hiện

- [ ] Incremental hồ thẻ tính cửa sổ từ lần đối chiếu đầy đủ gần nhất trừ 120 giây, không từ lượt cache cuối, nên đơn cập nhật trước lượt cache cuối nhưng chưa vào cache không bị bỏ sót tới mốc full 5 phút.
- [ ] Incremental snapshot trạng thái SSE dùng cùng cửa sổ từ lần full gần nhất.
- [ ] Key đọc hồ là đường chính; Ship đang xem có key riêng khác key đọc hồ thì gộp thêm đúng key người xem, đệm riêng theo key. Admin/Vận đơn vẫn một key đọc hồ. Không dùng key Admin/chung.
- [ ] Delta client lệch số lượng: bỏ rev và tải đầy đủ ngay một lượt, không chờ retry 5 giây.
- [ ] Diag hồ có rawWaitingIds/rawPackingIds/emptyNoteIds/noteHiddenIds/claimedIds/outcomeIds/partnerHiddenIds để phân biệt key đọc hồ không thấy đơn với ẩn do ghi chú/claim/kết quả/partner.
- [ ] Không tăng polling; cửa sổ incremental tối đa khoảng 5 phút + 120 giây, vẫn một lượt POS dùng chung cho Admin/Vận đơn và tối đa reader + key người xem cho Ship.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.68/harness.mjs`: xem kết quả chạy kèm báo cáo.
- `npm run check` + `npm run build`: xem kết quả chạy kèm báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

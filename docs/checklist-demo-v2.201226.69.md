# Checklist v2.201226.69

## Phân tích đơn 252243 chưa ai nhận nhưng app không hiện
- June chốt: Ship nhận rồi mới ẩn khỏi hồ; 252243 chưa ai nhận, POS status 9, phải hiện Chờ chuyển hàng.
- Ba đường ẩn oan trong code: (1) claim ma trong ship_claims không có dòng active trong sổ vẫn ẩn vô hạn, reconcile chỉ insert/xóa theo outcome/unclaim; (2) kết quả cũ bất kỳ thời điểm nào cũng ẩn đơn dù sau đó đã hủy giữ/nhận lại/POS quay lại 8/9; (3) client tombstone kết quả trong phiên ẩn cả đơn máy chủ đã gửi lại trong packing/waiting.
- Chưa đọc audit/claim thật của 252243 (cần phiên Admin, không dùng key Admin) nên chưa kết luận đích danh đường nào; poolDiag.hidden nay có claimedIds/outcomeIds để phân biệt sau deploy.

## Phương án
- A (chọn): chỉ ẩn khi claim thật còn active hoặc kết quả là sự kiện vòng đời mới nhất; claim ma không sổ active quá 2 phút tự gỡ (giữ cửa sổ race ghi sổ); client không tự ẩn đơn server đưa vào hồ 8/9, delta POS quay lại 8/9/2 xóa tombstone kết quả.
- B (không chọn): bỏ lọc claim/kết quả — trùng giữ/trùng kết quả.
- Không dùng key Admin; không đụng POS. Chưa đẩy GitHub/deploy; June chưa nghiệm thu.

## Kiểm chứng local
- Logic/source mock: 7/7 đạt.
- npm run check: 518 file, registry 13 bộ phận.
- npm run build: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: version=v2.201226.69, legacyReady=true, legacyError="".

## Nghiệm thu
- [ ] 252243 hiện Chờ chuyển hàng khi chưa ai nhận; Ship nhận xong ẩn khỏi hồ, nằm Đơn của tôi.
- [ ] Hủy giữ xong đơn hiện lại hồ 8/9; kết quả xong ẩn.
- [ ] poolDiag.hidden không còn 252243 ở claimedIds/outcomeIds khi chưa ai nhận.

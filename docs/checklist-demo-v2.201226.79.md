# Checklist v2.201226.79

## Phân tích
- June: Kho tìm sản phẩm chạm là chọn quá nhạy, cần thanh kéo xuống tìm; có chức năng xóa phiếu nhập hoặc xuất và phải có lý do.
- Gốc chạm nhạy: gợi ý sản phẩm chọn ngay ở `pointerdown`, trước khi cử chỉ kéo/cuộn kịp hủy; thanh cuộn lại bị ẩn toàn app nên menu không có thanh kéo rõ.
- Gốc thiếu xóa: lớp thẻ phiếu gọn 0408 bỏ mất nút hủy/xóa của thẻ cũ; backend còn chặn Kho xóa phiếu nhập/xuất dù đã có xóa mềm + lý do + audit.

## Đã sửa
- Chỉ chọn sản phẩm ở `pointerup` khi ngón tay gần như đứng yên; kéo quá 10px, giữ lâu hoặc trình duyệt hủy cử chỉ để cuộn thì không chọn.
- Menu gợi ý sản phẩm có thanh kéo dọc hiện rõ, vuốt dọc là cuộn danh sách; mobile menu tối đa 52dvh/340px, dòng sản phẩm tối thiểu 52px.
- Thẻ phiếu nhập/xuất chưa hủy có nút **Xóa phiếu**; phiếu đã hủy không hiện nút xóa lại.
- Bấm Xóa phiếu bắt buộc nhập lý do xóa; lý do trống/toàn khoảng trắng không gửi.
- Máy chủ cũng bắt lý do; Kho có quyền thao tác nhập/xuất tương ứng được xóa mềm phiếu nhập/xuất, Admin xóa được; kiểm/chế biến vẫn chỉ Admin.
- Xóa mềm giữ vết, hoàn tồn theo cơ chế hủy phiếu cũ và ghi audit người xóa + lý do; không xóa cứng.

## Kiểm chứng local
- Logic/source trích hàm thật: 10/10 (chạm đứng yên chọn, kéo dọc không chọn, pointercancel không chọn, giữ lâu không chọn, nút xóa nhập/xuất, phiếu đã hủy không nút, thanh kéo/pan-y, lý do client/backend, quyền Kho).
- `npm run check`: 521 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 76 CSS + 444 JS.
- Healthz local: version=v2.201226.79, legacyReady=true, legacyError="".
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

## Nghiệm thu
- [ ] Kho gõ tìm sản phẩm: menu có thanh kéo dọc, kéo xuống xem tiếp không bị chọn nhầm.
- [ ] Chạm đúng một sản phẩm đứng yên: chọn đúng sản phẩm.
- [ ] Phiếu nhập/xuất chưa hủy có nút Xóa phiếu.
- [ ] Xóa không nhập lý do: không xóa được.
- [ ] Nhập lý do rồi xóa: phiếu thành Đã hủy, tồn hoàn lại, lịch sử/audit còn lý do.

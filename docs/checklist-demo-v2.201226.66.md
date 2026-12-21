# Checklist v2.201226.66

## Phân tích ảnh June 11:58 (bằng chứng trước khi code)
- Ghi chú nội bộ POS là `\nShip: Đỗ Văn Chiến - 0386272289`: dòng trống đầu, rồi dòng Ship. June muốn xóa tên Ship (hủy giữ) và không còn dòng trống.
- Gốc dòng trống: v65 chỉ cắt dòng trống đầu/cuối ở đường HỦY giữ (`overwriteNote`). Đường GHI giữ vẫn nối dòng Ship sau note hiện tại: note rỗng/trống (`'\n'`, `' '`, `'\n\n'`) qua `shipNoteAppend` thành payload `'\nShip:...'`; thay tại chỗ (`buildNote`/`shipNoteReplaceLines`) cũng giữ nguyên dòng trống đầu của note cũ.
- Kiểm chứng cũ chỉ hỏi "note có dòng Ship / có `Đã hủy giữ` chưa" nên note có dòng trống đầu vẫn tính ok/cleared và không bao giờ tự sửa.

## Phương án
- A (chọn): chuẩn hoá MỌI payload ghi/hủy tại một chỗ (`shipNoteNormalize`: bỏ dòng trống đầu/cuối, giữ nguyên ghi chú khác ở giữa) — append/replace/remove/buildNote/overwriteNote/lý do hủy-hoàn đều qua; kiểm chứng chặt thêm "không dòng trống đầu/cuối", riêng cleared phải mất hẳn mọi dòng `Ship:` (tên Ship bị xóa, còn `Đã hủy giữ` theo chốt June). Note cũ đã bẩn được ghi lại làm sạch ở lượt ghi/hủy/retry kế tiếp (marker heal `v66-verified`, đơn đang giữ `ok` vẫn được rà tối đa 5/lượt quét).
- B (không chọn): chỉ cắt trống ở payload hủy giữ như v65 — đường ghi giữ vẫn sinh dòng trống, đúng ảnh June.
- Không dùng key Admin/key Ship đọc hồ để ghi thay; không đụng `note_print`, partner, trạng thái POS.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Kiểm chứng local
- Logic trích hàm thật từ source: 10/10 đạt (note rỗng/chỉ xuống dòng/dấu cách; giữ ghi chú khác; đã có dòng + trống đầu làm sạch; replace; remove tên Ship; blankEdge; giữ dòng trống giữa).
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.66`, `legacyReady=true`, `legacyError=""`.

## Nghiệm thu
- [ ] Giữ đơn note trống: POS hiện đúng 1 dòng `Ship: <tên> - <SĐT>` ở dòng đầu, không dòng trống.
- [ ] Đơn đang có `\nShip:...` (như ảnh Chiến): lượt ghi/retry kế tiếp làm sạch thành dòng Ship ở dòng đầu.
- [ ] Hủy giữ: tên Ship mất hẳn, POS thành `Đã hủy giữ` ở dòng đầu (ghi chú khác giữ nguyên), editor đúng Ship bị gỡ.
- [ ] Chờ 20/60/180 giây + thoát/vào lại: không hồi sinh tên Ship, không dòng trống đầu.
- [ ] Ship khác giữ lại: ghi đè thành đúng 1 dòng Ship mới ở vị trí cũ, không dòng trống đầu.

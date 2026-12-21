# Checklist v2.201226.65

## Phân tích đơn 252244 (bằng chứng trước khi code)
- 11:21:18 POS ghi dòng Ship Nguyễn Gia Bảo, editor đúng Bảo (Key POS/trường `note`/payload ghi dùng được).
- 11:32 June chụp: hủy giữ xong, đơn về đúng tab, ghi chú nội bộ vẫn dòng Bảo. 11:33 đọc POS: vẫn dòng Bảo, không lượt ghi `Đã hủy giữ` nào sau 11:21:18 → lệnh ghi đè chưa chạm POS, không phải POS từ chối.
- 11:36 đọc POS: `note=''` editor anonymous.vitot. 11:38 June test vẫn báo không hoạt động. 11:39:17 đọc POS: `note='\nĐã hủy giữ'`, editor Nguyễn Gia Bảo → ghi đè CUỐI CÙNG đã chạm POS bằng key Bảo nhưng chậm nhiều phút và thừa dòng trống đầu.
- Chưa lấy được audit/sổ/claim app (endpoint cần phiên Admin) nên không kết luận đích danh một mã lỗi trong sổ. Điểm nghẽn khớp bằng chứng chậm: vòng quét 60 giây + hẹn 20/60/180 giây chạy chồng nhau, mỗi vòng tuần tự tối đa 30 dòng (clear/heal cũ trước, trần heal 5/lượt), mỗi dòng đọc list hồ tươi nhiều lượt + khóa pg theo đơn xếp hàng trùng → đơn vừa hủy giữ bị đói lượt.

## Phương án
- A (chọn): quét ghi chú một vòng tại một thời điểm (lượt gọi chồng chỉ hẹn một vòng nối tiếp); clear/heal mới nhất trước; hủy giữ lỗi hẹn thử lại đích danh đơn đó (5/20/60/180 giây, đứng đầu vòng quét); bỏ dòng trống đầu/cuối payload ghi đè. Marker `v65-verified`, vẫn loại trừ marker v64 để không ghi lặp.
- B (không chọn): tăng trần heal/LIMIT — dồn POS, không sửa quét chồng/đói lượt.
- Không dùng key Admin/key Ship đọc hồ để ghi thay; không đụng `note_print`, partner, trạng thái POS.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Kiểm chứng local
- Logic trích hàm thật từ source: 7/7 đạt (note rỗng/ship-only/giữ ghi chú khác/dòng trống đầu; single-flight; priorityOrderId; clear/heal mới nhất trước).
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.65`, `legacyReady=true`, `legacyError=""`.

## Nghiệm thu
- [ ] Giữ → hủy giữ: POS thành `Đã hủy giữ` ngay (editor đúng Ship), không dòng trống đầu, đơn ở hồ 8/9.
- [ ] Chờ 20/60/180 giây + thoát/vào lại: vẫn `Đã hủy giữ`, không hồi sinh dòng Ship.
- [ ] Ship khác giữ lại: ghi đè thành đúng 1 dòng Ship mới bằng key Ship đó.
- [ ] Nếu chưa ghi đè được: audit có mã lỗi + shipId + có/không key người; lượt thử lại đích danh đơn chạy trong 5 giây đầu.

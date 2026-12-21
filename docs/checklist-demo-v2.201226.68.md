# Checklist v2.201226.69

## Phân tích đơn 252243 status 9 app không nhận (trước khi code)
- Hồ Ship 8/9 đọc gộp key Ship đọc hồ + key riêng người xem, khử trùng mã, lọc đơn sàn/đã có kết quả/đang có claim; đơn đang claim ẩn khỏi hồ và nằm ở Đơn của tôi của người giữ.
- Điểm chặn phân trang thật trong code: `fetchShipPosOrders` chỉ lật trang khi trang đầu đủ 100 dòng, dù POS trả `total_entries/total_pages` còn trang sau. POS trả ít hơn `page_size=100` (trần trang riêng) là đơn ở trang sau bị bỏ hẳn; list hồ cũng chưa có `option_sort` nên đơn mới có thể nằm trang cuối.
- Key đọc hồ/key người xem tra theo đúng ID, chưa qua alias ID/tên như đường ghi/xóa v64 — alias lệch thì chọn reader khác/key rỗng, tầm nhìn hồ hẹp hơn.
- Chưa đọc audit/claim/POS thật của 252243 (cần phiên Admin/key Ship đọc hồ, không dùng key Admin) nên chưa kết luận đơn bị claim/kết quả cũ hay key không thấy; `poolDiag.hidden` mới đếm đơn ẩn do claim để Admin phân biệt sau deploy.

## Phương án
- A (chọn): tổng trang POS là chuẩn lật trang bất kể trang đầu bao nhiêu dòng (trần 50 trang), `option_sort=last_updated_order_desc`, reader/own key qua alias người, hồ 8/9 + Vận đơn điều phối sắp mã đơn cao xuống thấp (Đơn của tôi giữ thứ tự chuyến Ship tự sắp).
- B (không chọn): đọc cả 5 key Ship — trái chốt một key đọc hồ, tốn POS/token.
- C (không chọn): bỏ lọc claim/kết quả cũ để đơn hiện lại — trùng giữ/trùng kết quả.
- Không dùng key Admin để đọc/ghi thay; không đụng trạng thái/partner/ghi chú POS. June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Kiểm chứng local
- Logic/mock phân trang + sort + alias: 10/10 đạt (trang đầu 30/65 vẫn đủ 3 trang; hồ nhỏ 1 trang; mã 252243 đứng đầu).
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.69`, `legacyReady=true`, `legacyError=""`.

## Nghiệm thu
- [ ] Đơn 252243 status 9 hiện ở Chờ chuyển hàng (hoặc Đơn của tôi nếu đã có Ship giữ), mã cao nhất đứng đầu.
- [ ] Đang đóng hàng/Chờ chuyển hàng/Điều phối Vận đơn đều mã cao xuống thấp; Đơn của tôi giữ thứ tự chuyến.
- [ ] Giữ/quét 252243 được bằng key Ship, không báo sai trạng thái.

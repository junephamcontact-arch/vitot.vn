# Checklist v2.201226.67

## Phân tích đơn 252244 (bằng chứng trước khi code)
- POS đọc lại 21/12/2026: trạng thái 9 Chờ chuyển hàng, `partner` rỗng, ghi chú nội bộ rỗng, `note_print` nguyên.
- Lịch sử ghi chú: 11:21:18 Bảo ghi dòng Ship; 11:36:33 xóa rỗng (anonymous.vitot); 11:39:17 `\nĐã hủy giữ` (Bảo); 11:58:11 `\nShip: Đỗ Văn Chiến - …` (Chiến); 11:58:59 xóa rỗng (anonymous.vitot); 12:12:47 ghi lại dòng Chiến sạch (Chiến); 12:21:24 xóa rỗng (anonymous.vitot). Sau đó không có lượt ghi `Đã hủy giữ` nào chạm POS.
- Key Ship ghi được trường `note`, payload `Đã hủy giữ` là nội dung thật. Điểm chậm/chặn nằm ở chuỗi app: khóa FIFO theo đơn bắt clear xếp sau job ghi/repair; clear đọc POS trước (get 2 key + list hồ 3 trạng thái × 2 key) khi ảnh chụp cũ/không có; kiểm chứng sau ghi lặp đọc list + chờ 500/1200ms giữ khóa; retry đích danh vẫn xếp sau vòng quét 30 dòng; claim cũ cùng Ship biến `clear_pending` thành `ok` trong retry scan.
- Chưa đọc được audit/sổ/claim app (endpoint cần phiên Admin) nên không kết luận đích danh một dòng sổ; các điểm trên đều khớp triệu chứng ghi đè chậm/không chạm POS.

## Phương án
- A (chọn): làn ưu tiên cho clear vượt job ghi chưa chạy + thế hệ đơn hủy job ghi xếp trước lúc hủy giữ; hủy giữ trực tiếp ghi `Đã hủy giữ` NGAY không đọc POS trước (ảnh chụp/cache có thì ghi đè tại chỗ giữ ghi chú khác, không có thì ghi thẳng `Đã hủy giữ`), đáp POS kèm note là bằng chứng cleared, không kèm thì `clear_pending` + thử lại đích danh đơn sau 5/20/60/180 giây kiểm chứng đọc tươi; retry không xếp sau vòng quét 30 dòng; claim cũ (`claimed_at <= unclaimed_at`) không chặn clear, chỉ lượt giữ mới hơn lần hủy mới được bảo vệ; bỏ chờ 500/1200ms giữ khóa ở ghi/xóa.
- B (không chọn): giữ FIFO + đọc kiểm chứng trước khi ghi như v66 — đúng nhưng chậm, bộ phận khác không nắm ngay.
- C (không chọn): ghi đè toàn bộ ghi chú vô điều kiện không khóa — nhanh nhất nhưng mất ghi chú Sale/Kho/Vận đơn và đụng lượt giữ mới.
- Không dùng key Admin/key Ship đọc hồ để ghi thay; không đụng `note_print`, partner, trạng thái POS. June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Kiểm chứng local
- Logic trích hàm thật, mock POS: 7/7 đạt (clear vượt job ghi đang chờ nhưng không vượt job đang chạy; job ghi cũ bị hủy theo thế hệ; immediate ghi ngay 0 lượt đọc trước, giữ ghi chú khác; không ảnh chụp ghi thẳng `Đã hủy giữ`; đáp POS kèm note = cleared; retry note tươi đã cleared không ghi lặp; Ship khác giữ mới hơn được bảo vệ, claim cũ bị ghi đè).
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.67`, `legacyReady=true`, `legacyError=""`.

## Nghiệm thu
- [ ] Giữ đơn → dòng Ship hiện POS; hủy giữ → POS thành `Đã hủy giữ` ngay (editor đúng Ship bị gỡ), không chờ vòng quét.
- [ ] Chờ 5/20/60/180 giây + thoát/vào lại: không hồi sinh tên Ship.
- [ ] Ship khác giữ lại: ghi đè thành đúng 1 dòng Ship mới, không dòng trống đầu.
- [ ] Ghi chú khác của Sale/Kho/Vận đơn còn nguyên khi ảnh chụp ghi chú có sẵn.

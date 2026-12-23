# Checklist v2.221226.71 — Khôi phục hiển thị Ship, phân tách 3 luồng

June báo 23/12/2026: sau v70 mất hết đơn Ship. Ưu tiên khôi phục hiển thị trước tối ưu. Sửa local, chưa push.

## Nguyên nhân chồng chéo đã gỡ

- Reconcile nền xóa claim chỉ vì thiếu dòng lịch sử active; đơn có ghi chú/partner biến mất khỏi hồ chung lẫn Đơn của tôi.
- Partner trên POS tự ẩn đơn dù chưa claim và ghi chú rỗng, trái luật hồ chung theo ghi chú.
- Ghi chú cũ từ key Ship đệm lấp vào thẻ key đọc hồ đã biết ghi chú rỗng, làm ẩn oan.
- Kết quả cũ lọc cả đơn đang có claim/hố chờ mới; ghi chú Ship cũ có thể cướp/xóa claim Vận đơn hiện hành.
- Gương claim rỗng sau restart không nạp Neon trước khi phân luồng; mineFinal đọc lại gương trong lúc enrich nên claim đổi nền là đơn biến mất.
- Cùng mã nằm đệm POS 8 và 9/2 gây trùng/sai trạng thái; hố chờ qua ngày bị đẩy Ngoại lệ.
- Client nhận một payload rỗng `complete` là xóa sạch màn/cache.

## 3 luồng độc lập

- [ ] Hồ chung: POS 8/9 + chưa claim + ghi chú nội bộ rỗng (hoặc Đã hủy giữ không còn dòng Ship) + chưa kết quả. Partner không tự ẩn.
- [ ] Hố chờ Vận đơn: claim `vandon-wait`, đúng Ship ở Đơn của tôi, chỉ Chụp ảnh; Ship khác không thấy hồ chung; qua ngày vẫn ở Đơn của tôi.
- [ ] Đơn của tôi đã giữ/chụp: claim `reserve`/`scan`, POS 8 chờ đóng, POS 9 chờ Kho chuyển, POS 2 + đã chụp mới mở 4 nút.
- [ ] POS 8/9/2 canonical theo `updated_at` mới nhất; claim không tự suy trạng thái.
- [ ] Claim hiện hành thắng ghi chú cũ/partner/kết quả cũ; ghi chú chỉ dựng claim khi chưa ai giữ.
- [ ] Payload rỗng bất thường lần đầu giữ màn cũ + tải đầy đủ lại; lần hai vẫn rỗng mới chấp nhận trống.
- [ ] Diag `poolDiag.flows`: raw POS 8/9/2, hồ chung, hố chờ, mine, ngoại lệ, noteHidden, claimed, outcome, partnerPresent, keySource/reader.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.71/harness.mjs`: xem kết quả kèm báo cáo.
- `npm run check` + `npm run build`: xem kết quả kèm báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

# Checklist v2.201226.82

Ngày: 21/12/2026

## Vấn đề June báo
- Tài khoản Ship: giao xong xác nhận rồi đơn vẫn đẩy về hồ đơn.

## Bằng chứng kiểm tra
- Healthz live v81 lúc 16:33–16:34 21/12/2026: Neon Ship timeout khoảng 15 giây, `down=true`; Kho/Sale/Nhân viên khỏe.
- POS VITOT FOOD hồ 8/9 lúc kiểm tra: 252287, 252281 ở Chờ chuyển hàng chưa ghi chú Ship; 252260, 252278 ở Chờ chuyển hàng có ghi chú Ship Đỗ Văn Chiến.
- Nguyên nhân gốc trong code:
  - Tra sổ kết quả lỗi trả rỗng (fail-open) nên đơn đã xác nhận không bị lọc khỏi hồ khi Neon Ship chập chờn.
  - Ghi chú Ship trên POS hồi sinh claim/Đơn của tôi kể cả khi không tra được sổ kết quả.
  - Client chỉ nhớ đơn đã xác nhận trong phiên; SSE trạng thái POS 8/9/2 gỡ tombstone, hồ chung không lọc tombstone, tải lại app mất tombstone sau khi hàng chờ gửi xong.

## Đã sửa
- Máy chủ: tombstone kết quả trong RAM 7 ngày; ghi khi xác nhận Đã nhận/Hủy/Hoàn/Hoàn 1 phần, xác nhận một loạt và đường ghi nhận chờ ghi POS; tra sổ thành công nạp tombstone; tra sổ lỗi giữ tombstone đã biết.
- Máy chủ: ghi chú Ship không hồi sinh claim khi đơn đã có tombstone hoặc Neon Ship đang sập; chỉ ẩn khỏi hồ chung.
- Máy chủ: Đơn của tôi loại claim của đơn đã có tombstone ngay cả khi Neon Ship sập.
- Client Ship: tombstone kết quả bền trên máy 7 ngày theo tài khoản; lọc cả hồ chung, Đơn của tôi, cache hồ cũ và staleMine; SSE POS 8/9/2 không gỡ tombstone; chỉ gỡ khi máy chủ trả lỗi dứt khoát 400/403/404/409 hoặc đơn bị bỏ qua không phải vì đã có kết quả.

## Kiểm thử
- `node --check` backend + 3 file client Ship đạt.
- `npm run check` và `npm run build`: xem kết quả lượt dựng v82.

## Nghiệm thu máy thật (June/Ship)
- Ship giao xong bấm Đã nhận: thẻ rời Đơn của tôi ngay, không quay lại hồ chung/Đơn của tôi khi tải lại app, kéo làm mới, POS còn Đã gửi hàng chờ ghi nền hoặc Neon Ship chập chờn.
- Đơn chưa ai nhận vẫn hiện hồ chung; đơn có ghi chú Ship vẫn nằm đúng Đơn của tôi của Ship đó khi chưa xác nhận kết quả.

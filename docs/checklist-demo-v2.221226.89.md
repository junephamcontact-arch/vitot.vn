# Checklist v2.221226.89 — Đơn hiện trong hố ngoài khung giờ

June báo 21:03 23/12/2026: đơn không hiện trong hố đơn.

## Đối chiếu POS chỉ-đọc lúc truy
| Mã | POS | Ghi chú nội bộ | Đối tác | App đúng phải hiện |
|---|---:|---|---|---|
| 252718 | 8 Đang đóng hàng | rỗng | chưa có | Đơn chờ lấy Ship + Vận đơn chưa gán/hồ chung |
| — | 9 Chờ chuyển hàng | — | — | 0 đơn |
| 252716 | 2 Đã gửi hàng | Ship: Lê Tuấn Sơn | chưa có | Đơn của tôi Sơn, không vào Đơn chờ lấy |

## Nguyên nhân gốc
- Khung vận hành 08:00–21:00 chặn cả lượt người dùng chủ động mở/bấm tab sau 21:00 ở hai lớp: thẻ hồ POS và snapshot hợp key.
- Deploy v88 khoảng 21:01 làm đệm máy chủ nguội; hai lớp trả danh sách/snapshot rỗng stale nên 252718 mất khỏi hố dù POS/ghi chú/đối tác/claim đều đủ điều kiện.

## Đã sửa
- Endpoint hồ Ship/Vận đơn do người dùng mở/bấm tab/chuyển màn vẫn đọc POS một lượt dùng chung + đệm/single-flight ngoài khung; snapshot hợp key/probe/classify giữ nguyên.
- SSE, poll dự phòng, timer/hub nền vẫn dừng ngoài 08:00–21:00; lỗi ngoài khung không tự retry nền, bấm tab/tải lại mới thử lượt mới.
- Diag snapshot có `outsideOperatingWindow/onDemandOutsideWindow` để phân biệt lượt chủ động ngoài khung với nền.

## Kiểm chứng
- Harness v89; `npm run check`; `npm run build`.
- [ ] Máy thật sau 21:00: mở Đơn chờ lấy thấy đơn POS 8/9 ghi chú rỗng.
- [ ] Vận đơn chưa gán/hồ chung khớp Ship.
- [ ] Đơn của tôi POS 2 đúng Ship giữ vẫn hiện, xác nhận được.

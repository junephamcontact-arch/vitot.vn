# Checklist v2.221226.70 — Rà logic Ship/Vận đơn: chụp ảnh ghi tên POS, trạng thái 8/9/2

June báo 23/12/2026: đơn Đang đóng hàng vào Đơn của tôi, chụp ảnh không ghi tên Ship lên POS, hiện trạng thái Kho không đúng. Sửa local, chưa push.

## Nguyên nhân

- Claim `reserve` có thể được dựng từ hố chờ/sổ/ghi chú mà chưa từng ghi tên Ship lên POS. Nhánh `proof-captured` cũ chỉ ghi `proofAt` rồi tự báo `posNote ok` giả, không ghi/đọc lại POS.
- Thông điệp trạng thái dùng chung một câu “Trạng thái không đúng, liên hệ Kho” cho cả POS 8/9 hợp lệ; thẻ reserve POS 8 bị nhánh nhãn chặn trước nút Chụp ảnh.
- Thẻ snapshot chỉ tìm đơn Chờ chuyển hàng, đơn Đang đóng hàng hụt thẻ hồ bị dựng `status: null`; claim biết `holdFromStatus` 8/9 vẫn bị báo sai trạng thái.
- Snapshot sổ có thể đổi `vandon-wait` thành `reserve` trước khi chụp, làm mất cổng hố chờ.

## Luồng đúng

- [ ] Vận đơn đẩy hố chờ POS 8/9: đúng Ship thấy ở Đơn của tôi, Ship khác không thấy 2 tab chung, chưa ghi POS.
- [ ] Ship chụp ảnh: ghi đúng một dòng `Ship: tên - SĐT` bằng Key POS riêng, đọc lại kiểm chứng, thành công mới chuyển `reserve`/ghi `proofAt`.
- [ ] Claim reserve dựng từ sổ/ghi chú chụp ảnh vẫn ghi/kiểm chứng tên POS; đã có dòng thì không ghi trùng.
- [ ] Ghi POS lỗi/chưa key/key hết hiệu lực: không báo chụp xong giả, giữ nút Chụp ảnh/Thử lại.
- [ ] POS 8 hiện **Chờ đóng hàng xong.**; POS 9 hiện **Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển.**; POS 2 hiện **Đã gửi hàng**.
- [ ] Reserve POS 8/9 chưa chụp hiện **Chụp ảnh**; chụp xong chờ Kho, không hiện 4 nút kết quả.
- [ ] Chỉ POS 2 + claim không còn hố chờ mới hiện Đã nhận/Hủy/Hoàn/Hoàn 1 phần.
- [ ] Đơn không ghi chú mới hiện hồ chung; đúng chủ/hố chờ vẫn ở Đơn của tôi; Đã hủy giữ quay hồ chung.
- [ ] Không tăng polling/truyền nền; chỉ thêm ghi/đọc lại POS tại thao tác chụp ảnh khi cần kiểm chứng tên Ship.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.70/harness.mjs`: 20 PASS, 0 FAIL.
- `npm run check` + `npm run build`: xem kết quả chạy kèm báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

# Checklist v2.201226.32 — Báo cáo Sale điền được

June 20/12/2026: kiểm tra báo cáo của Sale sao không điền được.

## Nguyên nhân

- Màn Báo cáo ngày của Sale neo cứng ngày **15/12/2026**. Sale điền số hôm nay nhưng lưu vào 15/12; báo cáo hôm nay vẫn hiện Chưa nộp.
- Bảng Báo cáo Sale phía Admin cũng neo cứng 15/12/2026 và luôn hiện nút Sửa kể cả Sale chưa nộp.
- Admin sửa báo cáo đã nộp gửi `reportId` là id số đọc từ Neon Sale, backend lại tìm id băm nội bộ nên trả không tìm thấy báo cáo.
- Form sửa Admin đóng hộp và báo thành công trước khi máy chủ trả lời; lưu lỗi vẫn hiện thành công giả rồi mất số vừa sửa.
- Vẽ lại do realtime/tải dữ liệu có thể thay ô đang gõ bằng số cũ khi baseline dữ liệu vừa đổi.
- Giám sát Sale có hồ sơ bộ phận ghi khác `sale` có thể bị cổng quyền thao tác chặn dù backend cho phép giám sát báo cáo.

## Đã sửa

- Báo cáo ngày mở đúng hôm nay Asia/Bangkok; đổi ngày hiện đúng báo cáo đã lưu của ngày đó, chưa có thì để trống đúng 5 trường Ngày báo cáo/Tổng đơn/Lead/Đơn lead mới/Doanh thu.
- Nháp đang gõ được giữ qua vẽ lại realtime/tải dữ liệu và khi đổi ngày qua lại.
- Lưu báo cáo kiểm đủ trường, số không âm, Tổng đơn/Lead/Đơn lead mới là số nguyên, Đơn lead mới không vượt Tổng đơn/Lead; chống bấm lưu trùng.
- Chỉ báo Đã lưu sau khi máy chủ lưu bền; lỗi hiện rõ nguyên nhân và giữ nguyên số đang điền.
- Nộp lại cùng Sale + cùng ngày là sửa bản cũ, không cộng dồn; giờ nộp lần đầu được giữ.
- Bảng Admin hiện đúng ngày hôm nay, tổng đúng số Sale thật; Sale chưa nộp không còn nút Sửa gây hiểu nhầm, Sale đã nộp mới sửa giữ vết.
- Admin sửa khớp báo cáo bằng id, lệch id thì khớp đúng tên Sale + ngày báo cáo cũ; hộp sửa chỉ đóng và báo thành công sau khi máy chủ lưu xong.
- Giám sát Sale thao tác được báo cáo Sale kể cả hồ sơ bộ phận ghi khác `sale`; thu hồi quyền tường minh vẫn thắng. Sale thường chỉ báo cáo cho chính mình, Admin không tạo thay báo cáo chưa nộp.

## Kiểm chứng local

- Stub logic: form mở ngày 20/12/2026; lưu Tổng đơn 10, Lead 20, Đơn lead mới 8, Doanh thu 1.500.000đ đúng body; state hôm nay và báo cáo gần đây cập nhật ngay.
- Stub Admin sửa với id Neon số lệch id backend: gửi kèm tên + ngày cũ, sửa thành 11/21/9/1.600.000đ, hộp chỉ đóng sau thành công.
- `npm run check`: đạt 506 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 71 CSS + 434 JS.
- Healthz local: `v2.201226.32`, `mergedBackend=true`, `writesEnabled=true`, `legacyReady=true`, `legacyError=""`.
- Chưa đẩy GitHub/deploy. June chưa nghiệm thu máy thật.

## June nghiệm thu máy thật

- [ ] Sale mở Báo cáo ngày thấy đúng ngày hôm nay, điền đủ 5 trường và lưu được.
- [ ] Tải lại vẫn thấy báo cáo hôm nay; sửa lại cùng ngày không cộng dồn.
- [ ] Đổi sang ngày cũ thấy đúng số ngày cũ hoặc ô trống nếu chưa nộp.
- [ ] Admin thấy bảng đúng ngày hôm nay; sửa báo cáo Sale đã nộp lưu được và giữ vết.

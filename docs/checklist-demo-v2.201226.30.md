# Checklist v2.201226.30 — Duyệt nghỉ cập nhật ngay, tải lại giữ

June 20/12/2026: duyệt nghỉ Quỳnh/Kim không thấy thay đổi. Sửa duyệt/từ chối cập nhật ngay trạng thái, lịch, chấm công, lương và tải lại vẫn giữ.

## Nguyên nhân

- `hr.leave` thật bị đổ vào `state.donTu` nguyên dạng dòng `ktLeave` (`name/st/from dd/mm`), mất `who/type/status/linkId`; duyệt ở Nghỉ phép không tìm thấy đơn liên kết nên `dtApply` không chạy.
- Client chưa từng gọi `leave-decide` của máy chủ, chỉ sửa state + snapshot; tải lại `hr.leave` cũ ghi đè quyết định.
- `donTuPay` không nằm trong snapshot; kỳ lương ghi cứng `12/2026`; Admin-like ở bộ phận Quản trị có thể không thấy nút duyệt đúng quyền.

## Đã sửa

- Chuẩn hóa `hr.leave` thành `ktLeave` + đơn từ liên kết đúng cấu trúc, giữ vết/`applied`/lịch tạm và đơn loại khác; đơn snapshot chưa có trên máy chủ vẫn hiện.
- Duyệt/từ chối ở Đơn từ, Nghỉ phép HCNS và Phê duyệt Giám đốc đều cập nhật giao diện ngay, đồng thời gọi `leave-decide` ghi bền máy chủ; lỗi ghi báo rõ, không báo thành công giả lặng.
- Máy chủ nhận cả đơn gốc từ bảng Neon chưa vào workflow, upsert bản ghi quyết định thắng dòng Neon cũ khi đọc lại; bấm lại cùng quyết định không cộng trùng.
- Duyệt: lịch từng ngày thành `P Nghỉ phép`/`Đ Nghỉ đột xuất`, chấm công hiện nghỉ đã duyệt, lương tăng đúng số ngày nghỉ theo từng kỳ; cả ba ghi cùng lượt bền với trạng thái đơn.
- Từ chối: trạng thái/lý do giữ sau tải lại, lịch nghỉ tạm của chính đơn bị gỡ/trả ô cũ, không đụng đơn khác cùng ngày; không cộng ngày nghỉ lương.
- Tạo đơn nghỉ phép/đột xuất ghi `leave-create` máy chủ ngay, tải lại trước duyệt vẫn còn đơn chờ duyệt.
- Realtime nghỉ phép nạp lại `people` + `schedule`; scope `people` gồm `hr.leave`, `hr.payroll`, `hr.schedule`, `hr.attendance`.
- Kỳ lương lấy từ ngày nghỉ, không ghi cứng tháng; dòng lương hiện tại tăng ngày nghỉ ngay và `donTuPay` vào snapshot dùng chung.

## Kiểm chứng local

- `npm run check`: đạt 505 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 71 CSS + 433 JS.
- Healthz local: `v2.201226.30`, `mergedBackend=true`, `writesEnabled=true`, `legacyReady=true`, `legacyError=""`.
- Bundle có `vitotLeaveDecisionPersist` và `leave-decide`; không còn `state.donTu=state.ktLeave.slice()`.
- Chưa đẩy GitHub/deploy. June chưa nghiệm thu máy thật.

## June nghiệm thu máy thật

- [ ] Duyệt nghỉ Quỳnh và Kim: trạng thái đổi ngay, người duyệt/lý do hiện đúng.
- [ ] Mở Lịch: đúng ngày thành Nghỉ phép/Nghỉ đột xuất; Chấm công hiện nghỉ đã duyệt; Lương tăng đúng số ngày nghỉ.
- [ ] Tải lại trang: trạng thái, lịch, chấm công, lương vẫn giữ.
- [ ] Từ chối một đơn khác kèm lý do: trạng thái Từ chối giữ sau tải lại, lịch nghỉ tạm không còn, lương không tăng ngày nghỉ.

# Checklist v2.201226.31 — Nghỉ 1 ngày/tuần tự ghi nhận

June 20/12/2026: nghỉ 1 ngày/tuần không cần duyệt, tự ghi nhận; ngày thứ hai xin phép. Xử lí đơn hiện tại đúng luật, không xóa dữ liệu thật tùy ý.

## Nguyên nhân

- Đơn nghỉ đúng 1 ngày đầu tuần trước đây chỉ được nhắc đăng kí trực tiếp trên lịch, máy chủ trả `record:null`, nên không có bản ghi nghỉ/chấm công/lương tự ghi nhận.
- Đơn hiện tại đang `Chờ duyệt` dù là ngày nghỉ đầu tiên trong tuần vẫn phải chờ người duyệt.
- Backend cũ tính cả đăng ký hình thức chờ duyệt/từ chối là ngày nghỉ đã hiệu lực, có thể chặn oan ngày đầu tuần.

## Đã sửa

- Trạng thái riêng `Đã ghi nhận` / `ĐÃ GHI NHẬN`, không giả thành `Đã duyệt`.
- Tạo đơn nghỉ 1 ngày đầu tuần (Thứ 2–Chủ nhật): tự ghi nhận ngay, lịch thành Nghỉ phép/Nghỉ đột xuất, chấm công hiện đã ghi nhận, lương tăng 1 ngày nghỉ; không vào hàng chờ duyệt.
- Đăng kí trực tiếp ngày nghỉ đầu tuần trên lịch cũng tạo bản ghi tự ghi nhận tương ứng và nạp lại scope `people` để Đơn từ/Nghỉ phép/chấm công/lương hiện ngay.
- Ngày nghỉ thứ hai trong tuần hoặc nghỉ từ 2 ngày: giữ `Chờ duyệt` để xin phép; quản lí/HCNS/Giám đốc duyệt theo luật hiện hành.
- Đơn hiện tại: máy chủ rà đơn chờ duyệt trong workflow và đơn gốc chỉ nằm ở Neon `hr.leave`; đơn 1 ngày đầu tuần chuyển trạng thái tại chỗ, giữ nguyên id/người/ngày/lý do/lịch sử và thêm vết `Tự ghi nhận`. Không xóa bản ghi.
- Hai đơn cùng tuần: đơn gửi trước là ngày đầu tự ghi nhận, đơn sau là ngày thứ hai chờ xin phép. Trùng đúng ngày đã ghi nhận/duyệt không tự cộng lịch/lương lần hai, bản ghi trùng giữ lại chờ xử lí.
- Backend cũ chỉ tính đăng ký nghỉ đã hiệu lực là ngày đầu; bản chờ xin phép ngày thứ hai nếu sau đó không còn ngày nghỉ hiệu lực khác trong tuần sẽ tự ghi nhận, giữ nguyên bản ghi.
- Bấm duyệt lại đơn đã tự ghi nhận là idempotent, không cộng trùng; không từ chối ngày nghỉ 1 ngày/tuần đã tự ghi nhận.

## Kiểm chứng local

- Logic tự ghi nhận: 5 ca đạt — hai đơn cùng tuần, đã có lịch nghỉ ngày khác, trùng ngày, đơn nhiều ngày gửi trước rồi bị từ chối, đã có đơn duyệt ngày khác.
- `npm run check`: đạt 505 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 71 CSS + 433 JS.
- Healthz local: `v2.201226.31`, `mergedBackend=true`, `writesEnabled=true`, `legacyReady=true`, `legacyError=""`.
- Chưa đẩy GitHub/deploy. June chưa nghiệm thu máy thật.

## June nghiệm thu máy thật

- [ ] Đơn hiện tại 1 ngày đầu tuần chuyển `Đã ghi nhận`, không còn nút duyệt; lịch/chấm công/lương cập nhật và tải lại vẫn giữ.
- [ ] Tạo nghỉ 1 ngày đầu tuần: báo tự ghi nhận ngay, không chờ duyệt.
- [ ] Đăng kí thêm ngày nghỉ thứ hai cùng tuần: phải viết đơn xin phép và ở `Chờ duyệt`.
- [ ] Duyệt ngày thứ hai: lịch/chấm công/lương cập nhật đúng một lần.

# Checklist v2.201226.33 — Chặn nháy làm mới + nút xóa báo cáo Sale

June 20/12/2026: màn hình lúc nào cũng nháy làm mới, chặn đi; thêm nút xóa dữ liệu báo cáo Sale (khoanh đỏ cạnh nút sửa của Phạm Nhật).

## Nguyên nhân nháy

- Nhiều nguồn nền (realtime delta, poll phiếu cân/thông báo/chấm công/online, tải lại dữ liệu) gọi vẽ lại toàn màn vô điều kiện kể cả dữ liệu không đổi.
- Mỗi lượt thay toàn bộ DOM nội dung + sidebar/tabbar: biểu đồ, ảnh, bảng vẽ lại, cuộn/focus khôi phục — mắt thấy nháy liên tục.
- Không phải animation: donut SVG tĩnh, hiệu ứng chuyển màn chỉ chạy khi đổi màn.

## Đã sửa — chặn nháy toàn app

- Tải lại dữ liệu (0394): so chữ ký dataset/workflow/settings với bản đang hiện; giống hệt thì không áp lại, không vẽ lại. Chỉ dữ liệu thật sự đổi hoặc lượt đầu mới vẽ.
- Poll chấm công đang làm (0425) và nhân viên online (0418): chỉ vẽ lại khi danh sách thật sự đổi.
- Lớp chốt cuối 0440: vẽ lại nền cùng màn được gộp tối đa 1 lượt/1,2 giây; đang mở hộp thoại hoặc đang gõ thì hoãn tới khi đóng hộp/rời ô; thao tác bấm/gõ của người dùng và chuyển màn vẫn vẽ ngay.
- Sidebar/tabbar HTML giống hệt thì giữ nguyên DOM cũ, không mất cuộn menu.

## Đã sửa — xóa báo cáo Sale

- Bảng Báo cáo Sale phía Admin: Sale đã nộp có thêm nút thùng rác cạnh nút sửa; chưa nộp không hiện.
- Bấm xóa: nhập lý do bắt buộc → hộp xác nhận lần cuối hiện đúng Sale/ngày/số sẽ xóa/lý do → mới gửi máy chủ.
- Máy chủ chỉ Admin xóa được, bắt buộc lý do + xác nhận; ghi vết đầy đủ (bản sao báo cáo + lý do + người xóa + thời điểm vào `sale_reports_deleted`, nhật ký thao tác, thông báo cho Sale) rồi mới xóa khỏi danh sách.
- Xóa xong Sale về Chưa nộp, tổng bảng/KPI/lương trừ đúng số đã xóa, tải lại vẫn giữ; lỗi hiện rõ và giữ hộp/lý do đã gõ.
- Chế độ Sheet: truyền đúng quyền thu hẹp 1 dòng (`allowShrink/allowDropKeys`) như xóa ghi lỗi, không bị chốt chặn ghi tab hủy oan.

## Kiểm chứng local

- Stub lớp chặn nháy: 5 lượt vẽ nền dồn dập chỉ chạy 1 lượt ngay + 1 lượt gộp cuối sau 1,2 giây; sidebar giống hệt giữ nguyên node cũ.
- `npm run check`: đạt 507 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 71 CSS + 435 JS; bundle có nút xóa báo cáo + lớp chặn nháy.
- Healthz local: `v2.201226.33`, `mergedBackend=true`, `writesEnabled=true`, `legacyReady=true`, `legacyError=""`.
- Chưa đẩy GitHub/deploy. June chưa nghiệm thu máy thật.

## June nghiệm thu máy thật

- [ ] Mở bảng Báo cáo Sale để yên vài phút: màn hình không nháy làm mới.
- [ ] Đang gõ/mở hộp thoại: màn nền không giật, đóng hộp mới cập nhật.
- [ ] Bấm thùng rác cạnh báo cáo Phạm Nhật: nhập lý do, xác nhận, dòng về Chưa nộp và tổng trừ đúng.
- [ ] Tải lại vẫn Chưa nộp; Sale nhận thông báo đã xóa kèm lý do.

## Điểm chờ June chốt

- Quyền xóa hiện chỉ Admin (khớp quyền sửa báo cáo); Giám sát có được xóa không?
- Xóa báo cáo ngày cũ (đã qua hạn) sẽ tính Sale thiếu báo cáo và trừ điểm theo cơ chế hiện hành; giữ vậy hay miễn trừ ngày đã xóa?

# Checklist v2.201226.74

## Phân tích loa đọc cân không hoạt động
- Phiếu cân tới Kho qua `/api/legacy/weigh`, realtime/poll cập nhật `state.weighTickets`, banner hiện phiếu chưa nhận; điểm nghẽn nằm ở phát âm thanh phía trình duyệt, không phải phiếu không tới Kho.
- Gốc 1: mở khóa âm thanh chỉ nghe chạm/phím đầu tiên một lần. Nếu lần đó AudioContext/speechSynthesis chưa sẵn sàng hoặc bị trình duyệt chặn, các lần chạm sau không mở khóa lại.
- Gốc 2: `speak()` gọi `speechSynthesis.cancel()` ngay trước `speak()` và coi như đã đọc dù utterance có thể bị chặn/lỗi; phiếu bị đánh dấu đã thấy, mốc nhắc bị cập nhật.
- Gốc 3: revision phiếu không đổi trả `unchanged` rồi client return trước `announceWeigh`, nên nhắc lại mỗi 30 giây không chạy; lần đọc đầu bị chặn là im hẳn tới khi có phiếu thay đổi khác.
- Phương án chọn: hàng chờ phát âm thanh bền trong phiên, chỉ chốt đã đọc khi `onstart`; chưa có cử chỉ người dùng thì giữ câu chờ và đọc ngay trong chạm/phím đầu tiên; lỗi quyền phát xếp lại chờ cử chỉ; `unchanged` vẫn xét nhắc theo `remindSec`; Nhận cân hủy hàng chờ loa. Không tăng poll POS/Neon, không đổi giao diện.

## Đã sửa
- `0404-phieu-can-neon-thong-bao-doc-ben.js`: hàng chờ speech dedupe theo khóa, không cancel trước speak, `onstart/onend/onerror`, timeout chống kẹt, mở khóa ở mọi chạm/phím/click tới khi phát được, lưu `lastTickets` để nhắc khi revision không đổi.
- `0408-phieu-gon-loa-tu-mo-nut-ngan.js`: bỏ mở khóa một lần; AudioContext chưa chạy thì cử chỉ sau vẫn resume lại.
- Admin tắt Loa Kho trong Cài đặt vẫn im hẳn và xóa hàng chờ; banner/toast phiếu cân giữ nguyên.

## Kiểm chứng local
- Logic mock trình duyệt: 8/8 đạt (phiếu tới trước chạm được xếp hàng; chạm đầu tiên đọc ngay; revision unchanged nhắc lại sau 30 giây; Nhận cân hủy hàng chờ; lỗi quyền phát xếp lại).
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 443 JS.
- Healthz local: version=v2.201226.74, legacyReady=true, legacyError="".
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

## Nghiệm thu
- [ ] Kho mở app, chưa chạm màn hình, Sale tạo phiếu: banner hiện; Kho chạm bất kỳ đâu một lần, loa đọc ngay phiếu đang chờ.
- [ ] Kho đã chạm app trước đó, Sale tạo phiếu mới: loa tự đọc không cần chạm lại; chưa Nhận cân thì nhắc lại theo chu kỳ cài đặt.
- [ ] Kho bấm Nhận cân: loa dừng nhắc phiếu đó; Ship/Sale không nghe loa Kho.
- [ ] Tắt/bật lại Loa Kho trong Cài đặt Admin: tắt thì im, bật thì phiếu chờ được đọc ở lượt nhắc/chạm kế tiếp.

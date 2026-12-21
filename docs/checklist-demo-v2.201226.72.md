# Checklist v2.201226.72

## Phân tích
- Đăng nhập/mở lịch: dữ liệu chính, workflow và lượt chốt cuối từng vẽ tối đa 3 lần; lịch nạp tuần tự chính sách → dữ liệu lịch → Sale/OT.
- Delta realtime luôn gửi `force=1`, bỏ qua đệm máy chủ dù ghi dữ liệu đã xóa đệm khi mutation.
- Render nền bị gộp 1,2 giây nên dữ liệu mới hiện chậm; nhiều MutationObserver quét toàn trang sau mỗi render/toast; chụp màn hình cũ clone DOM + ghi localStorage thường xuyên.
- Bundle JS 3.267.812 byte bị nén gzip lại mỗi lượt tải, asset có hash chỉ cache 1 ngày.

## Đã sửa
- Dữ liệu chạy nền, màn cũ đứng nguyên; nguồn về gần nhau gộp một lượt vẽ 90ms, dữ liệu giống hệt không áp/vẽ lại, lượt chốt cuối không lặp apply/render.
- Delta/thao tác thường không ép `force=1`; chỉ lượt gọi tường minh `{force:true}` mới kéo tươi máy chủ.
- Lịch: chính sách + dữ liệu lịch + Sale/OT chạy song song.
- Render nền gộp 120ms thay 1,2 giây; modal/đang gõ vẫn hoãn.
- Observer chữ phụ/thông báo/lịch/phiếu cân chỉ quét node mới liên quan.
- Chụp màn hình cũ lúc trình duyệt rảnh, tối đa 10 giây/lượt; pagehide vẫn chụp ngay.
- Thông báo đang nạp mà có delta mới thì xếp một lượt bù, không mất cập nhật.
- Asset có hash cache immutable 1 năm; Brotli/gzip nén sẵn một lần và giữ RAM theo ETag.

## Kiểm chứng local
- Logic/source: 10/10 đạt.
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: version=v2.201226.72, legacyReady=true, legacyError="".
- app.js: 3.267.812 byte; Brotli 598.753 byte; gzip 837.648 byte; Cache-Control immutable.

## June nghiệm thu máy thật
- Đăng nhập: màn cũ/dữ liệu hiện ngay, không nháy nhiều lượt, thông báo đăng nhập/lịch không giật màn.
- Mở Lịch làm việc: dữ liệu cập nhật nền một lượt, không trắng/không nhảy cuộn.
- Thao tác thường và delta Ship/Sale/Kho: dữ liệu mới hiện nhanh, đang gõ/mở hộp thoại không bị vẽ đè.

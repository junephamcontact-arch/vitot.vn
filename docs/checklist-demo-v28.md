# CHECKLIST v1.191226.28 — KẾT NỐI NỀN TẢNG + HỘP CHƯA LƯU

## Kết nối & đồng bộ trong Cài đặt demo

- Màn 04 giữ nguyên panel/thẻ/nút/hộp thoại demo, không lớp phủ.
- Admin bấm **Thêm kết nối**, chọn nền tảng: Pancake POS, Neon/PostgreSQL,
  Pancake Inbox, Google Sheets, Google Drive, Shopee, Khác.
- Form chính chỉ tên kết nối + API Key/chuỗi kết nối.
- Pancake POS: **Quét shop** bằng API Key, hiện shop khóa có quyền,
  Admin tick đúng shop rồi **Kết nối shop đã tick**. Shop không tick
  không đổ dữ liệu. Cổng POS đã có nút **Chọn shop** để quét/tick lại.
- Neon: dán chuỗi kết nối, kết nối tất cả bảng theo đúng quyền
  đọc/ghi/thêm/sửa/xóa của chuỗi; không tick chọn bảng, bảng thêm sau
  tự nhận khi làm mới/hết đệm.
- Mỗi cổng hiện **Kết nối thành công / Lỗi kết nối / Chờ chọn shop /
  Chưa kiểm tra / Đã tắt**, lần kiểm tra gần nhất và khóa dạng che.
- Admin kiểm tra, sửa tên/khóa, tắt/bật, xóa có xác nhận. Giám đốc
  chỉ xem tổng quan trạng thái.
- Khóa chỉ gửi lên server, lưu mã hóa AES-256-GCM trong kho bền Neon
  khi máy chủ có chuỗi bền; trình duyệt không nhận lại khóa.
- Không tự nối lại POS June đã gỡ: Admin tự gắn API Key và tick shop.
- Danh sách cổng chỉ tải khi mở Cài đặt, đệm 15 phút. Dữ liệu màn
  liên quan qua lớp dữ liệu trung tâm, đệm 15 phút; sau thêm/sửa/tắt/
  xóa mới làm mới dữ liệu.
- Lịch cập nhật Shopee trong POS giữ ở màn 04: sửa giờ, cập nhật ngay.

## Hộp Cài đặt chưa lưu

- Sửa Phân quyền không còn đệ quy `refreshSetDirty`; nút Lưu/Hoàn tác
  bật đúng khi có nháp.
- Hai lớp chặn điều hướng dùng chung cờ rời màn: hộp chỉ mở một lần,
  đủ **Hủy** và **Rời đi và bỏ thay đổi**.
- Hủy giữ nguyên nháp và ở lại Cài đặt. Rời đi bỏ nháp rồi đi tiếp.
- Lưu/Hoàn tác ở Phân quyền, Bảo mật, Cấu hình nghiệp vụ hoạt động
  trên PC và Mobile.

## Kiểm chứng

- Harness trình duyệt mock Admin: mở đủ 10 màn Cài đặt PC/Mobile,
  bấm Hủy/Rời đi/Lưu/Hoàn tác ở 3 màn có nháp.
- Harness kết nối mock API: thêm POS quét/tick shop, thêm Neon không
  tick bảng, kiểm tra, sửa, tắt/bật, xóa; đếm lượt gọi danh sách cổng
  trong hạn đệm.
- `npm run check` và `npm run build` phải đạt trước khi bàn giao.
- Bản v28 để local, chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật.

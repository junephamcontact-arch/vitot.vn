# Checklist v2.201226.59

- June đề xuất hủy giữ ghi đè trang trống cho nhanh.
- Phân tích an toàn: không ghi đè trắng toàn bộ khi chưa biết ghi chú cũ, vì có thể xóa ghi chú Sale/Kho/Vận đơn. Chỉ ghi đè bằng phần còn lại sau khi bỏ đúng dòng Ship; phần còn lại chỉ còn khoảng trắng thì gửi một dấu cách thay vì `note=''` để tránh API POS coi chuỗi rỗng là không đổi/bỏ qua.
- Đường nhanh: ảnh chụp ghi chú ngay trước hủy giữ đã chứa dòng Ship thì ghi đè ngay bằng Key POS riêng của Ship, không chờ đọc POS trước; chưa có ảnh chụp mới đọc tươi. Đọc lại sau ghi vẫn là cổng kiểm chứng `cleared`, không báo xóa giả.
- Không dùng key Admin/key Ship đọc hồ để xóa thay.

## Kiểm chứng local
- Logic/source: 6/6 đạt.
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.59`, `legacyReady=true`, `legacyError=""`.
- June chưa nghiệm thu máy thật/POS thật; chưa đẩy GitHub/deploy.

## Nghiệm thu
- [ ] Giữ đơn, POS có đúng 1 dòng Ship trong ghi chú nội bộ.
- [ ] Hủy giữ, mở POS ngay: dòng Ship biến mất; ghi chú cũ còn nguyên, hoặc trang ghi chú trống nếu trước đó chỉ có dòng Ship.
- [ ] Thoát/vào lại: đơn ở hồ 8/9, ghi chú không còn dòng Ship.

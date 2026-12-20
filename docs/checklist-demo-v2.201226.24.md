# Checklist v2.201226.24 (local, chưa đẩy)

June 20/12/2026: Ship giữ đơn ở Đang đóng hàng và Chờ chuyển hàng đều ghi thông tin vào ghi chú nội bộ POS.

## Đã sửa
- Giữ bằng nút ở trạng thái 8/9, quét trực tiếp ở 9 và Vận đơn gán ở 8/9 đều qua cùng đường ghi ghi chú nội bộ POS.
- Mỗi lượt giữ/quét/gán thật luôn kiểm chứng ghi chú POS hiện tại, kể cả sổ từng ghi `ok`; thiếu hoặc sai dòng Ship thì ghi/thay đúng một dòng `Ship: <tên> - <SĐT>`, giữ nguyên ghi chú cũ và không ghi trùng.
- Tên Ship không còn phụ thuộc duy nhất ID seed cũ: ID nhân sự đổi sau chuyển dữ liệu vẫn lấy tên hồ sơ Ship đang hoạt động; SĐT lấy từ hồ sơ nếu có.
- Ghi chú lỗi không đảo ngược lượt giữ đơn; trạng thái pending/failed được vòng đồng bộ ghi bù, gồm cả Ship ngoài danh sách ID seed.
- Không chuyển trạng thái POS khi chỉ giữ/gán; quét trực tiếp giữ nguyên luồng xác nhận cầm hàng hiện hành.

## Kiểm chứng local
- `npm run check`, `npm run build`, healthz local đúng v2.201226.24.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật/POS thật.

# Checklist v2.221226.97 — Hộp Đã nhận mở được khi COD rỗng

## Nguyên nhân
- Đơn Đã gửi hàng có COD rỗng, hộp xác nhận Đã nhận gọi hàm vẽ tiền trên giá trị rỗng nên lỗi ngay khi dựng hộp.
- Hộp không mở, không thông báo, lệnh chưa tới POS nên trông như nút Đã nhận chết.

## Đã sửa đúng lỗi
- Sửa tại gốc một chỗ: hàm vẽ tiền nhận rỗng hiện `—`, có số giữ nguyên cách hiện như cũ, COD 0 vẫn hiện 0đ.
- Không đụng cổng trạng thái, hồ đơn, claim, giữ/hủy giữ, gán/gỡ, ghi POS một lần hay lưu Neon sau POS.

## Kiểm chứng
- Harness v97: COD rỗng hiện `—`; Đã nhận/Hủy với COD rỗng mở được hộp, xác nhận gọi ghi kết quả; COD có số hiện như cũ.
- `npm run check`; `npm run build`.
- [ ] Máy thật Ship: đơn Đã gửi hàng COD rỗng ấn Đã nhận mở hộp và chuyển trạng thái POS được.

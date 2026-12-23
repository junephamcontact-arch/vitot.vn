# Checklist v2.221226.96 — COD rỗng không làm lỗi thẻ Ship

## Nguyên nhân
- Thẻ Đơn của tôi có COD rỗng, hàm vẽ tiền gọi thẳng trên giá trị rỗng nên lỗi vẽ.
- Lớp bắt lỗi khôi phục màn Đơn chờ lấy cũ, trông như bấm Đơn của tôi không vào được. Số đếm và handler tab vẫn đúng.

## Đã sửa đúng lỗi
- COD rỗng hiện `—`.
- COD có số giữ nguyên cách hiện tiền như cũ.
- Không đụng handler tab, hồ đơn, claim, giữ/hủy giữ, gán/gỡ, ghi POS hay lưu Neon.

## Kiểm chứng
- Harness v96: thẻ COD rỗng vẽ được, hiện `—` và đủ 4 nút; COD có số hiện như cũ.
- `npm run check`; `npm run build`.
- [ ] Máy thật Ship: Đơn của tôi có 1 đơn COD rỗng, bấm vào được và thao tác được.

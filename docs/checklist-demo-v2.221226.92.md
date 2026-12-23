# Checklist v2.221226.92 — Giữ lại sau hủy giữ

June báo 21:25 23/12/2026: hủy giữ về Đơn chờ lấy nhưng không giữ lại được.

## Nguyên nhân
- Ghi bù sổ hủy giữ chạy chậm vá mọi dòng active, gồm lượt giữ lại mới, làm lượt mới bị coi đã hủy giữ; ghi tên Ship lên POS bị chặn và claim bị hoàn.
- Xóa claim Neon ghi bù không khóa theo lượt cũng có thể xóa lượt giữ lại.
- Claim/dòng sổ lượt cũ chưa xóa kịp chặn lượt giữ lại.

## Đã sửa
- Hủy giữ chỉ vá/xóa đúng lượt cũ theo claimed_at; lượt giữ lại claimed_at mới hơn không bị đụng.
- Lượt giữ lại tạo dòng sổ riêng, không tái dùng dòng lượt đã hủy giữ.
- Claim Neon lượt cũ có dấu hủy giữ được thay bằng lượt giữ lại.

## Kiểm chứng
- Harness v92; `npm run check`; `npm run build`.
- [ ] Máy thật: giữ -> hủy giữ -> giữ lại ngay cùng Ship, đơn vào Đơn của tôi, ghi chú POS là dòng Ship.
- [ ] Ship khác giữ lại sau hủy giữ được.

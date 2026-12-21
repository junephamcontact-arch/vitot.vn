# Checklist v2.201226.53 — Hết nháy/chậm hiển thị, ghi chú POS thẳng nền

- Nguyên nhân nháy: vẽ nền trong 1 giây sau chạm bị coi là thao tác người dùng và ép thay DOM kể cả HTML giống hệt; nay cùng màn chỉ thay DOM khi nội dung thật sự đổi.
- Nguyên nhân đơn chậm: giữ/quét/chụp/hủy/gán chờ ghi ghi chú POS + đọc lại kiểm chứng nhiều lượt; hồ đơn chờ đối chiếu Neon toàn bộ, khôi phục cấu hình và enrich từng thẻ thiếu tên Sale.
- Ghi/xóa ghi chú nội bộ POS: ghi thẳng một lượt bằng Key POS của chính Ship, giữ nguyên ghi chú cũ, đúng một dòng Ship, khóa theo đơn; bỏ đọc lại kiểm chứng trong đường thao tác. Việc ghi chạy nền, lỗi vào pending/clear_pending để quét nền thử lại/sửa lệch.
- Giữ/quét lạc quan ngay cả Đang đóng hàng/Chờ chuyển hàng; đáp thao tác không chờ nạp lại hồ. Hồ cũ đúng tài khoản hiện ngay từ bộ nhớ máy, dữ liệu mới thay nền.
- Hồ đơn: POS 8/9 khởi động song song với Neon; đối chiếu claim chạy nền tối đa 15 giây/lượt; enrich chỉ trường giao hàng thiết yếu, tối đa 12 thẻ, hai key song song.
- Kiểm chứng local: logic/source 10/10 đạt; `npm run check` đạt 518 file/13 bộ phận; `npm run build` đạt 200 lượt màn, 75 CSS + 442 JS; healthz local đúng v2.201226.53, `legacyReady=true`, `legacyError=""`.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật. Khi đẩy gồm backend riêng trước, sau đó src/docs/tools và file gốc; deploy xong kiểm `/healthz` đúng v2.201226.53.

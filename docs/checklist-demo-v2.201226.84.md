# Checklist v2.201226.84 — cắt truyền Neon

Ngày: 21/12/2026

## Số trước (panel June chụp 16:45 21/12/2026)
- Sale 971,5 MB / 51.804 truy vấn.
- Kho 718 MB / 26.196 truy vấn.
- Ship 1,14 GB / 57.128 truy vấn, 30 lỗi.
- Nhân viên 820,3 MB / 52.884 truy vấn.
- Tổng khoảng 3,65 GB trong 16,75 giờ, nhịp khoảng 218 MB/giờ; giữ nhịp này dự kiến khoảng 5,23 GB/ngày tổng 4 Neon.

## Nguyên nhân gốc
- Mọi POST qua backend thành công đều xóa toàn bộ đệm dữ liệu 15 phút, kể cả heartbeat loa Kho 60 giây, đọc thông báo, chấm công. Lượt tải màn kế tiếp kéo lại toàn bộ Neon.
- Mỗi cụm khóa màn hình là một đệm riêng: cùng một Neon bị kéo lại cho từng màn/scope dù đệm còn hạn.
- db.* kéo 12 bảng x 300 dòng mỗi Neon, gồm bảng không màn nào đọc.
- Khóa chung chấm công/lịch/thông báo hỏi cả 4 Neon mỗi lượt tải.

## Đã sửa một đợt
- Ghi qua backend chỉ bỏ đệm đúng dataset liên quan; heartbeat/presence/đăng nhập không bỏ đệm.
- Một đệm chuẩn cho mỗi Neon theo bộ phận, dùng chung mọi màn/scope trong 15 phút.
- db.* chỉ kéo bảng màn hình thật sự đọc: Sale 3 bảng, Kho 6, Ship 3, Nhân viên 1 (trước đây 12/Neon).
- Khóa chung chỉ lấy từ Neon Nhân viên và Neon của chính bộ phận người xem.

## Dự kiến sau sửa
- Lượt tải màn trong hạn đệm: 0 truy vấn Neon cho db.*/hr.*.
- Lượt kéo thật giảm khoảng 50–75% byte do ít bảng hơn và ít Neon chéo hơn; nhịp ngày kỳ vọng về dưới mốc cảnh báo 100 MB/ngày mỗi Neon nếu không có vòng lặp khác.
- Số sau thật phải đo bằng panel sau khi chạy ít nhất 1 giờ và sáng hôm sau; chưa có phiên Admin nên không tự kết luận số sau.

## Kiểm thử
- `node --check server.js`, `npm run check`, `npm run build`: xem kết quả lượt dựng v84.
- Nghiệm thu: mở Sale/Kho/Ship/Admin, dữ liệu vẫn hiện; thao tác ghi xong màn liên quan cập nhật; June chụp lại panel sau 1 giờ.

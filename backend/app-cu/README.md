# Backend app cũ Vitot (gộp nội bộ từ v1.201226.35)

Mã backend app cũ (v3.191226.202) chạy tiến trình con nội bộ 127.0.0.1
do `server.js` ở root spawn — cùng một Render service/repo `vitot.vn`,
giao diện demo ở root. PIN/phân quyền/thiết bị/vị trí/Neon/POS giữ
nguyên cấu hình env/settings như service cũ; biến môi trường đặt trên
Render (xem `.env.example` ở root), không nằm trong mã nguồn.

Khác biệt duy nhất so với bản chạy độc lập: lịch nền (POS sync/archive/
conn-auto/db4 auto/att sweep/bill cleanup/retention + phát lại hàng đợi
ghi POS) chỉ chạy khi `VITOT_LEGACY_BACKGROUND=1` — mặc định tắt để
chạy song song `vitot.onrender.com` không chạy trùng; chuyển hẳn một
service mới bật ở đúng một nơi. Thao tác tay/endpoint thủ công không đổi.
`HOST` được tôn trọng khi listen (root đặt 127.0.0.1 cho tiến trình con).

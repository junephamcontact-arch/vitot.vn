# Checklist v2.221226.105 — Tối ưu 3 đường đọc lặp Neon

## June chốt 23/12/2026
- Tối ưu 3 đường đọc: Kho danh mục/lô/biến động tồn, Ship summary/history/holds, Nhân viên staff.
- Không được động vào chức năng nào, chỉ tối ưu đường đọc/truyền. Giữ thao tác mượt/realtime, không đổi nghiệp vụ/giao diện.

## Số đo trước (panel 23:39 ngày 23/12/2026, ngày test nhiều deploy)
- Sale 4,72 MB · 3.165 truy vấn · 0 lỗi.
- Kho 149,76 MB · 9.760 truy vấn · 22 lỗi — vượt mốc 100 MB/ngày.
- Ship 158,16 MB · 34.101 truy vấn · 52 lỗi — vượt mốc 100 MB/ngày.
- Nhân viên 91,84 MB · 27.051 truy vấn · 0 lỗi — gần chạm mốc.

## Nguyên nhân đọc lặp
- Lớp dataset hỏi vân tay từng bảng riêng (Kho 6, Ship 3, HR tới 9 truy vấn/lượt làm tươi) và vân tay đổi là kéo lại 300 dòng/bảng, dù chỉ vài dòng ghi mới.
- Làm tươi nền gộp theo cụm khóa màn hình: mỗi cụm tự làm tươi 180 giây/lượt, cộng dồn kéo lặp cùng bảng; force tay không có cổng chung theo Neon.
- Quét bảng Neon + hỏi cột information_schema lặp theo hạn đệm 15 phút.
- Vân tay Kho/HR hash toàn bộ dòng mọi bảng; loadKho hỏi vân tay lặp cuối lượt.
- Ship khởi động/deploy kéo toàn bảng ship_stats_orders + quét toàn bộ lịch sử khử trùng.
- Đăng nhập sai PIN/xóa nhân sự ép nạp toàn bảng staff/thông báo/chấm công, bỏ qua cổng vân tay.

## Đã sửa đúng đường đọc/truyền
- Vân tay gộp một truy vấn cho mọi bảng của một Neon (dataset bộ phận + HR).
- Delta theo xmin: chỉ kéo dòng đổi, gộp vào cửa sổ đệm; xóa dòng, xóa+thêm cùng count, delta tràn/rỗng thì kéo đầy đủ như cũ.
- Làm tươi nền cổng theo Neon (180 giây/Neon), force tay gộp 60 giây/Neon; endpoint vận hành realtime Ship/Kho không đi đường dataset này.
- Quét bảng Neon 6 giờ/lượt (Admin mở Kết nối vẫn quét ngay), cột bảng đệm 24 giờ.
- Vân tay Kho/HR count + max(xmin), bỏ hash toàn dòng; loadKho dùng lại vân tay đầu lượt.
- Backfill Ship chỉ hỏi đúng mã claim/giao hiện hành; khử trùng chỉ cửa sổ ví 2 ngày.
- Đăng nhập/xóa nhân sự qua cổng vân tay (bỏ TTL, không bỏ kiểm tra đổi).

## Ước tính truyền sau (ngày vận hành thường, cần panel ngày thật kiểm chứng)
- Kho: ~150 MB → khoảng 35–55 MB/ngày.
- Ship: ~158 MB → khoảng 40–60 MB/ngày.
- Nhân viên: ~92 MB → khoảng 25–40 MB/ngày.
- Sale: ~5 MB → khoảng 3–4 MB/ngày.
- Cơ sở: delta cắt khoảng 90% byte lượt kéo bảng đã đổi; cổng theo Neon cắt lượt làm tươi trùng cụm khóa; vân tay gộp cắt truy vấn hỏi đổi. Ngày nhiều deploy vẫn cao hơn do nạp đầu sau restart.

## Kiểm chứng
- Harness v105: 19 PASS, 0 FAIL — vân tay gộp 1 truy vấn, delta/merge/cắt trần, xóa+thêm loại delta, cổng làm tươi/force/quét bảng, backfill/dedupe hẹp, login qua vân tay.
- `npm run check`: đạt 541 file/13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 85 CSS + 456 JS.
- [ ] Máy thật + panel ngày vận hành: đối chiếu MB/truy vấn 4 Neon mốc 08:00/12:00/17:00/21:00 so mốc 100 MB/ngày; Ship/Kho thao tác mượt như v104.

# MỤC LỤC ĐÓNG GÓI LUỒNG VẬN HÀNH VITOT

> Mốc: v6.311226.21 (31/12/2026). Mỗi gói một file, không trùng nội dung: mục đích, luồng chuẩn June nghiệm thu, giao diện PC/Mobile, quyền, dữ liệu nguồn, file/endpoint, cấm động, checklist, phần chờ nghiệm thu. Sửa luồng trong gói phải June duyệt riêng; xong cập nhật gói + version mốc tại đây.

| Gói | File | Trạng thái |
|---|---|---|
| Ship | [SHIP.md](SHIP.md) | Khóa cứng 24/12/2026 |
| Vận đơn | [VAN-DON.md](VAN-DON.md) | Khóa cứng cùng Ship |
| Thu ngân | [THU-NGAN.md](THU-NGAN.md) | Khóa cứng cùng Ship |
| Kho vận hành đóng gói | [KHO-VAN-HANH-DONG-GOI-2026-12-31.md](KHO-VAN-HANH-DONG-GOI-2026-12-31.md) | Đóng gói v6.311226.13, chờ nghiệm thu máy thật + panel Neon |
| Kho — Phiếu cân | [KHO-PHIEU-CAN.md](KHO-PHIEU-CAN.md) | Đóng gói 28/12/2026 |
| Kho nhập — Kế toán xác nhận ID POS | [KHO-NHAP-KE-TOAN-ID-POS.md](KHO-NHAP-KE-TOAN-ID-POS.md) | June chốt chuẩn 29/12/2026 |
| Kiểm soát kho Kế toán/Kế toán nội bộ | [KIEM-SOAT-KHO-KE-TOAN.md](KIEM-SOAT-KHO-KE-TOAN.md) | Live v57–v59, chờ nghiệm thu máy thật |
| Đệm POS nền Kho/Sale + bỏ giá | [DEM-POS-NEN-KHO-SALE-2026-12-29.md](DEM-POS-NEN-KHO-SALE-2026-12-29.md) | Live v62–v64, chờ nghiệm thu |
| Admin Sale | [ADMIN-SALE.md](ADMIN-SALE.md) | Live v31–v33, chờ nghiệm thu sửa/xóa test |
| HCNS/lịch/chấm công/Đơn từ | [HCNS-LICH-CHAM-CONG-DON-TU.md](HCNS-LICH-CHAM-CONG-DON-TU.md) | Live v18–v30, chờ nghiệm thu hai phía |
| Thẻ sản phẩm/modal phiếu | [THE-SAN-PHAM-MODAL-PHIEU.md](THE-SAN-PHAM-MODAL-PHIEU.md) | June khen mẫu 28/12/2026 |
| Tối ưu dữ liệu trong ngày Kho/Sale/Admin | [TOI-UU-DU-LIEU-TRONG-NGAY-KHO-SALE-ADMIN-2026-12-31.md](TOI-UU-DU-LIEU-TRONG-NGAY-KHO-SALE-ADMIN-2026-12-31.md) | Đóng băng v6.311226.4, chờ panel Neon nghiệm thu |
| Chuẩn UI nút + toast | [CHUAN-UI-NUT-TOAST-2026-12-31.md](CHUAN-UI-NUT-TOAST-2026-12-31.md) | June chốt 31/12/2026, live v6.311226.15 chờ nghiệm thu PC/Mobile |
| Marketing Ads báo cáo hằng ngày | [MARKETING-ADS-BAO-CAO-HANG-NGAY-2026-12-31.md](MARKETING-ADS-BAO-CAO-HANG-NGAY-2026-12-31.md) | Live v6.311226.16, chờ nghiệm thu điền/sửa/xóa/so sánh |
| Chuẩn lọc lịch toàn app | [CHUAN-LOC-LICH-2026-12-31.md](CHUAN-LOC-LICH-2026-12-31.md) | June chốt 31/12/2026, live v6.311226.21 chờ nghiệm thu PC/Mobile |
| Chuẩn tiêu đề topbar | [CHUAN-TIEU-DE-TOPBAR-2026-12-31.md](CHUAN-TIEU-DE-TOPBAR-2026-12-31.md) | June chốt 31/12/2026, live v6.311226.20 chờ nghiệm thu PC/Mobile |
| Chuẩn thanh tab chính cố định | [CHUAN-TAB-CHINH-CO-DINH-2027-01-01.md](CHUAN-TAB-CHINH-CO-DINH-2027-01-01.md) | **Done — June chốt 01/01/2027, live v6.010127.50, đóng gói/khóa** |
| Chuẩn shape/bảng PC-Mobile | [CHUAN-SHAPE-BANG-PC-MOBILE-2027-01-01.md](CHUAN-SHAPE-BANG-PC-MOBILE-2027-01-01.md) | June chốt 01/01/2027 20:02, live v6.010127.59 chờ nghiệm thu PC/Mobile |
| Audit code thừa | [AUDIT-CODE-THUA-2026-12-28.md](AUDIT-CODE-THUA-2026-12-28.md) | Tham chiếu dọn code |

## Nguyên tắc chung mọi gói
- Giao diện demo June duyệt là chuẩn diện mạo PC/Mobile; chỉ sửa chức năng/logic/dữ liệu/phân quyền, đổi diện mạo June chốt riêng.
- Một chức năng một chỗ, một nguồn dữ liệu; quản lí chung màn xem như nhau.
- Cập nhật bản mới im lặng, áp dụng khi chuyển màn/đăng nhập lại; mỗi deploy tăng version.
- Đường truyền: delta/đệm, không polling dày; yêu cầu tốn truyền báo June trước kèm MB/ngày.
- Không PIN/Key/secret trong tài liệu/chat/Drive/GitHub.

## 3 nguyên tắc June chốt 31/12/2026
1. Hệ thống vận hành độc lập, không AI can thiệp; chỉ mở sẵn cổng chờ kết nối nền tảng được cấu hình.
2. Luồng vận hành tốt thì lean code gọn gàng, sau đó đóng gói; một chức năng một chỗ, một nguồn dữ liệu.
3. Tối ưu đường truyền/token, hiệu suất tối đa; delta/gương RAM/đệm dùng chung, không polling dày/nạp toàn bảng.

# CẤU TRÚC MÀN — ROUTE — QUYỀN (v2.201226.57)

Demo nguyên văn v24 (SHA-256 `038682b49134c432f30aa2c24eeb77e552262bcc371786e8f0f7f1bce7bad2d7`) tách từng màn thành file riêng trong `src/departments/<bộ-phận>/screens/`, CSS/JS nạp đúng thứ tự gốc theo `docs/source-manifest.json`. Đăng nhập PIN thật qua `/api/auth/*`; bộ phận lấy từ tài khoản, chỉ thấy màn của bộ phận mình; không thanh chuyển bộ phận demo; không lớp phủ chèn panel — dữ liệu chỉ điền vào phần tử demo sẵn có.

## admin — Admin (25 màn, khóa dữ liệu: pos.today, pos.shopee, db.sale, db.kho, db.ship, db.nhanvien, db.tables, hr.people, hr.attendance, hr.schedule, hr.leave, hr.contracts, hr.payroll, ops.today)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/admin/tong-quan` | Trang chủ | `src/departments/admin/screens/0017-tong-quan.js` |
| `/admin/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/admin/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/admin/thong-bao` | Thông báo | `src/departments/admin/screens/0039-thong-bao.js` |
| `/admin/cai-dat` | Tài khoản | `src/departments/admin/screens/0040-cai-dat.js` |
| `/admin/van-don-giam-sat` | Vận đơn | `src/departments/admin/screens/0036-van-don-giam-sat.js` |
| `/admin/tong-quan-sale` | Tổng quan Sale | `src/departments/admin/screens/0024-tong-quan-sale.js` |
| `/admin/ke-hoach-kpi` | Kế hoạch KPI | `src/departments/admin/screens/0025-ke-hoach-kpi.js` |
| `/admin/bao-cao-sale` | Báo cáo Sale | `src/departments/admin/screens/0215-bao-cao-sale.js` |
| `/admin/lich-sale` | Lịch Sale | `src/departments/admin/screens/0027-lich-sale.js` |
| `/admin/giam-sat-cham-cong` | Giám sát chấm công | `src/departments/admin/screens/0028-giam-sat-cham-cong.js` |
| `/admin/ca-chuan` | Hình thức mặc định | `src/departments/admin/screens/0029-ca-chuan.js` |
| `/admin/loi-phat` | Lỗi & phạt | `src/departments/admin/screens/0030-loi-phat.js` |
| `/admin/danh-gia` | Đánh giá năng lực | `src/departments/admin/screens/0031-danh-gia.js` |
| `/admin/chuong-trinh-sale` | Chương trình Sale | `src/departments/admin/screens/0032-chuong-trinh-sale.js` |
| `/admin/kho-so` | Kho (phiếu & số) | `src/departments/admin/screens/0033-kho-so.js` |
| `/admin/de-xuat-nhap` | Đề xuất nhập | `src/departments/admin/screens/0034-de-xuat-nhap.js` |
| `/admin/doi-soat-dvvc` | Đối soát đối tác | `src/departments/admin/screens/0035-doi-soat-dvvc.js` |
| `/admin/nhan-vien-dang-lam` | Nhân viên đang làm | `src/departments/admin/screens/0023-nhan-vien-dang-lam.js` |
| `/admin/nhac-viec` | Nhắc việc | `src/departments/admin/screens/0214-nhac-viec.js` |
| `/admin/nhan-su` | Nhân sự | `src/departments/admin/screens/0037-nhan-su.js` |
| `/admin/theo-doi` | Theo dõi thao tác | `src/departments/admin/screens/0038-theo-doi.js` |
| `/admin/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/admin/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/admin/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/admin/screens/0080-quy-trinh-quy-dinh.js` |

## sale — Sale (17 màn, khóa dữ liệu: db.sale, inbox.pages, sheets.tabs, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/sale/trang-chu` | Trang chủ | `src/departments/sale/screens/0339-trang-chu.js` |
| `/sale/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/sale/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/sale/thong-bao` | Thông báo | `src/departments/sale/screens/0050-thong-bao.js` |
| `/sale/tai-khoan` | Tài khoản | `src/departments/sale/screens/0051-tai-khoan.js` |
| `/sale/lich-lam` | Lịch làm | `src/departments/sale/screens/0043-lich-lam.js` |
| `/sale/phieu-can` | Phiếu cân | `src/departments/sale/screens/0047-phieu-can.js` |
| `/sale/bao-cao-ngay` | Báo cáo ngày | `src/departments/sale/screens/0042-bao-cao-ngay.js` |
| `/sale/kpi-cua-toi` | KPI của tôi | `src/departments/sale/screens/0211-kpi-cua-toi.js` |
| `/sale/loi-cua-toi` | Lỗi & phạt của tôi | `src/departments/sale/screens/0210-loi-cua-toi.js` |
| `/sale/chuong-trinh` | Chương trình Sale | `src/departments/sale/screens/0046-chuong-trinh.js` |
| `/sale/cham-cong` | Chấm công | `src/departments/sale/screens/0044-cham-cong.js` |
| `/sale/ot` | Đăng ký OT | `src/departments/sale/screens/0048-ot.js` |
| `/sale/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/sale/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/sale/nhac-viec` | Nhắc việc của tôi | `src/departments/sale/screens/0212-nhac-viec.js` |
| `/sale/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/sale/screens/0081-quy-trinh-quy-dinh.js` |

## kho — Kho (20 màn, khóa dữ liệu: db.kho, sheets.tabs, drive.files, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/kho/trang-chu` | Trang chủ | `src/departments/kho/screens/0341-trang-chu.js` |
| `/kho/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/kho/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/kho/thong-bao` | Thông báo | `src/departments/kho/screens/0063-thong-bao.js` |
| `/kho/tai-khoan` | Tài khoản | `src/departments/kho/screens/0064-tai-khoan.js` |
| `/kho/phieu-can` | Phiếu cân | `src/departments/kho/screens/0053-phieu-can.js` |
| `/kho/nhap-hang` | Nhập hàng | `src/departments/kho/screens/0054-nhap-hang.js` |
| `/kho/xuat-hang` | Xuất hàng | `src/departments/kho/screens/0055-xuat-hang.js` |
| `/kho/kiem-kho` | Kiểm kho | `src/departments/kho/screens/0056-kiem-kho.js` |
| `/kho/che-bien` | Chế biến | `src/departments/kho/screens/0057-che-bien.js` |
| `/kho/doi-soat` | Đối soát trừ kho | `src/departments/kho/screens/0058-doi-soat.js` |
| `/kho/tra-cuu-ton` | Tra cứu tồn | `src/departments/kho/screens/0216-tra-cuu-ton.js` |
| `/kho/de-xuat-nhap` | Đề xuất nhập | `src/departments/kho/screens/0061-de-xuat-nhap.js` |
| `/kho/lich-su` | Lịch sử phiếu | `src/departments/kho/screens/0217-lich-su.js` |
| `/kho/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/kho/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/kho/lich-kho` | Lịch kho | `src/departments/kho/screens/0060-lich-kho.js` |
| `/kho/loi-cua-toi` | Lỗi & phạt của tôi | `src/departments/kho/screens/0077-loi-cua-toi.js` |
| `/kho/nhac-viec` | Nhắc việc của tôi | `src/departments/kho/screens/0213-nhac-viec.js` |
| `/kho/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/kho/screens/0082-quy-trinh-quy-dinh.js` |

## vandon — Vận đơn (13 màn, khóa dữ liệu: pos.today, db.ship, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/vandon/tong-quan-dvvc` | Trang chủ | `src/departments/van-don/screens/0343-tong-quan-dvvc.js` |
| `/vandon/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/vandon/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/vandon/thong-bao` | Thông báo | `src/departments/van-don/screens/0070-thong-bao.js` |
| `/vandon/tai-khoan` | Tài khoản | `src/departments/van-don/screens/0071-tai-khoan.js` |
| `/vandon/dieu-phoi` | Điều phối | `src/departments/van-don/screens/0067-dieu-phoi.js` |
| `/vandon/doi-soat-cod` | COD | `src/departments/van-don/screens/0068-doi-soat-cod.js` |
| `/vandon/giam-sat-ship` | Giám sát ship | `src/departments/van-don/screens/0066-giam-sat-ship.js` |
| `/vandon/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/vandon/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/vandon/loi-cua-toi` | Lỗi & phạt của tôi | `src/departments/van-don/screens/0078-loi-cua-toi.js` |
| `/vandon/nhac-viec` | Nhắc việc | `src/departments/van-don/screens/0069-nhac-viec.js` |
| `/vandon/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/van-don/screens/0083-quy-trinh-quy-dinh.js` |

## ship — Ship (11 màn, khóa dữ liệu: db.ship, pos.today, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/ship/don-cua-toi` | Trang chủ | `src/departments/ship/screens/0072-don-cua-toi.js` |
| `/ship/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/ship/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/ship/thong-bao` | Thông báo | `src/departments/ship/screens/0075-thong-bao.js` |
| `/ship/tai-khoan` | Tài khoản | `src/departments/ship/screens/0076-tai-khoan.js` |
| `/ship/tien-cua-toi` | Ví tiền | `src/departments/ship/screens/0073-tien-cua-toi.js` |
| `/ship/anh-bill` | Ảnh bill | `src/departments/ship/screens/0074-anh-bill.js` |
| `/ship/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/ship/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/ship/loi-cua-toi` | Lỗi & phạt của tôi | `src/departments/ship/screens/0079-loi-cua-toi.js` |
| `/ship/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/ship/screens/0084-quy-trinh-quy-dinh.js` |

## giamdoc — Giám đốc (25 màn, khóa dữ liệu: pos.today, pos.shopee, db.sale, db.kho, db.ship, db.nhanvien, db.tables, hr.people, hr.attendance, hr.schedule, hr.leave, hr.contracts, hr.payroll, ops.today)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/giamdoc/tong-quan` | Trang chủ | `src/departments/admin/screens/0017-tong-quan.js` |
| `/giamdoc/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/giamdoc/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/giamdoc/thong-bao` | Thông báo | `src/departments/admin/screens/0039-thong-bao.js` |
| `/giamdoc/cai-dat` | Tài khoản | `src/departments/admin/screens/0040-cai-dat.js` |
| `/giamdoc/van-don-giam-sat` | Vận đơn | `src/departments/admin/screens/0036-van-don-giam-sat.js` |
| `/giamdoc/tong-quan-sale` | Tổng quan Sale | `src/departments/admin/screens/0024-tong-quan-sale.js` |
| `/giamdoc/ke-hoach-kpi` | Kế hoạch KPI | `src/departments/admin/screens/0025-ke-hoach-kpi.js` |
| `/giamdoc/bao-cao-sale` | Báo cáo Sale | `src/departments/admin/screens/0215-bao-cao-sale.js` |
| `/giamdoc/lich-sale` | Lịch Sale | `src/departments/admin/screens/0027-lich-sale.js` |
| `/giamdoc/giam-sat-cham-cong` | Giám sát chấm công | `src/departments/admin/screens/0028-giam-sat-cham-cong.js` |
| `/giamdoc/ca-chuan` | Hình thức mặc định | `src/departments/admin/screens/0029-ca-chuan.js` |
| `/giamdoc/loi-phat` | Lỗi & phạt | `src/departments/admin/screens/0030-loi-phat.js` |
| `/giamdoc/danh-gia` | Đánh giá năng lực | `src/departments/admin/screens/0031-danh-gia.js` |
| `/giamdoc/chuong-trinh-sale` | Chương trình Sale | `src/departments/admin/screens/0032-chuong-trinh-sale.js` |
| `/giamdoc/kho-so` | Kho (phiếu & số) | `src/departments/admin/screens/0033-kho-so.js` |
| `/giamdoc/de-xuat-nhap` | Đề xuất nhập | `src/departments/admin/screens/0034-de-xuat-nhap.js` |
| `/giamdoc/doi-soat-dvvc` | Đối soát đối tác | `src/departments/admin/screens/0035-doi-soat-dvvc.js` |
| `/giamdoc/nhan-vien-dang-lam` | Nhân viên đang làm | `src/departments/admin/screens/0023-nhan-vien-dang-lam.js` |
| `/giamdoc/nhac-viec` | Nhắc việc | `src/departments/admin/screens/0214-nhac-viec.js` |
| `/giamdoc/nhan-su` | Nhân sự | `src/departments/admin/screens/0037-nhan-su.js` |
| `/giamdoc/theo-doi` | Theo dõi thao tác | `src/departments/admin/screens/0038-theo-doi.js` |
| `/giamdoc/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/giamdoc/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/giamdoc/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/admin/screens/0080-quy-trinh-quy-dinh.js` |

## ketoan — Kế toán (12 màn, khóa dữ liệu: pos.today, db.ship, db.kho, db.tables, sheets.tabs, drive.files, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/ketoan/tong-quan-kiem-soat` | Trang chủ | `src/departments/ke-toan-noi-bo/screens/0247-tong-quan-kiem-soat.js` |
| `/ketoan/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/ketoan/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/ketoan/thong-bao` | Thông báo | `src/departments/ke-toan-noi-bo/screens/0259-thong-bao.js` |
| `/ketoan/tai-khoan` | Tài khoản | `src/departments/ke-toan-noi-bo/screens/0261-tai-khoan.js` |
| `/ketoan/doi-soat-thu-ngan` | Thu ngân | `src/departments/ke-toan-noi-bo/screens/0248-doi-soat-thu-ngan.js` |
| `/ketoan/tra-phi-ship-nha` | Phí ship | `src/departments/ke-toan-noi-bo/screens/0249-tra-phi-ship-nha.js` |
| `/ketoan/doi-soat-tien-hang-ngay` | Đối soát tiền ngày | `src/departments/ke-toan-noi-bo/screens/0250-doi-soat-tien-hang-ngay.js` |
| `/ketoan/kiem-soat-nhap-xuat-kho` | Kiểm soát kho | `src/departments/ke-toan-noi-bo/screens/0251-kiem-soat-nhap-xuat-kho.js` |
| `/ketoan/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/ketoan/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/ketoan/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/ke-toan-noi-bo/screens/0260-quy-trinh-quy-dinh.js` |

## hcns — HCNS (14 màn, khóa dữ liệu: hr.people, hr.attendance, hr.schedule, hr.leave, hr.contracts, hr.payroll, hr.notifications, hr.reminders, hr.errors, db.nhanvien, sheets.tabs, drive.files)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/hcns/tong-quan-nhan-su` | Trang chủ | `src/departments/hcns/screens/0252-tong-quan-nhan-su.js` |
| `/hcns/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/hcns/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/hcns/thong-bao` | Thông báo | `src/departments/hcns/screens/0262-thong-bao.js` |
| `/hcns/tai-khoan` | Tài khoản | `src/departments/hcns/screens/0264-tai-khoan.js` |
| `/hcns/cham-cong` | Chấm công | `src/departments/hcns/screens/0254-cham-cong.js` |
| `/hcns/nghi-phep` | Nghỉ phép | `src/departments/hcns/screens/0256-nghi-phep.js` |
| `/hcns/nhan-su` | Nhân sự | `src/departments/hcns/screens/0253-nhan-su.js` |
| `/hcns/lich-lam-viec` | Lịch làm việc | `src/departments/hcns/screens/0255-lich-lam-viec.js` |
| `/hcns/hop-dong` | Hợp đồng & hồ sơ | `src/departments/hcns/screens/0257-hop-dong.js` |
| `/hcns/luong` | Lương thưởng/phạt | `src/departments/hcns/screens/0258-luong.js` |
| `/hcns/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/hcns/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/hcns/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/hcns/screens/0263-quy-trinh-quy-dinh.js` |

## thungan — Thu ngân (13 màn, khóa dữ liệu: pos.today, db.ship, sheets.tabs, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/thungan/tong-quan-thu-tien` | Trang chủ | `src/departments/thu-ngan/screens/0265-tong-quan-thu-tien.js` |
| `/thungan/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/thungan/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/thungan/thong-bao` | Thông báo | `src/departments/thu-ngan/screens/0271-thong-bao.js` |
| `/thungan/tai-khoan` | Tài khoản | `src/departments/thu-ngan/screens/0273-tai-khoan.js` |
| `/thungan/cod-ship-nop` | COD | `src/departments/thu-ngan/screens/0266-cod-ship-nop.js` |
| `/thungan/doi-soat-cuoi-ngay` | Đối soát | `src/departments/thu-ngan/screens/0268-doi-soat-cuoi-ngay.js` |
| `/thungan/tien-mat-chuyen-khoan` | Tiền mặt · CK | `src/departments/thu-ngan/screens/0267-tien-mat-chuyen-khoan.js` |
| `/thungan/phi-ship-quay` | Phí ship tại quầy | `src/departments/thu-ngan/screens/0269-phi-ship-quay.js` |
| `/thungan/bao-cao-ca` | Báo cáo ca | `src/departments/thu-ngan/screens/0270-bao-cao-ca.js` |
| `/thungan/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/thungan/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/thungan/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/thu-ngan/screens/0272-quy-trinh-quy-dinh.js` |

## quantri — Quản trị & Tối ưu (13 màn, khóa dữ liệu: ops.today, pos.today, pos.shopee, db.tables, db.sale, db.kho, db.ship, db.nhanvien, hr.people, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors, inbox.pages, sheets.tabs, drive.files, shopee.shop)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/quantri/tong-quan-he-thong` | Trang chủ | `src/departments/quan-tri-toi-uu/screens/0231-tong-quan-he-thong.js` |
| `/quantri/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/quantri/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/quantri/thong-bao` | Thông báo | `(màn sinh lúc chạy từ component demo)` |
| `/quantri/tai-khoan` | Tài khoản | `(màn sinh lúc chạy từ component demo)` |
| `/quantri/van-de-he-thong` | Vấn đề | `src/departments/quan-tri-toi-uu/screens/0373-van-de-he-thong.js` |
| `/quantri/cai-tien` | Cải tiến | `src/departments/quan-tri-toi-uu/screens/0235-cai-tien.js` |
| `/quantri/luong-kin-diem-nghen` | Luồng kín | `src/departments/quan-tri-toi-uu/screens/0232-luong-kin-diem-nghen.js` |
| `/quantri/bao-cao-giam-doc` | Báo cáo Giám đốc | `src/departments/quan-tri-toi-uu/screens/0374-bao-cao-giam-doc.js` |
| `/quantri/app-du-lieu-ket-noi` | App & kết nối | `src/departments/quan-tri-toi-uu/screens/0234-app-du-lieu-ket-noi.js` |
| `/quantri/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/quantri/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/quantri/quy-trinh-quy-dinh` | Quy trình & Quy định | `(màn sinh lúc chạy từ component demo)` |

## mkt — MKT Ads (12 màn, khóa dữ liệu: inbox.pages, pos.today, sheets.tabs, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/mkt/tong-quan-ads` | Trang chủ | `src/departments/mkt-ads/screens/0236-tong-quan-ads.js` |
| `/mkt/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/mkt/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/mkt/thong-bao` | Thông báo | `(màn sinh lúc chạy từ component demo)` |
| `/mkt/tai-khoan` | Tài khoản | `(màn sinh lúc chạy từ component demo)` |
| `/mkt/chien-dich` | Chiến dịch | `src/departments/mkt-ads/screens/0237-chien-dich.js` |
| `/mkt/lead-ban-giao` | Lead | `src/departments/mkt-ads/screens/0238-lead-ban-giao.js` |
| `/mkt/chi-phi-quang-cao` | Chi phí quảng cáo | `src/departments/mkt-ads/screens/0239-chi-phi-quang-cao.js` |
| `/mkt/bao-cao-ads` | Báo cáo hiệu quả | `src/departments/mkt-ads/screens/0240-bao-cao-ads.js` |
| `/mkt/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/mkt/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/mkt/quy-trinh-quy-dinh` | Quy trình & Quy định | `(màn sinh lúc chạy từ component demo)` |

## shopee — Shopee (12 màn, khóa dữ liệu: pos.shopee, pos.today, shopee.shop, sheets.tabs, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/shopee/tong-quan-shopee` | Trang chủ | `src/departments/shopee/screens/0241-tong-quan-shopee.js` |
| `/shopee/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/shopee/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/shopee/thong-bao` | Thông báo | `(màn sinh lúc chạy từ component demo)` |
| `/shopee/tai-khoan` | Tài khoản | `(màn sinh lúc chạy từ component demo)` |
| `/shopee/don-shopee` | Đơn sàn | `src/departments/shopee/screens/0242-don-shopee.js` |
| `/shopee/doi-soat-san` | Đối soát | `src/departments/shopee/screens/0245-doi-soat-san.js` |
| `/shopee/ban-giao-kho-san` | Bàn giao đối tác | `src/departments/shopee/screens/0243-ban-giao-kho-san.js` |
| `/shopee/hoan-huy-san` | Hoàn / hủy đơn sàn | `src/departments/shopee/screens/0244-hoan-huy-san.js` |
| `/shopee/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/shopee/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/shopee/quy-trinh-quy-dinh` | Quy trình & Quy định | `(màn sinh lúc chạy từ component demo)` |

## ketoan-th — Kế toán tổng hợp (13 màn, khóa dữ liệu: pos.today, pos.shopee, db.ship, db.kho, db.tables, sheets.tabs, drive.files, hr.attendance, hr.schedule, hr.notifications, hr.reminders, hr.errors)

| Route | Màn | File định nghĩa |
|---|---|---|
| `/ketoan-th/tong-quan-tong-hop` | Trang chủ | `(màn sinh lúc chạy từ component demo)` |
| `/ketoan-th/chuc-nang` | Chức năng | `(màn sinh lúc chạy từ component demo)` |
| `/ketoan-th/dong-gop-cai-tien` | Đóng góp cải tiến | `(màn sinh lúc chạy từ component demo)` |
| `/ketoan-th/thong-bao` | Thông báo | `src/departments/ke-toan-noi-bo/screens/0259-thong-bao.js` |
| `/ketoan-th/tai-khoan` | Tài khoản | `src/departments/ke-toan-noi-bo/screens/0261-tai-khoan.js` |
| `/ketoan-th/doi-soat-thu-ngan` | Thu ngân | `src/departments/ke-toan-noi-bo/screens/0248-doi-soat-thu-ngan.js` |
| `/ketoan-th/tra-phi-ship-nha` | Phí ship | `src/departments/ke-toan-noi-bo/screens/0249-tra-phi-ship-nha.js` |
| `/ketoan-th/tong-quan-kiem-soat` | Tổng quan kiểm soát | `src/departments/ke-toan-noi-bo/screens/0247-tong-quan-kiem-soat.js` |
| `/ketoan-th/doi-soat-tien-hang-ngay` | Đối soát tiền ngày | `src/departments/ke-toan-noi-bo/screens/0250-doi-soat-tien-hang-ngay.js` |
| `/ketoan-th/kiem-soat-nhap-xuat-kho` | Kiểm soát kho | `src/departments/ke-toan-noi-bo/screens/0251-kiem-soat-nhap-xuat-kho.js` |
| `/ketoan-th/cay-van-hanh` | Cây vận hành Vitot | `(màn sinh lúc chạy từ component demo)` |
| `/ketoan-th/luong-kin-van-hanh` | Luồng kín vận hành | `(màn sinh lúc chạy từ component demo)` |
| `/ketoan-th/quy-trinh-quy-dinh` | Quy trình & Quy định | `src/departments/ke-toan-noi-bo/screens/0260-quy-trinh-quy-dinh.js` |

Tổng: 13 bộ phận, 200 lượt màn menu.

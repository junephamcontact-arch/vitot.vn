"use strict";
/* Danh mục màn độc lập sinh tự động từ DEPTS nguyên văn demo.
   Mỗi màn: route /<bộ-phận>/<màn>, file định nghĩa riêng, quyền = bộ phận đăng nhập.
   Sinh lại: node tools/gen-screen-registry.mjs */
window.VITOT_SCREENS = {
 "admin": {
  "name": "Admin",
  "role": "Admin",
  "home": "tong-quan",
  "dataKeys": [
   "pos.today",
   "pos.shopee",
   "db.sale",
   "db.kho",
   "db.ship",
   "db.nhanvien",
   "db.tables",
   "hr.people",
   "hr.attendance",
   "hr.schedule",
   "hr.leave",
   "hr.contracts",
   "hr.payroll",
   "ops.today"
  ],
  "screens": [
   {
    "screen": "tong-quan",
    "title": "Trang chủ",
    "route": "/admin/tong-quan",
    "file": "src/departments/admin/screens/0017-tong-quan.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/admin/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/admin/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/admin/thong-bao",
    "file": "src/departments/admin/screens/0039-thong-bao.js"
   },
   {
    "screen": "cai-dat",
    "title": "Tài khoản",
    "route": "/admin/cai-dat",
    "file": "src/departments/admin/screens/0040-cai-dat.js"
   },
   {
    "screen": "van-don-giam-sat",
    "title": "Vận đơn",
    "route": "/admin/van-don-giam-sat",
    "file": "src/departments/admin/screens/0036-van-don-giam-sat.js"
   },
   {
    "screen": "tong-quan-sale",
    "title": "Tổng quan Sale",
    "route": "/admin/tong-quan-sale",
    "file": "src/departments/admin/screens/0024-tong-quan-sale.js"
   },
   {
    "screen": "ke-hoach-kpi",
    "title": "Kế hoạch KPI",
    "route": "/admin/ke-hoach-kpi",
    "file": "src/departments/admin/screens/0025-ke-hoach-kpi.js"
   },
   {
    "screen": "bao-cao-sale",
    "title": "Báo cáo Sale",
    "route": "/admin/bao-cao-sale",
    "file": "src/departments/admin/screens/0215-bao-cao-sale.js"
   },
   {
    "screen": "lich-sale",
    "title": "Lịch Sale",
    "route": "/admin/lich-sale",
    "file": "src/departments/admin/screens/0027-lich-sale.js"
   },
   {
    "screen": "giam-sat-cham-cong",
    "title": "Giám sát chấm công",
    "route": "/admin/giam-sat-cham-cong",
    "file": "src/departments/admin/screens/0028-giam-sat-cham-cong.js"
   },
   {
    "screen": "ca-chuan",
    "title": "Hình thức mặc định",
    "route": "/admin/ca-chuan",
    "file": "src/departments/admin/screens/0029-ca-chuan.js"
   },
   {
    "screen": "loi-phat",
    "title": "Lỗi & phạt",
    "route": "/admin/loi-phat",
    "file": "src/departments/admin/screens/0030-loi-phat.js"
   },
   {
    "screen": "danh-gia",
    "title": "Đánh giá năng lực",
    "route": "/admin/danh-gia",
    "file": "src/departments/admin/screens/0031-danh-gia.js"
   },
   {
    "screen": "chuong-trinh-sale",
    "title": "Chương trình Sale",
    "route": "/admin/chuong-trinh-sale",
    "file": "src/departments/admin/screens/0032-chuong-trinh-sale.js"
   },
   {
    "screen": "kho-so",
    "title": "Kho (phiếu & số)",
    "route": "/admin/kho-so",
    "file": "src/departments/admin/screens/0033-kho-so.js"
   },
   {
    "screen": "de-xuat-nhap",
    "title": "Đề xuất nhập",
    "route": "/admin/de-xuat-nhap",
    "file": "src/departments/admin/screens/0034-de-xuat-nhap.js"
   },
   {
    "screen": "doi-soat-dvvc",
    "title": "Đối soát đối tác",
    "route": "/admin/doi-soat-dvvc",
    "file": "src/departments/admin/screens/0035-doi-soat-dvvc.js"
   },
   {
    "screen": "nhan-vien-dang-lam",
    "title": "Nhân viên đang làm",
    "route": "/admin/nhan-vien-dang-lam",
    "file": "src/departments/admin/screens/0023-nhan-vien-dang-lam.js"
   },
   {
    "screen": "nhac-viec",
    "title": "Nhắc việc",
    "route": "/admin/nhac-viec",
    "file": "src/departments/admin/screens/0214-nhac-viec.js"
   },
   {
    "screen": "nhan-su",
    "title": "Nhân sự",
    "route": "/admin/nhan-su",
    "file": "src/departments/admin/screens/0037-nhan-su.js"
   },
   {
    "screen": "theo-doi",
    "title": "Theo dõi thao tác",
    "route": "/admin/theo-doi",
    "file": "src/departments/admin/screens/0038-theo-doi.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/admin/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/admin/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/admin/quy-trinh-quy-dinh",
    "file": "src/departments/admin/screens/0080-quy-trinh-quy-dinh.js"
   }
  ]
 },
 "sale": {
  "name": "Sale",
  "role": "Sale",
  "home": "trang-chu",
  "dataKeys": [
   "db.sale",
   "inbox.pages",
   "sheets.tabs",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors"
  ],
  "screens": [
   {
    "screen": "trang-chu",
    "title": "Trang chủ",
    "route": "/sale/trang-chu",
    "file": "src/departments/sale/screens/0339-trang-chu.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/sale/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/sale/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/sale/thong-bao",
    "file": "src/departments/sale/screens/0050-thong-bao.js"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/sale/tai-khoan",
    "file": "src/departments/sale/screens/0051-tai-khoan.js"
   },
   {
    "screen": "lich-lam",
    "title": "Lịch làm",
    "route": "/sale/lich-lam",
    "file": "src/departments/sale/screens/0043-lich-lam.js"
   },
   {
    "screen": "phieu-can",
    "title": "Phiếu cân",
    "route": "/sale/phieu-can",
    "file": "src/departments/sale/screens/0047-phieu-can.js"
   },
   {
    "screen": "bao-cao-ngay",
    "title": "Báo cáo ngày",
    "route": "/sale/bao-cao-ngay",
    "file": "src/departments/sale/screens/0042-bao-cao-ngay.js"
   },
   {
    "screen": "kpi-cua-toi",
    "title": "KPI của tôi",
    "route": "/sale/kpi-cua-toi",
    "file": "src/departments/sale/screens/0211-kpi-cua-toi.js"
   },
   {
    "screen": "loi-cua-toi",
    "title": "Lỗi & phạt của tôi",
    "route": "/sale/loi-cua-toi",
    "file": "src/departments/sale/screens/0210-loi-cua-toi.js"
   },
   {
    "screen": "chuong-trinh",
    "title": "Chương trình Sale",
    "route": "/sale/chuong-trinh",
    "file": "src/departments/sale/screens/0046-chuong-trinh.js"
   },
   {
    "screen": "cham-cong",
    "title": "Chấm công",
    "route": "/sale/cham-cong",
    "file": "src/departments/sale/screens/0044-cham-cong.js"
   },
   {
    "screen": "ot",
    "title": "Đăng ký OT",
    "route": "/sale/ot",
    "file": "src/departments/sale/screens/0048-ot.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/sale/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/sale/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "nhac-viec",
    "title": "Nhắc việc của tôi",
    "route": "/sale/nhac-viec",
    "file": "src/departments/sale/screens/0212-nhac-viec.js"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/sale/quy-trinh-quy-dinh",
    "file": "src/departments/sale/screens/0081-quy-trinh-quy-dinh.js"
   }
  ]
 },
 "kho": {
  "name": "Kho",
  "role": "Quản lí Kho",
  "home": "trang-chu",
  "dataKeys": [
   "db.kho",
   "sheets.tabs",
   "drive.files",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors"
  ],
  "screens": [
   {
    "screen": "trang-chu",
    "title": "Trang chủ",
    "route": "/kho/trang-chu",
    "file": "src/departments/kho/screens/0341-trang-chu.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/kho/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/kho/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/kho/thong-bao",
    "file": "src/departments/kho/screens/0063-thong-bao.js"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/kho/tai-khoan",
    "file": "src/departments/kho/screens/0064-tai-khoan.js"
   },
   {
    "screen": "phieu-can",
    "title": "Phiếu cân",
    "route": "/kho/phieu-can",
    "file": "src/departments/kho/screens/0053-phieu-can.js"
   },
   {
    "screen": "nhap-hang",
    "title": "Nhập hàng",
    "route": "/kho/nhap-hang",
    "file": "src/departments/kho/screens/0054-nhap-hang.js"
   },
   {
    "screen": "xuat-hang",
    "title": "Xuất hàng",
    "route": "/kho/xuat-hang",
    "file": "src/departments/kho/screens/0055-xuat-hang.js"
   },
   {
    "screen": "kiem-kho",
    "title": "Kiểm kho",
    "route": "/kho/kiem-kho",
    "file": "src/departments/kho/screens/0056-kiem-kho.js"
   },
   {
    "screen": "che-bien",
    "title": "Chế biến",
    "route": "/kho/che-bien",
    "file": "src/departments/kho/screens/0057-che-bien.js"
   },
   {
    "screen": "doi-soat",
    "title": "Đối soát trừ kho",
    "route": "/kho/doi-soat",
    "file": "src/departments/kho/screens/0058-doi-soat.js"
   },
   {
    "screen": "tra-cuu-ton",
    "title": "Tra cứu tồn",
    "route": "/kho/tra-cuu-ton",
    "file": "src/departments/kho/screens/0216-tra-cuu-ton.js"
   },
   {
    "screen": "de-xuat-nhap",
    "title": "Đề xuất nhập",
    "route": "/kho/de-xuat-nhap",
    "file": "src/departments/kho/screens/0061-de-xuat-nhap.js"
   },
   {
    "screen": "lich-su",
    "title": "Lịch sử phiếu",
    "route": "/kho/lich-su",
    "file": "src/departments/kho/screens/0217-lich-su.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/kho/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/kho/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "lich-kho",
    "title": "Lịch kho",
    "route": "/kho/lich-kho",
    "file": "src/departments/kho/screens/0060-lich-kho.js"
   },
   {
    "screen": "loi-cua-toi",
    "title": "Lỗi & phạt của tôi",
    "route": "/kho/loi-cua-toi",
    "file": "src/departments/kho/screens/0077-loi-cua-toi.js"
   },
   {
    "screen": "nhac-viec",
    "title": "Nhắc việc của tôi",
    "route": "/kho/nhac-viec",
    "file": "src/departments/kho/screens/0213-nhac-viec.js"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/kho/quy-trinh-quy-dinh",
    "file": "src/departments/kho/screens/0082-quy-trinh-quy-dinh.js"
   }
  ]
 },
 "vandon": {
  "name": "Vận đơn",
  "role": "Điều phối giao hàng",
  "home": "tong-quan-dvvc",
  "dataKeys": [
   "pos.today",
   "db.ship",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors"
  ],
  "screens": [
   {
    "screen": "tong-quan-dvvc",
    "title": "Trang chủ",
    "route": "/vandon/tong-quan-dvvc",
    "file": "src/departments/van-don/screens/0343-tong-quan-dvvc.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/vandon/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/vandon/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/vandon/thong-bao",
    "file": "src/departments/van-don/screens/0070-thong-bao.js"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/vandon/tai-khoan",
    "file": "src/departments/van-don/screens/0071-tai-khoan.js"
   },
   {
    "screen": "dieu-phoi",
    "title": "Điều phối",
    "route": "/vandon/dieu-phoi",
    "file": "src/departments/van-don/screens/0067-dieu-phoi.js"
   },
   {
    "screen": "doi-soat-cod",
    "title": "COD",
    "route": "/vandon/doi-soat-cod",
    "file": "src/departments/van-don/screens/0068-doi-soat-cod.js"
   },
   {
    "screen": "giam-sat-ship",
    "title": "Giám sát ship",
    "route": "/vandon/giam-sat-ship",
    "file": "src/departments/van-don/screens/0066-giam-sat-ship.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/vandon/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/vandon/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "loi-cua-toi",
    "title": "Lỗi & phạt của tôi",
    "route": "/vandon/loi-cua-toi",
    "file": "src/departments/van-don/screens/0078-loi-cua-toi.js"
   },
   {
    "screen": "nhac-viec",
    "title": "Nhắc việc",
    "route": "/vandon/nhac-viec",
    "file": "src/departments/van-don/screens/0069-nhac-viec.js"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/vandon/quy-trinh-quy-dinh",
    "file": "src/departments/van-don/screens/0083-quy-trinh-quy-dinh.js"
   }
  ]
 },
 "ship": {
  "name": "Ship",
  "role": "Ship nhà",
  "home": "don-cua-toi",
  "dataKeys": [
   "db.ship",
   "pos.today",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors"
  ],
  "screens": [
   {
    "screen": "don-cua-toi",
    "title": "Trang chủ",
    "route": "/ship/don-cua-toi",
    "file": "src/departments/ship/screens/0072-don-cua-toi.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/ship/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/ship/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/ship/thong-bao",
    "file": "src/departments/ship/screens/0075-thong-bao.js"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/ship/tai-khoan",
    "file": "src/departments/ship/screens/0076-tai-khoan.js"
   },
   {
    "screen": "tien-cua-toi",
    "title": "Ví tiền",
    "route": "/ship/tien-cua-toi",
    "file": "src/departments/ship/screens/0073-tien-cua-toi.js"
   },
   {
    "screen": "anh-bill",
    "title": "Ảnh bill",
    "route": "/ship/anh-bill",
    "file": "src/departments/ship/screens/0074-anh-bill.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/ship/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/ship/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "loi-cua-toi",
    "title": "Lỗi & phạt của tôi",
    "route": "/ship/loi-cua-toi",
    "file": "src/departments/ship/screens/0079-loi-cua-toi.js"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/ship/quy-trinh-quy-dinh",
    "file": "src/departments/ship/screens/0084-quy-trinh-quy-dinh.js"
   }
  ]
 },
 "giamdoc": {
  "name": "Giám đốc",
  "role": "Giám đốc",
  "home": "tong-quan",
  "dataKeys": [
   "pos.today",
   "pos.shopee",
   "db.sale",
   "db.kho",
   "db.ship",
   "db.nhanvien",
   "db.tables",
   "hr.people",
   "hr.attendance",
   "hr.schedule",
   "hr.leave",
   "hr.contracts",
   "hr.payroll",
   "ops.today"
  ],
  "screens": [
   {
    "screen": "tong-quan",
    "title": "Trang chủ",
    "route": "/giamdoc/tong-quan",
    "file": "src/departments/admin/screens/0017-tong-quan.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/giamdoc/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/giamdoc/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/giamdoc/thong-bao",
    "file": "src/departments/admin/screens/0039-thong-bao.js"
   },
   {
    "screen": "cai-dat",
    "title": "Tài khoản",
    "route": "/giamdoc/cai-dat",
    "file": "src/departments/admin/screens/0040-cai-dat.js"
   },
   {
    "screen": "van-don-giam-sat",
    "title": "Vận đơn",
    "route": "/giamdoc/van-don-giam-sat",
    "file": "src/departments/admin/screens/0036-van-don-giam-sat.js"
   },
   {
    "screen": "tong-quan-sale",
    "title": "Tổng quan Sale",
    "route": "/giamdoc/tong-quan-sale",
    "file": "src/departments/admin/screens/0024-tong-quan-sale.js"
   },
   {
    "screen": "ke-hoach-kpi",
    "title": "Kế hoạch KPI",
    "route": "/giamdoc/ke-hoach-kpi",
    "file": "src/departments/admin/screens/0025-ke-hoach-kpi.js"
   },
   {
    "screen": "bao-cao-sale",
    "title": "Báo cáo Sale",
    "route": "/giamdoc/bao-cao-sale",
    "file": "src/departments/admin/screens/0215-bao-cao-sale.js"
   },
   {
    "screen": "lich-sale",
    "title": "Lịch Sale",
    "route": "/giamdoc/lich-sale",
    "file": "src/departments/admin/screens/0027-lich-sale.js"
   },
   {
    "screen": "giam-sat-cham-cong",
    "title": "Giám sát chấm công",
    "route": "/giamdoc/giam-sat-cham-cong",
    "file": "src/departments/admin/screens/0028-giam-sat-cham-cong.js"
   },
   {
    "screen": "ca-chuan",
    "title": "Hình thức mặc định",
    "route": "/giamdoc/ca-chuan",
    "file": "src/departments/admin/screens/0029-ca-chuan.js"
   },
   {
    "screen": "loi-phat",
    "title": "Lỗi & phạt",
    "route": "/giamdoc/loi-phat",
    "file": "src/departments/admin/screens/0030-loi-phat.js"
   },
   {
    "screen": "danh-gia",
    "title": "Đánh giá năng lực",
    "route": "/giamdoc/danh-gia",
    "file": "src/departments/admin/screens/0031-danh-gia.js"
   },
   {
    "screen": "chuong-trinh-sale",
    "title": "Chương trình Sale",
    "route": "/giamdoc/chuong-trinh-sale",
    "file": "src/departments/admin/screens/0032-chuong-trinh-sale.js"
   },
   {
    "screen": "kho-so",
    "title": "Kho (phiếu & số)",
    "route": "/giamdoc/kho-so",
    "file": "src/departments/admin/screens/0033-kho-so.js"
   },
   {
    "screen": "de-xuat-nhap",
    "title": "Đề xuất nhập",
    "route": "/giamdoc/de-xuat-nhap",
    "file": "src/departments/admin/screens/0034-de-xuat-nhap.js"
   },
   {
    "screen": "doi-soat-dvvc",
    "title": "Đối soát đối tác",
    "route": "/giamdoc/doi-soat-dvvc",
    "file": "src/departments/admin/screens/0035-doi-soat-dvvc.js"
   },
   {
    "screen": "nhan-vien-dang-lam",
    "title": "Nhân viên đang làm",
    "route": "/giamdoc/nhan-vien-dang-lam",
    "file": "src/departments/admin/screens/0023-nhan-vien-dang-lam.js"
   },
   {
    "screen": "nhac-viec",
    "title": "Nhắc việc",
    "route": "/giamdoc/nhac-viec",
    "file": "src/departments/admin/screens/0214-nhac-viec.js"
   },
   {
    "screen": "nhan-su",
    "title": "Nhân sự",
    "route": "/giamdoc/nhan-su",
    "file": "src/departments/admin/screens/0037-nhan-su.js"
   },
   {
    "screen": "theo-doi",
    "title": "Theo dõi thao tác",
    "route": "/giamdoc/theo-doi",
    "file": "src/departments/admin/screens/0038-theo-doi.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/giamdoc/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/giamdoc/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/giamdoc/quy-trinh-quy-dinh",
    "file": "src/departments/admin/screens/0080-quy-trinh-quy-dinh.js"
   }
  ]
 },
 "ketoan": {
  "name": "Kế toán",
  "role": "Kế toán",
  "home": "tong-quan-kiem-soat",
  "dataKeys": [
   "pos.today",
   "db.ship",
   "db.kho",
   "db.tables",
   "sheets.tabs",
   "drive.files",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors"
  ],
  "screens": [
   {
    "screen": "tong-quan-kiem-soat",
    "title": "Trang chủ",
    "route": "/ketoan/tong-quan-kiem-soat",
    "file": "src/departments/ke-toan-noi-bo/screens/0247-tong-quan-kiem-soat.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/ketoan/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/ketoan/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/ketoan/thong-bao",
    "file": "src/departments/ke-toan-noi-bo/screens/0259-thong-bao.js"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/ketoan/tai-khoan",
    "file": "src/departments/ke-toan-noi-bo/screens/0261-tai-khoan.js"
   },
   {
    "screen": "doi-soat-thu-ngan",
    "title": "Thu ngân",
    "route": "/ketoan/doi-soat-thu-ngan",
    "file": "src/departments/ke-toan-noi-bo/screens/0248-doi-soat-thu-ngan.js"
   },
   {
    "screen": "tra-phi-ship-nha",
    "title": "Phí ship",
    "route": "/ketoan/tra-phi-ship-nha",
    "file": "src/departments/ke-toan-noi-bo/screens/0249-tra-phi-ship-nha.js"
   },
   {
    "screen": "doi-soat-tien-hang-ngay",
    "title": "Đối soát tiền ngày",
    "route": "/ketoan/doi-soat-tien-hang-ngay",
    "file": "src/departments/ke-toan-noi-bo/screens/0250-doi-soat-tien-hang-ngay.js"
   },
   {
    "screen": "kiem-soat-nhap-xuat-kho",
    "title": "Kiểm soát kho",
    "route": "/ketoan/kiem-soat-nhap-xuat-kho",
    "file": "src/departments/ke-toan-noi-bo/screens/0251-kiem-soat-nhap-xuat-kho.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/ketoan/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/ketoan/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/ketoan/quy-trinh-quy-dinh",
    "file": "src/departments/ke-toan-noi-bo/screens/0260-quy-trinh-quy-dinh.js"
   }
  ]
 },
 "hcns": {
  "name": "HCNS",
  "role": "HCNS",
  "home": "tong-quan-nhan-su",
  "dataKeys": [
   "hr.people",
   "hr.attendance",
   "hr.schedule",
   "hr.leave",
   "hr.contracts",
   "hr.payroll",
   "hr.notifications",
   "hr.reminders",
   "hr.errors",
   "db.nhanvien",
   "sheets.tabs",
   "drive.files"
  ],
  "screens": [
   {
    "screen": "tong-quan-nhan-su",
    "title": "Trang chủ",
    "route": "/hcns/tong-quan-nhan-su",
    "file": "src/departments/hcns/screens/0252-tong-quan-nhan-su.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/hcns/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/hcns/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/hcns/thong-bao",
    "file": "src/departments/hcns/screens/0262-thong-bao.js"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/hcns/tai-khoan",
    "file": "src/departments/hcns/screens/0264-tai-khoan.js"
   },
   {
    "screen": "cham-cong",
    "title": "Chấm công",
    "route": "/hcns/cham-cong",
    "file": "src/departments/hcns/screens/0254-cham-cong.js"
   },
   {
    "screen": "nghi-phep",
    "title": "Nghỉ phép",
    "route": "/hcns/nghi-phep",
    "file": "src/departments/hcns/screens/0256-nghi-phep.js"
   },
   {
    "screen": "nhan-su",
    "title": "Nhân sự",
    "route": "/hcns/nhan-su",
    "file": "src/departments/hcns/screens/0253-nhan-su.js"
   },
   {
    "screen": "lich-lam-viec",
    "title": "Lịch làm việc",
    "route": "/hcns/lich-lam-viec",
    "file": "src/departments/hcns/screens/0255-lich-lam-viec.js"
   },
   {
    "screen": "hop-dong",
    "title": "Hợp đồng & hồ sơ",
    "route": "/hcns/hop-dong",
    "file": "src/departments/hcns/screens/0257-hop-dong.js"
   },
   {
    "screen": "luong",
    "title": "Lương thưởng/phạt",
    "route": "/hcns/luong",
    "file": "src/departments/hcns/screens/0258-luong.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/hcns/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/hcns/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/hcns/quy-trinh-quy-dinh",
    "file": "src/departments/hcns/screens/0263-quy-trinh-quy-dinh.js"
   }
  ]
 },
 "thungan": {
  "name": "Thu ngân",
  "role": "Thu ngân",
  "home": "tong-quan-thu-tien",
  "dataKeys": [
   "pos.today",
   "db.ship",
   "sheets.tabs",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors"
  ],
  "screens": [
   {
    "screen": "tong-quan-thu-tien",
    "title": "Trang chủ",
    "route": "/thungan/tong-quan-thu-tien",
    "file": "src/departments/thu-ngan/screens/0265-tong-quan-thu-tien.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/thungan/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/thungan/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/thungan/thong-bao",
    "file": "src/departments/thu-ngan/screens/0271-thong-bao.js"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/thungan/tai-khoan",
    "file": "src/departments/thu-ngan/screens/0273-tai-khoan.js"
   },
   {
    "screen": "cod-ship-nop",
    "title": "COD",
    "route": "/thungan/cod-ship-nop",
    "file": "src/departments/thu-ngan/screens/0266-cod-ship-nop.js"
   },
   {
    "screen": "doi-soat-cuoi-ngay",
    "title": "Đối soát",
    "route": "/thungan/doi-soat-cuoi-ngay",
    "file": "src/departments/thu-ngan/screens/0268-doi-soat-cuoi-ngay.js"
   },
   {
    "screen": "tien-mat-chuyen-khoan",
    "title": "Tiền mặt · CK",
    "route": "/thungan/tien-mat-chuyen-khoan",
    "file": "src/departments/thu-ngan/screens/0267-tien-mat-chuyen-khoan.js"
   },
   {
    "screen": "phi-ship-quay",
    "title": "Phí ship tại quầy",
    "route": "/thungan/phi-ship-quay",
    "file": "src/departments/thu-ngan/screens/0269-phi-ship-quay.js"
   },
   {
    "screen": "bao-cao-ca",
    "title": "Báo cáo ca",
    "route": "/thungan/bao-cao-ca",
    "file": "src/departments/thu-ngan/screens/0270-bao-cao-ca.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/thungan/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/thungan/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/thungan/quy-trinh-quy-dinh",
    "file": "src/departments/thu-ngan/screens/0272-quy-trinh-quy-dinh.js"
   }
  ]
 },
 "quantri": {
  "name": "Quản trị & Tối ưu",
  "role": "Quản trị & Tối ưu",
  "home": "tong-quan-he-thong",
  "dataKeys": [
   "ops.today",
   "pos.today",
   "pos.shopee",
   "db.tables",
   "db.sale",
   "db.kho",
   "db.ship",
   "db.nhanvien",
   "hr.people",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors",
   "inbox.pages",
   "sheets.tabs",
   "drive.files",
   "shopee.shop"
  ],
  "screens": [
   {
    "screen": "tong-quan-he-thong",
    "title": "Trang chủ",
    "route": "/quantri/tong-quan-he-thong",
    "file": "src/departments/quan-tri-toi-uu/screens/0231-tong-quan-he-thong.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/quantri/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/quantri/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/quantri/thong-bao",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/quantri/tai-khoan",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "van-de-he-thong",
    "title": "Vấn đề",
    "route": "/quantri/van-de-he-thong",
    "file": "src/departments/quan-tri-toi-uu/screens/0373-van-de-he-thong.js"
   },
   {
    "screen": "cai-tien",
    "title": "Cải tiến",
    "route": "/quantri/cai-tien",
    "file": "src/departments/quan-tri-toi-uu/screens/0235-cai-tien.js"
   },
   {
    "screen": "luong-kin-diem-nghen",
    "title": "Luồng kín",
    "route": "/quantri/luong-kin-diem-nghen",
    "file": "src/departments/quan-tri-toi-uu/screens/0232-luong-kin-diem-nghen.js"
   },
   {
    "screen": "bao-cao-giam-doc",
    "title": "Báo cáo Giám đốc",
    "route": "/quantri/bao-cao-giam-doc",
    "file": "src/departments/quan-tri-toi-uu/screens/0374-bao-cao-giam-doc.js"
   },
   {
    "screen": "app-du-lieu-ket-noi",
    "title": "App & kết nối",
    "route": "/quantri/app-du-lieu-ket-noi",
    "file": "src/departments/quan-tri-toi-uu/screens/0234-app-du-lieu-ket-noi.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/quantri/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/quantri/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/quantri/quy-trinh-quy-dinh",
    "file": "(màn sinh lúc chạy từ component demo)"
   }
  ]
 },
 "mkt": {
  "name": "MKT Ads",
  "role": "Quảng cáo & lead",
  "home": "tong-quan-ads",
  "dataKeys": [
   "inbox.pages",
   "pos.today",
   "sheets.tabs",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors"
  ],
  "screens": [
   {
    "screen": "tong-quan-ads",
    "title": "Trang chủ",
    "route": "/mkt/tong-quan-ads",
    "file": "src/departments/mkt-ads/screens/0236-tong-quan-ads.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/mkt/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/mkt/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/mkt/thong-bao",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/mkt/tai-khoan",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "chien-dich",
    "title": "Chiến dịch",
    "route": "/mkt/chien-dich",
    "file": "src/departments/mkt-ads/screens/0237-chien-dich.js"
   },
   {
    "screen": "lead-ban-giao",
    "title": "Lead",
    "route": "/mkt/lead-ban-giao",
    "file": "src/departments/mkt-ads/screens/0238-lead-ban-giao.js"
   },
   {
    "screen": "chi-phi-quang-cao",
    "title": "Chi phí quảng cáo",
    "route": "/mkt/chi-phi-quang-cao",
    "file": "src/departments/mkt-ads/screens/0239-chi-phi-quang-cao.js"
   },
   {
    "screen": "bao-cao-ads",
    "title": "Báo cáo hiệu quả",
    "route": "/mkt/bao-cao-ads",
    "file": "src/departments/mkt-ads/screens/0240-bao-cao-ads.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/mkt/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/mkt/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/mkt/quy-trinh-quy-dinh",
    "file": "(màn sinh lúc chạy từ component demo)"
   }
  ]
 },
 "shopee": {
  "name": "Shopee",
  "role": "Kênh bán Shopee",
  "home": "tong-quan-shopee",
  "dataKeys": [
   "pos.shopee",
   "pos.today",
   "shopee.shop",
   "sheets.tabs",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors"
  ],
  "screens": [
   {
    "screen": "tong-quan-shopee",
    "title": "Trang chủ",
    "route": "/shopee/tong-quan-shopee",
    "file": "src/departments/shopee/screens/0241-tong-quan-shopee.js"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/shopee/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/shopee/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/shopee/thong-bao",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/shopee/tai-khoan",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "don-shopee",
    "title": "Đơn sàn",
    "route": "/shopee/don-shopee",
    "file": "src/departments/shopee/screens/0242-don-shopee.js"
   },
   {
    "screen": "doi-soat-san",
    "title": "Đối soát",
    "route": "/shopee/doi-soat-san",
    "file": "src/departments/shopee/screens/0245-doi-soat-san.js"
   },
   {
    "screen": "ban-giao-kho-san",
    "title": "Bàn giao đối tác",
    "route": "/shopee/ban-giao-kho-san",
    "file": "src/departments/shopee/screens/0243-ban-giao-kho-san.js"
   },
   {
    "screen": "hoan-huy-san",
    "title": "Hoàn / hủy đơn sàn",
    "route": "/shopee/hoan-huy-san",
    "file": "src/departments/shopee/screens/0244-hoan-huy-san.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/shopee/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/shopee/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/shopee/quy-trinh-quy-dinh",
    "file": "(màn sinh lúc chạy từ component demo)"
   }
  ]
 },
 "ketoan-th": {
  "name": "Kế toán tổng hợp",
  "role": "Kế toán tổng hợp",
  "home": "tong-quan-tong-hop",
  "dataKeys": [
   "pos.today",
   "pos.shopee",
   "db.ship",
   "db.kho",
   "db.tables",
   "sheets.tabs",
   "drive.files",
   "hr.attendance",
   "hr.schedule",
   "hr.notifications",
   "hr.reminders",
   "hr.errors"
  ],
  "screens": [
   {
    "screen": "tong-quan-tong-hop",
    "title": "Trang chủ",
    "route": "/ketoan-th/tong-quan-tong-hop",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "chuc-nang",
    "title": "Chức năng",
    "route": "/ketoan-th/chuc-nang",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "dong-gop-cai-tien",
    "title": "Đóng góp cải tiến",
    "route": "/ketoan-th/dong-gop-cai-tien",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "thong-bao",
    "title": "Thông báo",
    "route": "/ketoan-th/thong-bao",
    "file": "src/departments/ke-toan-noi-bo/screens/0259-thong-bao.js"
   },
   {
    "screen": "tai-khoan",
    "title": "Tài khoản",
    "route": "/ketoan-th/tai-khoan",
    "file": "src/departments/ke-toan-noi-bo/screens/0261-tai-khoan.js"
   },
   {
    "screen": "doi-soat-thu-ngan",
    "title": "Thu ngân",
    "route": "/ketoan-th/doi-soat-thu-ngan",
    "file": "src/departments/ke-toan-noi-bo/screens/0248-doi-soat-thu-ngan.js"
   },
   {
    "screen": "tra-phi-ship-nha",
    "title": "Phí ship",
    "route": "/ketoan-th/tra-phi-ship-nha",
    "file": "src/departments/ke-toan-noi-bo/screens/0249-tra-phi-ship-nha.js"
   },
   {
    "screen": "tong-quan-kiem-soat",
    "title": "Tổng quan kiểm soát",
    "route": "/ketoan-th/tong-quan-kiem-soat",
    "file": "src/departments/ke-toan-noi-bo/screens/0247-tong-quan-kiem-soat.js"
   },
   {
    "screen": "doi-soat-tien-hang-ngay",
    "title": "Đối soát tiền ngày",
    "route": "/ketoan-th/doi-soat-tien-hang-ngay",
    "file": "src/departments/ke-toan-noi-bo/screens/0250-doi-soat-tien-hang-ngay.js"
   },
   {
    "screen": "kiem-soat-nhap-xuat-kho",
    "title": "Kiểm soát kho",
    "route": "/ketoan-th/kiem-soat-nhap-xuat-kho",
    "file": "src/departments/ke-toan-noi-bo/screens/0251-kiem-soat-nhap-xuat-kho.js"
   },
   {
    "screen": "cay-van-hanh",
    "title": "Cây vận hành Vitot",
    "route": "/ketoan-th/cay-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "luong-kin-van-hanh",
    "title": "Luồng kín vận hành",
    "route": "/ketoan-th/luong-kin-van-hanh",
    "file": "(màn sinh lúc chạy từ component demo)"
   },
   {
    "screen": "quy-trinh-quy-dinh",
    "title": "Quy trình & Quy định",
    "route": "/ketoan-th/quy-trinh-quy-dinh",
    "file": "src/departments/ke-toan-noi-bo/screens/0260-quy-trinh-quy-dinh.js"
   }
  ]
 }
};

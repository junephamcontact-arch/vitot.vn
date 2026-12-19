# Ánh xạ màn hình → khóa dữ liệu → nguồn cấp (v1.191226.9)

Lớp dữ liệu trung tâm: server `DATA_PROVIDERS` (mỗi loại cổng một provider),
client `src/app/data/0388-lop-du-lieu-trung-tam.js` (`SCREEN_KEYS`).
Kết nối/tick thêm mục nào (Neon: tất cả bảng, không tick, bảng mới tự nhận)
thì mọi màn dùng khóa đó tự có số thật kèm nhãn nguồn + giờ cập nhật;
bỏ tick (nguồn có tick) là rút số; màn chưa có nguồn giữ trống
Chưa kết nối. Giám đốc dùng chung màn Admin. Kế toán tổng hợp sinh lúc chạy
dùng chung khóa với Kế toán nội bộ/Admin theo màn tương ứng.

Khóa chuẩn: `pos.today` (Pancake POS shop đã tick: doanh thu trường
total_price, đơn, trạng thái, theo giờ, theo shop — cửa sổ hôm nay
Asia/Bangkok) · `db.tables` (Neon/PostgreSQL tất cả database/schema/bảng, đếm dòng; CRUD theo quyền khóa ở màn Kết nối) ·
`sheets.tabs` (Google Sheets tab đã tick) · `drive.files` · `inbox.pages`
(Pancake Inbox trang đã tick) · `shopee.shop` · `generic.scopes` (Khác/API/Webhook).

Đã ánh xạ 55/122 màn tĩnh; 67 màn chưa có nguồn cấp
(lịch/chấm công/thông báo/quy trình/tài khoản/cài đặt/phê duyệt… chờ nguồn
nội bộ app hoặc June chốt nguồn riêng).

| Màn | Khóa dữ liệu | Nguồn cấp |
|---|---|---|
| admin:tong-quan | pos.today | cổng đã kết nối + mục đã tick |
| admin:bo-phan-sale | pos.today | cổng đã kết nối + mục đã tick |
| admin:bo-phan-kho | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| admin:bo-phan-giao-hang | pos.today | cổng đã kết nối + mục đã tick |
| admin:bo-phan-nhan-su | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:nhac-viec | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:nhan-vien-dang-lam | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:tong-quan-sale | pos.today | cổng đã kết nối + mục đã tick |
| admin:ke-hoach-kpi | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:bao-cao-sale | pos.today | cổng đã kết nối + mục đã tick |
| admin:lich-sale | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:giam-sat-cham-cong | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:ca-chuan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:loi-phat | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:danh-gia | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:chuong-trinh-sale | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:kho-so | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| admin:de-xuat-nhap | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| admin:doi-soat-dvvc | pos.today | cổng đã kết nối + mục đã tick |
| admin:van-don-giam-sat | pos.today | cổng đã kết nối + mục đã tick |
| admin:nhan-su | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:theo-doi | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:thong-bao | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:cai-dat | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:du-lieu-ket-noi | mọi khóa | cổng đã kết nối + mục đã tick |
| admin:doanh-thu-3-luong | pos.today | cổng đã kết nối + mục đã tick |
| admin:doanh-thu-3-luong-tong | pos.today | cổng đã kết nối + mục đã tick |
| admin:kiem-soat-ngoai-le | pos.today | cổng đã kết nối + mục đã tick |
| admin:phe-duyet | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:app-ket-noi | mọi khóa | cổng đã kết nối + mục đã tick |
| admin:phan-quyen | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:de-xuat | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:cay-luong-kin | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:trang-chu | pos.today | cổng đã kết nối + mục đã tick |
| sale:bao-cao-ngay | pos.today | cổng đã kết nối + mục đã tick |
| sale:lich-lam | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:cham-cong | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:kpi-cua-toi | pos.today | cổng đã kết nối + mục đã tick |
| sale:chuong-trinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:phieu-can | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:ot | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:nhac-viec | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:thong-bao | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:loi-cua-toi | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:trang-chu | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:phieu-can | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:nhap-hang | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:xuat-hang | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:kiem-kho | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:che-bien | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:doi-soat | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:tra-cuu-ton | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:lich-kho | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:de-xuat-nhap | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:lich-su | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:thong-bao | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:loi-cua-toi | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:nhac-viec | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| vandon:tong-quan-dvvc | pos.today | cổng đã kết nối + mục đã tick |
| vandon:giam-sat-ship | pos.today | cổng đã kết nối + mục đã tick |
| vandon:dieu-phoi | pos.today | cổng đã kết nối + mục đã tick |
| vandon:doi-soat-cod | pos.today | cổng đã kết nối + mục đã tick |
| vandon:nhac-viec | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| vandon:thong-bao | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| vandon:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| vandon:loi-cua-toi | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| vandon:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ship:don-cua-toi | pos.today | cổng đã kết nối + mục đã tick |
| ship:tien-cua-toi | pos.today | cổng đã kết nối + mục đã tick |
| ship:anh-bill | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ship:thong-bao | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ship:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ship:loi-cua-toi | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ship:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| quantri:tong-quan-he-thong | mọi khóa | cổng đã kết nối + mục đã tick |
| quantri:luong-kin-diem-nghen | pos.today | cổng đã kết nối + mục đã tick |
| quantri:van-de-he-thong | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| quantri:app-du-lieu-ket-noi | mọi khóa | cổng đã kết nối + mục đã tick |
| quantri:cai-tien | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| quantri:bao-cao-giam-doc | mọi khóa | cổng đã kết nối + mục đã tick |
| mkt:tong-quan-ads | pos.today, inbox.pages | cổng đã kết nối + mục đã tick |
| mkt:chien-dich | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| mkt:lead-ban-giao | inbox.pages | cổng đã kết nối + mục đã tick |
| mkt:chi-phi-quang-cao | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| mkt:bao-cao-ads | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| shopee:tong-quan-shopee | pos.today | cổng đã kết nối + mục đã tick |
| shopee:don-shopee | pos.today | cổng đã kết nối + mục đã tick |
| shopee:ban-giao-kho-san | pos.today | cổng đã kết nối + mục đã tick |
| shopee:hoan-huy-san | pos.today | cổng đã kết nối + mục đã tick |
| shopee:doi-soat-san | pos.today | cổng đã kết nối + mục đã tick |
| ketoan:tong-quan-kiem-soat | pos.today, db.tables | cổng đã kết nối + mục đã tick |
| ketoan:doi-soat-thu-ngan | pos.today | cổng đã kết nối + mục đã tick |
| ketoan:tra-phi-ship-nha | pos.today | cổng đã kết nối + mục đã tick |
| ketoan:doi-soat-tien-hang-ngay | pos.today | cổng đã kết nối + mục đã tick |
| ketoan:kiem-soat-nhap-xuat-kho | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| ketoan:thong-bao | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ketoan:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ketoan:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:tong-quan-nhan-su | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| hcns:nhan-su | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| hcns:cham-cong | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| hcns:lich-lam-viec | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| hcns:nghi-phep | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:hop-dong | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:luong | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:thong-bao | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| thungan:tong-quan-thu-tien | pos.today | cổng đã kết nối + mục đã tick |
| thungan:cod-ship-nop | pos.today | cổng đã kết nối + mục đã tick |
| thungan:tien-mat-chuyen-khoan | pos.today | cổng đã kết nối + mục đã tick |
| thungan:doi-soat-cuoi-ngay | pos.today | cổng đã kết nối + mục đã tick |
| thungan:phi-ship-quay | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| thungan:bao-cao-ca | pos.today | cổng đã kết nối + mục đã tick |
| thungan:thong-bao | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| thungan:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| thungan:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |

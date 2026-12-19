# Ánh xạ màn hình → khóa dữ liệu → nguồn cấp (v1.191226.18)

Lớp dữ liệu trung tâm: server `DATA_PROVIDERS` (mỗi loại cổng một provider),
client `src/app/data/0388-lop-du-lieu-trung-tam.js` (`SCREEN_KEYS`).
Kết nối/tick thêm mục nào (Neon: tất cả bảng, không tick, bảng mới tự nhận)
thì mọi màn dùng khóa đó tự có số thật kèm nhãn nguồn + giờ cập nhật;
bỏ tick (nguồn có tick) là rút số; màn chưa có nguồn giữ trống
Chưa kết nối. Giám đốc dùng chung màn Admin. Kế toán tổng hợp sinh lúc chạy
dùng chung khóa với Kế toán nội bộ/Admin theo màn tương ứng.

Khóa chuẩn: `pos.today` (Pancake POS shop đã tick: doanh thu trường
total_price, đơn, trạng thái, theo giờ, theo shop — cửa sổ hôm nay
Asia/Bangkok) · `pos.shopee` (riêng shop VITOT SHOPEE trong POS: đơn,
doanh thu total_price, trạng thái, sản phẩm) · `hr.people` /
`hr.attendance` / `hr.notifications` / `hr.reminders` / `hr.errors`
(Neon sẵn có tự nhận bảng staff/attendance/notifications/reminders/
error_catalog và cột an toàn; không PIN/mật khẩu/hash/token) ·
`db.tables`/`db.sale`/`db.kho`/`db.ship`/`db.nhanvien` (chỉ số đếm gọn phía server để đo nguồn — v17 không gửi danh sách bảng thô ra màn hình) · `ops.today` (đo hoạt động hôm nay Asia/Bangkok, chỉ Admin/Giám đốc/Quản trị) ·
`sheets.tabs` (Google Sheets tab đã tick) · `drive.files` · `inbox.pages`
(Pancake Inbox trang đã tick) · `shopee.shop` · `generic.scopes` (Khác/API/Webhook).

Đã ánh xạ 89/122 màn tĩnh (gồm 7/8 màn Cài đặt hệ thống Admin;
04 Kết nối do màn kết nối thật cấp, 08 Giao diện chưa nguồn);
33 màn chưa có nguồn cấp
(quy trình/phê duyệt/lương/hợp đồng… chờ nguồn
nội bộ app hoặc June chốt nguồn riêng). Kết nối sẵn có tự đổ:
Neon Nhân Viên → nhân sự/chấm công/thông báo/nhắc việc/lỗi;
POS shop đã tick → dashboard và riêng VITOT SHOPEE → màn Shopee.

| Màn | Khóa dữ liệu | Nguồn cấp |
|---|---|---|
| admin:tong-quan | pos.today | cổng đã kết nối + mục đã tick |
| admin:bo-phan-sale | pos.today | cổng đã kết nối + mục đã tick |
| admin:bo-phan-kho | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| admin:bo-phan-giao-hang | pos.today | cổng đã kết nối + mục đã tick |
| admin:bo-phan-nhan-su | hr.people, hr.attendance | cổng đã kết nối sẵn có |
| admin:nhac-viec | hr.reminders | cổng đã kết nối sẵn có |
| admin:nhan-vien-dang-lam | hr.people, hr.attendance | cổng đã kết nối sẵn có |
| admin:tong-quan-sale | pos.today | cổng đã kết nối + mục đã tick |
| admin:ke-hoach-kpi | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:bao-cao-sale | pos.today | cổng đã kết nối + mục đã tick |
| admin:lich-sale | hr.attendance | cổng đã kết nối sẵn có |
| admin:giam-sat-cham-cong | hr.attendance, hr.people | cổng đã kết nối sẵn có |
| admin:ca-chuan | hr.attendance | cổng đã kết nối sẵn có |
| admin:loi-phat | hr.errors | cổng đã kết nối sẵn có |
| admin:danh-gia | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:chuong-trinh-sale | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:kho-so | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| admin:de-xuat-nhap | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| admin:doi-soat-dvvc | pos.today | cổng đã kết nối + mục đã tick |
| admin:van-don-giam-sat | pos.today | cổng đã kết nối + mục đã tick |
| admin:nhan-su | hr.people | cổng đã kết nối sẵn có |
| admin:theo-doi | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:thong-bao | hr.notifications | cổng đã kết nối sẵn có |
| admin:cai-dat | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:du-lieu-ket-noi | mọi khóa | cổng đã kết nối + mục đã tick |
| admin:doanh-thu-3-luong | pos.today | cổng đã kết nối + mục đã tick |
| admin:doanh-thu-3-luong-tong | pos.today | cổng đã kết nối + mục đã tick |
| admin:kiem-soat-ngoai-le | pos.today | cổng đã kết nối + mục đã tick |
| admin:phe-duyet | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:app-ket-noi | mọi khóa | cổng đã kết nối + mục đã tick |
| admin:phan-quyen | hr.people | cổng đã kết nối sẵn có |
| admin:cai-dat | hr.people, db.tables | cổng đã kết nối sẵn có |
| admin:cai-dat-tai-khoan | hr.people | Neon Nhân Viên, tìm + lọc bộ phận |
| admin:cai-dat-phan-quyen | hr.people | Neon Nhân Viên, vai trò theo hồ sơ |
| admin:cai-dat-bao-mat | hr.people, hr.attendance | Neon Nhân Viên, không đọc sessions/token |
| admin:cai-dat-ket-noi | cổng kết nối thật (0386) | POS chọn shop + trạng thái cổng |
| admin:cai-dat-nghiep-vu | db.kho, hr.attendance | Neon Kho + Nhân Viên |
| admin:cai-dat-du-lieu | mọi khóa | cổng đã kết nối sẵn có |
| admin:cai-dat-nhat-ky | hr.notifications, hr.reminders, hr.errors | Neon Nhân Viên |
| admin:cai-dat-giao-dien | — | CHƯA có nguồn cấp — giữ khung chức năng, gỡ hộp trống |
| admin:cai-dat-ca-nhan | — | phiên đăng nhập — giữ khung chức năng, gỡ hộp trống |
| admin:de-xuat | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| admin:cay-luong-kin | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:trang-chu | pos.today | cổng đã kết nối + mục đã tick |
| sale:bao-cao-ngay | pos.today | cổng đã kết nối + mục đã tick |
| sale:lich-lam | hr.attendance | cổng đã kết nối sẵn có |
| sale:cham-cong | hr.attendance | cổng đã kết nối sẵn có |
| sale:kpi-cua-toi | pos.today | cổng đã kết nối + mục đã tick |
| sale:chuong-trinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:phieu-can | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:ot | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:nhac-viec | hr.reminders | cổng đã kết nối sẵn có |
| sale:thong-bao | hr.notifications | cổng đã kết nối sẵn có |
| sale:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| sale:loi-cua-toi | hr.errors | cổng đã kết nối sẵn có |
| kho:trang-chu | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:phieu-can | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:nhap-hang | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:xuat-hang | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:kiem-kho | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:che-bien | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:doi-soat | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:tra-cuu-ton | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| kho:lich-kho | hr.attendance | cổng đã kết nối sẵn có |
| kho:de-xuat-nhap | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:lich-su | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:thong-bao | hr.notifications | cổng đã kết nối sẵn có |
| kho:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:loi-cua-toi | hr.errors | cổng đã kết nối sẵn có |
| kho:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| kho:nhac-viec | hr.reminders | cổng đã kết nối sẵn có |
| vandon:tong-quan-dvvc | pos.today | cổng đã kết nối + mục đã tick |
| vandon:giam-sat-ship | pos.today | cổng đã kết nối + mục đã tick |
| vandon:dieu-phoi | pos.today | cổng đã kết nối + mục đã tick |
| vandon:doi-soat-cod | pos.today | cổng đã kết nối + mục đã tick |
| vandon:nhac-viec | hr.reminders | cổng đã kết nối sẵn có |
| vandon:thong-bao | hr.notifications | cổng đã kết nối sẵn có |
| vandon:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| vandon:loi-cua-toi | hr.errors | cổng đã kết nối sẵn có |
| vandon:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ship:don-cua-toi | pos.today | cổng đã kết nối + mục đã tick |
| ship:tien-cua-toi | pos.today | cổng đã kết nối + mục đã tick |
| ship:anh-bill | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ship:thong-bao | hr.notifications | cổng đã kết nối sẵn có |
| ship:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ship:loi-cua-toi | hr.errors | cổng đã kết nối sẵn có |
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
| shopee:tong-quan-shopee | pos.shopee | cổng đã kết nối sẵn có |
| shopee:don-shopee | pos.shopee | cổng đã kết nối sẵn có |
| shopee:ban-giao-kho-san | pos.shopee | cổng đã kết nối sẵn có |
| shopee:hoan-huy-san | pos.shopee | cổng đã kết nối sẵn có |
| shopee:doi-soat-san | pos.shopee | cổng đã kết nối sẵn có |
| ketoan:tong-quan-kiem-soat | pos.today, db.tables | cổng đã kết nối + mục đã tick |
| ketoan:doi-soat-thu-ngan | pos.today | cổng đã kết nối + mục đã tick |
| ketoan:tra-phi-ship-nha | pos.today | cổng đã kết nối + mục đã tick |
| ketoan:doi-soat-tien-hang-ngay | pos.today | cổng đã kết nối + mục đã tick |
| ketoan:kiem-soat-nhap-xuat-kho | db.tables, sheets.tabs | cổng đã kết nối + mục đã tick |
| ketoan:thong-bao | hr.notifications | cổng đã kết nối sẵn có |
| ketoan:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| ketoan:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:tong-quan-nhan-su | hr.people, hr.attendance | cổng đã kết nối sẵn có |
| hcns:nhan-su | hr.people | cổng đã kết nối sẵn có |
| hcns:cham-cong | hr.attendance, hr.people | cổng đã kết nối sẵn có |
| hcns:lich-lam-viec | hr.attendance | cổng đã kết nối sẵn có |
| hcns:nghi-phep | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:hop-dong | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:luong | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:thong-bao | hr.notifications | cổng đã kết nối sẵn có |
| hcns:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| hcns:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| thungan:tong-quan-thu-tien | pos.today | cổng đã kết nối + mục đã tick |
| thungan:cod-ship-nop | pos.today | cổng đã kết nối + mục đã tick |
| thungan:tien-mat-chuyen-khoan | pos.today | cổng đã kết nối + mục đã tick |
| thungan:doi-soat-cuoi-ngay | pos.today | cổng đã kết nối + mục đã tick |
| thungan:phi-ship-quay | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| thungan:bao-cao-ca | pos.today | cổng đã kết nối + mục đã tick |
| thungan:thong-bao | hr.notifications | cổng đã kết nối sẵn có |
| thungan:quy-trinh-quy-dinh | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |
| thungan:tai-khoan | — | CHƯA có nguồn cấp — giữ trống Chưa kết nối |

Nhiều cổng Neon cùng lúc chạy song song, chỉ kéo khóa màn đang mở, đếm bảng 1 truy vấn/database, đệm client + server 15 phút, không tự làm mới nền; `/api/data` trả `metrics` (ms, lượt gọi API, byte phản hồi nguồn, byte dữ liệu, số nguồn dùng đệm) và từng nguồn kèm ms/lượt gọi/KB/đệm hiện ở nhãn nguồn trên màn.


v1.191226.17: số thật đổ đúng form mẫu từng màn (KPI theo nhãn, bảng đúng cột, biểu đồ khung mẫu, thân panel mẫu); panel phụ chỉ nhãn nguồn nhỏ + đo hôm nay ở Admin Tổng quan/Cài đặt dữ liệu.

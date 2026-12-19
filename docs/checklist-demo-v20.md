# Checklist demo chuẩn v20 — audit đối chiếu 0388 / 0389 / 0390

- Ngày audit: 19/12/2026. Bản đang chạy được audit: `v1.191226.19` (`package.json`).
- Chuẩn demo: `~/workspace/vitot-demo-100-structured` + file gốc `~/workspace/user/files/giao-dien-admin-vitot-xem-truoc__2.html` (3.896.095 byte, SHA-256 đầu `038682b49134c432` — khớp `source`/`sourceSha256` trong `docs/source-manifest.json`, tức bản structured tách đúng từ file demo này; file HTML gốc chưa có 0388/0389/0390).
- Đối chiếu hiện tại: `src/app/data/0388-lop-du-lieu-trung-tam.js` (SCREEN_KEYS), `0389-chuc-nang-that-lien-bo-phan.js` (workflow), `0390-cai-dat-he-thong-chuan-demo.js` (settings).
- Cách audit: nạp nối chuỗi đúng thứ tự build (383 file manifest + 0384–0390) trong Node với DOM giả để lấy `S`/`DEPTS`/`TITLES`/`CUSTOM` thật lúc chạy; trích tĩnh nút/form/bảng/biểu đồ trong renderer cuối (lớp ghi đè sau cùng) + đọc tay HCNS và 0388/0389/0390. DOM giả dừng ở bước render khởi tạo trước 0388 nên đếm được 282 khóa màn; `docs/kiem-tra.md` ghi runtime thật 283 khóa/13 bộ phận — chênh 1 khóa chưa xác định được bằng audit tĩnh, cần kiểm trên trình duyệt thật khi nghiệm thu v20.
- Ký hiệu: ✓ = có trong SCREEN_KEYS (0388, kể cả alias Giám đốc→Admin, Kế toán tổng hợp→Kế toán) hoặc WF_SCREENS (0389). "Đạt khung demo" = có màn + renderer + nút/form/bảng đúng chuẩn demo; chưa phải nghiệm thu dữ liệu thật trên máy thật.
- Giới hạn: audit này không mở trình duyệt thật, không kiểm số liệu server/Neon/POS, không kiểm PC/Mobile trực quan. Nút trong renderer trích tự động có thể thiếu nút do helper sâu hơn 2 cấp sinh ra; HCNS đã đọc tay nên chi tiết hơn các bộ phận khác.

## Tổng kết từng bộ phận

| Bộ phận | Màn menu | Có SCREEN_KEYS | Có WF panel | Kết luận |
|---|---:|---:|---:|---|
| Admin (`admin`) | 27 | 6/27 | 3/27 | Một phần — menu 27 màn đủ renderer; SCREEN_KEYS thiếu các hub/màn gom và 5 màn Cài đặt con; 4 màn chưa ánh xạ nhóm menu (du-lieu-ket-noi, app-ket-noi, phan-quyen, theo-doi) bị giữ ngoài menu. |
| Giám đốc (`giamdoc`) | 27 | 6/27 | 3/27 | Một phần — dùng chung màn Admin qua route; S chỉ có 1 khóa riêng (luong-kin-van-hanh), menu 27 mục không có S giamdoc:* tương ứng; SCREEN_KEYS/WF dựa alias admin. |
| Sale (`sale`) | 14 | 6/14 | 5/14 | Một phần — SCREEN_KEYS 8 màn lõi; thiếu chuong-trinh/phieu-can/ot trong SCREEN_KEYS; WF còn tên màn cũ lich-lam/cham-cong. |
| Kho (`kho`) | 19 | 9/19 | 8/19 | Một phần — SCREEN_KEYS thiếu phieu-can/che-bien/de-xuat-nhap/lich-su; WF đủ 9 màn lõi Kho. |
| Vận đơn (`vandon`) | 13 | 7/13 | 4/13 | Đạt phần lõi — 4/4 màn nghiệp vụ có SCREEN_KEYS + WF; thiếu nguồn cho tiện ích chung. |
| Ship (`ship`) | 11 | 4/11 | 3/11 | Một phần — don-cua-toi/tien-cua-toi có nguồn; anh-bill chưa có SCREEN_KEYS (chỉ WF). |
| Thu ngân (`thungan`) | 13 | 6/13 | 5/13 | Một phần — thiếu phi-ship-quay trong SCREEN_KEYS và WF. |
| Kế toán nội bộ (`ketoan`) | 12 | 6/12 | 4/12 | Một phần — 4 màn kiểm soát có nguồn/WF; tong-quan-tong-hop chỉ qua alias ketoan-th. |
| Kế toán tổng hợp (`ketoan-th`) | 13 | 7/13 | 5/13 | Một phần — dùng chung màn Kế toán, alias SCREEN_KEYS/WF chạy theo ketoan:*; chưa có nguồn riêng tổng hợp. |
| HCNS (`hcns`) | 14 | 5/14 | 7/14 | Một phần (xem mục HCNS riêng) — giao diện 10 màn đủ; SCREEN_KEYS mới 5/10 màn lõi, thiếu luong/nghi-phep/hop-dong. |
| Quản trị & Tối ưu (`quantri`) | 13 | 4/13 | 2/13 | Một phần — SCREEN_KEYS/WF chỉ phủ tong-quan-he-thong, luong-kin-diem-nghen, app-du-lieu-ket-noi, bao-cao-giam-doc; thiếu van-de-he-thong/cai-tien. |
| MKT Ads (`mkt`) | 12 | 2/12 | 1/12 | Thiếu nhiều nhất — SCREEN_KEYS chỉ tong-quan-ads + lead-ban-giao; WF chỉ tong-quan-ads; chien-dich/chi-phi-quang-cao/bao-cao-ads chưa nguồn. |
| Shopee (`shopee`) | 12 | 5/12 | 3/12 | Một phần — 5/5 màn Shopee có SCREEN_KEYS pos.shopee; WF mới 3/5 (thiếu hoan-huy-san, doi-soat-san). |

Tổng menu: 200 lượt màn (13 bộ phận). Khóa màn runtime đếm tĩnh: 282 (Admin 89 gồm hub/alias gom màn bộ phận khác, Kho 24, Sale 20, Vận đơn 17, Quản trị 17, HCNS 17, Thu ngân 17, Kế toán tổng hợp 17, MKT 16, Shopee 16, Kế toán 16, Ship 15, Giám đốc 1 khóa riêng). Renderer: 89 CUSTOM đăng ký, 82 được màn cuối dùng; 16 màn generic không custom (nhắc việc, kiểm kho, chế biến, tra cứu tồn, lịch kho/sử, đề xuất nhập, đối soát COD Vận đơn, OT Sale, theo dõi/nhân viên đang làm Admin…).

## Đối chiếu 0388 — SCREEN_KEYS (lớp dữ liệu trung tâm)

- [x] 87 khóa `dept:screen` khai báo; alias đúng: `giamdoc→admin`, `ketoan-th→ketoan` trong `screenKey()`.
- [x] Phủ tốt màn lõi Sale/Kho/Vận đơn/Ship/Shopee/Thu ngân/Kế toán/HCNS phần nhân sự-chấm công; đệm client 15 phút, nút Làm mới, nhãn nguồn + giờ cập nhật, thanh biểu đồ `barsHTML`, đổ KPI/bảng/panel/form (`fillKpis/fillTables/fillPanelsAndCharts/fillForm`).
- [ ] Chỉ 93/282 khóa màn runtime có SCREEN_KEYS (kể cả alias). Phần thiếu chủ yếu là hub/alias Admin, tiện ích chung (lịch/chấm công cá nhân/đề xuất/đơn từ/cây luồng kín/quy trình/tài khoản) và màn chưa chốt nguồn.
- [ ] HCNS thiếu SCREEN_KEYS cho `luong`, `nghi-phep`, `hop-dong`, `nhac-viec` (và quy trình/tài khoản) — 3 màn nghiệp vụ quan trọng nhất HCNS chưa có nguồn cấp, đang giữ khung demo/trống Chưa kết nối.
- [ ] MKT thiếu `chien-dich`, `chi-phi-quang-cao`, `bao-cao-ads`; Quản trị thiếu `van-de-he-thong`, `cai-tien`; Thu ngân thiếu `phi-ship-quay`; Ship thiếu `anh-bill`; Sale thiếu `chuong-trinh`, `phieu-can`, `ot`; Kho thiếu `phieu-can`, `che-bien`, `de-xuat-nhap`, `lich-su`.
- [ ] Cài đặt: SCREEN_KEYS chỉ có `admin:cai-dat`, `cai-dat-tai-khoan`, `cai-dat-phan-quyen`, `cai-dat-du-lieu`; 5 màn con `cai-dat-bao-mat/ket-noi/nghiep-vu/nhat-ky/giao-dien` không có khóa (0390/0386 tự cấp một phần, Giao diện chưa nguồn).
- [ ] `ketoan:tong-quan-tong-hop` có trong SCREEN_KEYS nhưng không có `S` tương ứng — chỉ chạy nhờ alias Kế toán tổng hợp; mở trực tiếp ở Kế toán nội bộ sẽ không có màn.
- [ ] Lệch tài liệu: `docs/anh-xa-du-lieu.md` ghi "89/122 màn" và một số khóa khác code (vd `admin:bo-phan-kho`, `admin:kho-so`, `admin:de-xuat-nhap`, `kho:trang-chu` tài liệu ghi `db.tables/sheets.tabs`, code 0388 ghi `pos.today`; `admin:cai-dat` lặp 2 dòng khác khóa). Cần đồng bộ lại tài liệu theo code ở v20.

## Đối chiếu 0389 — workflow liên bộ phận

- [x] WF_SCREENS phủ 63 lượt màn: Sale 7, Kho 9, Vận đơn 4, Ship 3, Thu ngân 5, Kế toán 5, Kế toán tổng hợp 5, HCNS 7, Admin 9, Giám đốc 3, Shopee 3, MKT 1, Quản trị 2; cộng regex dự phòng màn `de-xuat/don-tu/nghi-phep/phe-duyet/phieu-can/cham-cong/lich`.
- [x] Panel chuỗi đủ 7 trạng thái MỚI → ĐÃ XÁC NHẬN → ĐANG ĐÓNG HÀNG → CHỜ CHUYỂN HÀNG → ĐÃ GỬI HÀNG → ĐÃ NHẬN → ĐÃ THU TIỀN; 9 nút panel: Tạo đơn, Tạo phiếu cân, Đăng kí lịch, Vào ca, Ra ca, Gửi đề xuất, Gửi đơn từ, Xuất CSV chuỗi, Làm mới; nút chuyển trạng thái từng đơn, Kho cân xong, Duyệt/Từ chối đề xuất-đơn từ.
- [x] Form thật ghi server `/api/workflow` + `/api/actions`: tạo đơn (khách/SĐT/địa chỉ/mặt hàng/COD), chuyển trạng thái kèm lý do khi cần, phiếu cân (mặt hàng/kg), Kho cân xong, đăng kí lịch (ngày/ca/hình thức), đề xuất/đơn từ (tiêu đề/chi tiết), duyệt/từ chối kèm lý do, quét mã, xuất CSV có ghi nhật ký.
- [x] Nút ngoài whitelist `UI_ACTS` (điều hướng, lịch, KPI, doanh thu, chấm công, lọc hợp đồng, chọn điều phối…) đi qua form/xác nhận thật ghi nhật ký, không toast giả; modal demo bị chặn thì mở modal thật cùng khung.
- [ ] Tên màn WF cũ chưa theo menu mới: Sale `lich-lam`/`cham-cong` (menu: `lich-lam-viec`/`cham-cong-ca-nhan`), Kho `lich-kho` — màn cũ còn trong `S` nên panel vẫn hiện, nhưng mở từ menu mới chỉ nhờ regex `lich/cham-cong`, không khai báo tường minh.
- [ ] Panel chuỗi là một panel chung cho mọi màn WF: HCNS `luong`/`hop-dong`/`nghi-phep`, Kế toán, Shopee chưa có thao tác chuyên biệt trong panel (chốt lương, gia hạn hợp đồng, hoàn/hủy sàn vẫn là nút của màn demo + ghi nhật ký generic).
- [ ] MKT chỉ `tong-quan-ads`, Quản trị chỉ 2 màn, Shopee thiếu `hoan-huy-san`/`doi-soat-san`, Thu ngân thiếu `phi-ship-quay`, Admin hub (`kd-sale`, `marketing`, `san-tmdt`, `vh-*`, `hcns-nhan-su`, `luong-thuong-phat`, `ke-toan`, `thu-ngan`) không có WF.
- [ ] Giám đốc `tong-quan/phe-duyet/de-xuat` không có `S` riêng — WF dựa màn Admin; cần nghiệm thu route Giám đốc mở đúng 3 màn này trên bản thật.

## Đối chiếu 0390 — Cài đặt hệ thống chuẩn demo

- [x] 9 màn: `cai-dat` + 01 Tài khoản & tổ chức, 02 Vai trò & phân quyền, 03 Bảo mật & thiết bị, 04 Kết nối & đồng bộ (0386 cấp), 05 Cấu hình nghiệp vụ, 06 Dữ liệu & sao lưu, 07 Nhật ký & giám sát, 08 Giao diện & menu. Renderer `html01/02/03/05/06/07/08` có đủ; 04 chủ ý không dựng trùng.
- [x] Nút/form thật lưu `/api/settings`: Thêm nhân sự, Thêm bộ phận, tìm/lọc nhân sự, chọn mức quyền từng người (4 mức), công tắc/ô nhập bảo mật (IP nội bộ thêm/xóa, chặn IP nước ngoài, tự đăng xuất + phút, giữ phiên, đoán PIN, đăng ký thiết bị, miễn Ship), nghiệp vụ (đơn vị/giai đoạn/định mức/tồn tối thiểu thêm được, giữ giỏ cân, loa Kho, đọc kg, cổng vị trí, GPS/wifi/tọa độ công ty, cập nhật app), sao lưu (đêm/giờ/gương Sheets/ảnh Drive), nhật ký tìm kiếm, giao diện/menu; nút Lưu từng mục, Giám đốc chỉ xem/mục khóa "Chỉ Admin".
- [ ] `cai-dat-ca-nhan` không nằm trong 0390 (dùng renderer `account` của demo) — chưa đối chiếu chuẩn settings như 01–08.
- [ ] SCREEN_KEYS chưa phủ 03/04/05/07/08 (xem mục 0388); 08 Giao diện chưa nguồn cấp, chỉ giữ khung.
- [ ] 0390 chỉ chạy Admin/Giám đốc; các bộ phận không có màn cài đặt hệ thống (đúng phân quyền demo) — ghi nhận, không phải thiếu.

## HCNS — kiểm sâu 10 màn lõi

Menu HCNS hiện 14 mục: 9/10 màn lõi dưới đây (Cài đặt cá nhân `tai-khoan` còn trong `S` nhưng đã rơi khỏi menu) + Chấm công cá nhân, Đề xuất, Đơn từ, Nhắc việc, Cây vận hành · Luồng kín (tiện ích chung). Renderer cuối: Tổng quan `deptHomeStd` (không còn `ktHrHome`), Lịch `workSchedule` (không còn `ktWeek`) — hai renderer cũ còn đăng ký nhưng không màn nào dùng.

| Màn HCNS | Nút chính | Form | Bảng / cột | Biểu đồ/KPI | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|---|
| Tổng quan HCNS (`tong-quan-nhan-su`) | Điều hướng việc hôm nay, xem nhân sự theo bộ phận | — | Nhân sự theo bộ phận, Việc HCNS hôm nay | KPI + cảnh báo thiếu hồ sơ/thông tin | ✓ hr.people+attendance | ✓ | Đạt khung; số thật phụ thuộc Neon Nhân Viên |
| Nhân sự (`nhan-su`) | Thêm nhân sự; sửa/xem chi tiết từng dòng; lọc bộ phận | Thêm/Sửa nhân sự 16 trường: tên, bộ phận, vai trò, SĐT, ngày sinh, địa chỉ, Gmail, ngày vào làm, trạng thái, hình thức, thời gian, loại hợp đồng, hết hạn, hạn bổ sung hồ sơ, lương cơ bản, KPI kỳ | 8 cột + Thao tác: Nhân viên, SĐT, Ngày sinh, Địa chỉ, Gmail, Bộ phận/Vai trò, Ngày vào làm, Trạng thái (Admin thêm PIN, Key POS) | Pill tổng/đang làm/nghỉ việc | ✓ hr.people | ✓ | Một phần: bảng chưa có cột Hình thức/Thời gian/Lương cơ bản như mô tả màn (chỉ trong form/chi tiết); panel 0388 chỉ hiện tên/bộ phận/vai trò/SĐT/trạng thái |
| Lương · Thưởng · Phạt (`luong`) | Chốt lương kỳ / Mở lại lương kỳ; icon bút sửa dòng; Cấu hình lương; lọc bộ phận; tìm tên | Sửa lương 6 trường HCNS điền: (5) giờ trực trưa, (7) KPI, (8) đánh giá QL, (9) phụ cấp, (10) tạm ứng, (12) BHXH; Cấu hình: ngày công chuẩn, đơn giá OT/trực trưa/Parttime + lý do; Mở lại kèm lý do bắt buộc | 13 cột lương + Nhân viên + Thao tác (chi tiết dưới) + bảng Công lương từ đơn từ đã duyệt 5 cột | Pill đã/chưa chốt, còn phạt; dòng tổng khớp khi lọc | — | ✓ panel chung | Khung demo đạt đủ 13 cột; thiếu nguồn cấp 0388 và thao tác lương thật trong WF |
| Nghỉ phép (`nghi-phep`) | Duyệt/Từ chối từng đơn, xem chi tiết; lọc Tất cả/Chờ/Đã duyệt/Từ chối | Đơn từ gửi từ tiện ích chung/WF; quyết định ghi người duyệt | 7 cột: Nhân viên, Thời gian nghỉ, Số ngày, Lý do, Trạng thái, Người duyệt, Thao tác | Pill chờ duyệt; quy tắc nghỉ từ 3 ngày Giám đốc duyệt | — | ✓ | Khung đạt; thiếu SCREEN_KEYS, duyệt thật mới qua WF/generic |
| Hợp đồng & hồ sơ (`hop-dong`) | Lọc Tất cả/Sắp hết hạn/Thiếu hồ sơ/Ổn định; sửa hợp đồng/hồ sơ từng người | Loại hợp đồng (5 loại: xác định/không xác định thời hạn, thử việc, cộng tác viên/Parttime, chưa có), ngày hết hạn, tick 4 giấy tờ (bản sao CCCD, khám sức khỏe, sơ yếu lí lịch, ảnh thẻ), mục thiếu khác, hạn bổ sung, ghi chú/lý do | 6 cột: Nhân viên, Loại hợp đồng, Hết hạn, Còn lại, Hồ sơ, Thao tác | Pill sắp hết hạn/thiếu hồ sơ; nhắc gia hạn trước 45 ngày | — | ✓ panel chung | Khung đạt; thiếu SCREEN_KEYS và thao tác gia hạn thật trong WF |
| Chấm công (`cham-cong`, Giám sát tính lương) | Sửa chấm công, Nhắc vào ca/xử lí, Duyệt OT phần dư, Chốt công, Xuất bảng tính lương CSV, lọc trạng thái/bộ phận | Sửa vào/ra ca kèm vết người sửa; duyệt OT phần dư | Bảng hôm nay 7 cột: Nhân viên, Hình thức, Vào ca, Ra ca, Trạng thái, Ghi chú, Thao tác; bảng Giờ làm tính lương 9 cột: Nhân viên, Ngày công, Tổng giờ, OT đã duyệt, Ngày nghỉ, Thiếu chấm, Giờ dư chưa tính, Chốt, Thao tác | KPI giờ làm kỳ 01–15/12/2026 | ✓ attendance+people | ✓ | Một phần: dòng tổng bảng hôm nay thừa 1 ô "Tổng giờ" so 7 cột tiêu đề (8 ô) — cần sửa lệch cột; giờ = ra−vào, thiếu 1 lần nhấn = 0 giờ đúng chuẩn |
| Lịch làm việc (`lich-lam-viec`) | Đăng kí lịch tháng, chuyển tuần/tháng, lọc bộ phận, sửa đăng ký từng ngày, bật/tắt đăng kí tự động | Chọn hình thức Offline/Online/Parttime/Nghỉ + mã ca + giờ từng ngày | Bảng lịch tuần mọi bộ phận + panel đăng kí tháng + panel chờ duyệt | Banner lịch, chú thích ca | ✓ attendance | ✓ | Đạt khung; nguồn 0388 là chấm công, chưa có khóa lịch đăng kí riêng |
| Thông báo (`thong-bao`) | Trả lời, Nhắn bộ phận, đánh dấu đã đọc tất cả, lọc | — | Danh sách thông báo | Huy hiệu chưa đọc | ✓ notifications | — | Đạt khung |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | Mở văn bản theo mục | — | Danh mục quy trình/quy định HCNS | — | — | — | Khung đạt, chưa nguồn |
| Cài đặt cá nhân (`tai-khoan`) | Đổi PIN, xem hình thức/ca cố định của tôi | Đổi PIN | Thông tin tài khoản | Pill hình thức mặc định | — | — | Khung đạt, chưa nguồn/phiên thật đối chiếu riêng |

### Lương 13 cột — đối chiếu từng cột

| Cột | Nguồn trong demo | Sửa được |
|---|---|---|
| (1) Lương cơ bản | Tự lấy ở Nhân sự, chốt kỳ khóa theo giá trị lúc chốt | Không sửa ở bảng lương (sửa ở Nhân sự) — comment cũ ở lớp 0354 còn ghi sửa được (1), lệch code hiện tại |
| (2) Ngày công | Tự lấy chấm công theo ca đăng kí | Khóa |
| (3) Lương ngày công | (1) / ngày công chuẩn cấu hình × (2) | Tự tính |
| (4) Giờ OT | OT đã duyệt; giờ dư chưa duyệt không tính | Khóa |
| (5) Giờ trực trưa | HCNS điền | Icon bút |
| (6) Tiền làm thêm | (4)×đơn giá OT + (5)×đơn giá trực trưa | Tự tính |
| (7) KPI thưởng doanh thu | HCNS điền | Icon bút |
| (8) Đánh giá quản lí | HCNS điền | Icon bút |
| (9) Phụ cấp | HCNS điền | Icon bút |
| (10) Tạm ứng | HCNS điền | Icon bút |
| (11) Phạt âm kho/quỹ | Tự lấy lỗi chưa nộp | Khóa |
| (12) BHXH | HCNS điền | Icon bút |
| (13) TỔNG TIỀN | (3)+(6)+lương Parttime+(7)+(8)+(9)−(10)−(11)−(12); Parttime = giờ đăng kí/chấm công × đơn giá giờ Parttime | Tự tính, dòng tổng khớp cả khi lọc |

Chốt kỳ khóa sửa lương + cấu hình, mở lại chỉ Admin/HCNS kèm lý do, Giám đốc chỉ xem — đạt chuẩn demo. Thiếu: SCREEN_KEYS cho `hcns:luong`, ghi chốt/sửa lương xuống server thật (0389 mới ghi nhật ký generic), nguồn tự lấy (2)/(4)/(11) từ dữ liệu thật thay state demo.

### Hình thức mặc định — đối chiếu

- [x] `defaultModeLabel`: ưu tiên hình thức đã lưu (`workForms`) → Sale lấy `mode` hồ sơ Sale → suy từ lịch tuần hiện tại (Online nhiều hơn Offline thì Online, còn lại Offline). Hiện pill cạnh tên/bộ phận ở Lịch/Chấm công/Tài khoản.
- [x] Form Nhân sự chọn hình thức Offline/Online/Parttime/Đối tác; ca cố định mặc định `08:30–18:00` nếu chưa có giờ riêng; Parttime/Đối tác không ca cố định, đăng kí chọn giờ từng buổi; đăng kí lịch tự điền hình thức mặc định, bấm từng ngày đổi Offline/Online/Parttime/Nghỉ.
- [ ] Hình thức mặc định chưa có nguồn cấp 0388 riêng (chỉ suy từ state demo/lịch); bảng Nhân sự chưa hiện cột hình thức nên HCNS không rà soát hàng loạt được trên một bảng.
- [ ] Đối tác có trong form/lương Parttime nhưng chú thích lịch chỉ Offline/Online/Parttime/Nghỉ — cần chốt Đối tác hiện ở lịch/chấm công thế nào.


## Checklist Admin (`admin`) — 27 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan (`tong-quan`) | `adminHome` | — | KPI; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Doanh thu 4 luồng (`doanh-thu-3-luong-tong`) | `rev3Overview` | — | bảng×2; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Báo cáo doanh thu (`doanh-thu-3-luong`) | `rev3` | Về Tổng quan; rev3-mode; rev3-step | ô nhập×2; bảng×9; KPI; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Kiểm soát ngoại lệ (`kiem-soat-ngoai-le`) | `exceptions` | — | ô nhập×1; bảng×2; KPI; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Phê duyệt (`phe-duyet`) | `approvals` | — | ô nhập×1; bảng×2; biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Sale (`kd-sale`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Marketing (`marketing`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Shopee (`san-tmdt`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Kho (`vh-kho`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Vận đơn (`vh-van-don`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Ship (`vh-ship`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Nhân sự (`hcns-nhan-su`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Lương · Thưởng · Phạt (`luong-thuong-phat`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Kế toán (`ke-toan`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thu ngân (`thu-ngan`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Tổng quan (`tong-quan-he-thong`) | `qtHome` | — | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Điểm nghẽn (`luong-kin-diem-nghen`) | `qtBottlenecks` | — | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Vấn đề hệ thống (`van-de-he-thong`) | `qtIssues` | Ghi cập nhật | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Cải tiến (`cai-tien`) | `qtImprovements` | — | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Tổng quan cài đặt (`cai-dat`) | `settings` | — | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (62): `app-du-lieu-ket-noi`, `app-ket-noi`, `ban-giao-kho-san`, `bao-cao-ads`, `bao-cao-ca`, `bao-cao-sale`, `bo-phan-giao-hang`, `bo-phan-kho`, `bo-phan-nhan-su`, `bo-phan-sale`, `ca-chuan`, `cai-dat-bao-mat`, `cai-dat-ca-nhan`, `cai-dat-du-lieu`, `cai-dat-giao-dien`, `cai-dat-ket-noi`, `cai-dat-nghiep-vu`, `cai-dat-nhat-ky`, `cai-dat-phan-quyen`, `cai-dat-tai-khoan`, `cay-van-hanh`, `cham-cong-hcns`, `chi-phi-quang-cao`, `chien-dich`, `chuong-trinh-sale`, `cod-ship-nop`, `danh-gia`, `de-xuat-nhap`, `doi-soat-cuoi-ngay`, `doi-soat-dvvc`, `doi-soat-san`, `doi-soat-thu-ngan`, `doi-soat-tien-hang-ngay`, `don-shopee`, `du-lieu-ket-noi`, `giam-sat-cham-cong`, `hcns-cham-cong`, `hoan-huy-san`, `hop-dong`, `ke-hoach-kpi`, `kho-so`, `kiem-soat-nhap-xuat-kho`, `lead-ban-giao`, `lich-cham-cong`, `lich-sale`, `loi-phat`, `luong`, `luong-kin-van-hanh`, `nghi-phep`, `nhac-viec`, `nhan-su`, `nhan-vien-dang-lam`, `phan-quyen`, `phi-ship-quay`, `theo-doi`, `tien-mat-chuyen-khoan`, `tong-quan-ads`, `tong-quan-sale`, `tong-quan-shopee`, `tong-quan-thu-tien`, `tra-phi-ship-nha`, `van-don-giam-sat`.

## Checklist Giám đốc (`giamdoc`) — 27 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan (`tong-quan`) | `adminHome` | — | KPI; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Doanh thu 4 luồng (`doanh-thu-3-luong-tong`) | `rev3Overview` | — | bảng×2; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Báo cáo doanh thu (`doanh-thu-3-luong`) | `rev3` | Về Tổng quan; rev3-mode; rev3-step | ô nhập×2; bảng×9; KPI; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Kiểm soát ngoại lệ (`kiem-soat-ngoai-le`) | `exceptions` | — | ô nhập×1; bảng×2; KPI; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Phê duyệt (`phe-duyet`) | `approvals` | — | ô nhập×1; bảng×2; biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Sale (`kd-sale`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Marketing (`marketing`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Shopee (`san-tmdt`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Kho (`vh-kho`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Vận đơn (`vh-van-don`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Ship (`vh-ship`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Nhân sự (`hcns-nhan-su`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Lương · Thưởng · Phạt (`luong-thuong-phat`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Kế toán (`ke-toan`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thu ngân (`thu-ngan`) | `treeHub` | go; scroll-work | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Tổng quan (`tong-quan-he-thong`) | `qtHome` | — | KPI; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Điểm nghẽn (`luong-kin-diem-nghen`) | `qtBottlenecks` | — | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Vấn đề hệ thống (`van-de-he-thong`) | `qtIssues` | Ghi cập nhật | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Cải tiến (`cai-tien`) | `qtImprovements` | — | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Tổng quan cài đặt (`cai-dat`) | `settings` | — | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (1): `luong-kin-van-hanh`.

## Checklist Sale (`sale`) — 14 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan (`trang-chu`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Báo cáo ngày (`bao-cao-ngay`) | `saleReport` | Lưu báo cáo | ô nhập×5; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| KPI của tôi (`kpi-cua-toi`) | `saleKpi` | Xem lỗi & phạt | bảng×4; KPI; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Chương trình Sale (`chuong-trinh`) | `promoSale` | — | ô nhập×1; bảng×2; biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Phiếu cân (`phieu-can`) | `saleWeigh` | Gửi phiếu cân; Thêm dòng; remove-weigh-line | ô nhập×2; biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Nhắc việc của tôi (`nhac-viec`) | `generic (items/filters)` | — | lọc 3 | ✓ | — | Có nguồn, chưa WF |
| Lỗi & phạt của tôi (`loi-cua-toi`) | `myErrors` | — | bảng×6; KPI; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (6): `cay-van-hanh`, `cham-cong`, `lich-lam`, `luong-kin-van-hanh`, `ot`, `tai-khoan`.

## Checklist Kho (`kho`) — 19 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan (`trang-chu`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Nhập hàng (`nhap-hang`) | `khoStockIn` | Tạo phiếu nhập; Báo quản lí | ô nhập×1; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Xuất hàng (`xuat-hang`) | `khoStockOut` | Tạo phiếu xuất; Báo quản lí; Tạo phiếu nhập | ô nhập×1; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Kiểm kho (`kiem-kho`) | `generic (items/filters)` | Tạo phiếu kiểm | tìm kiếm | ✓ | ✓ | Đạt khung demo |
| Chế biến (`che-bien`) | `generic (items/filters)` | Sang chế biến | tìm kiếm | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Phiếu chờ cân (`phieu-can`) | `khoWeigh` | Báo hết hàng; Cân + chụp ảnh; Xem ảnh cân; Đã có hàng | biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Đối soát trừ kho (`doi-soat`) | `khoRecon` | Chốt phiên đối soát; Mở phiên mới | biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Tra cứu tồn (`tra-cuu-ton`) | `generic (items/filters)` | — | tìm kiếm; lọc 5 | ✓ | ✓ | Đạt khung demo |
| Đề xuất nhập (`de-xuat-nhap`) | `generic (items/filters)` | Tạo đề xuất | tìm kiếm | — | — | Khung đạt, chưa nguồn/WF |
| Lịch sử phiếu (`lich-su`) | `generic (items/filters)` | — | tìm kiếm; lọc 7 | — | — | Khung đạt, chưa nguồn/WF |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Nhắc việc của tôi (`nhac-viec`) | `generic (items/filters)` | Tạo nhắc việc | lọc 3 | ✓ | — | Có nguồn, chưa WF |
| Lỗi & phạt của tôi (`loi-cua-toi`) | `myDeptErrors` | — | bảng×4; KPI; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (5): `cay-van-hanh`, `lich-cham-cong`, `lich-kho`, `luong-kin-van-hanh`, `tai-khoan`.

## Checklist Vận đơn (`vandon`) — 13 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan (`tong-quan-dvvc`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Giám sát ship (`giam-sat-ship`) | `shipMonitor` | partner-detail; scan | ô nhập×31; bảng×8; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Điều phối đơn (`dieu-phoi`) | `dispatchOrders` | Chi tiết; Gán ship; Hủy gán; dispatch-bulk-assign; dispatch-clear; dispatch-select-all | ô nhập×2; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Đối soát COD (`doi-soat-cod`) | `generic (items/filters)` | — | tìm kiếm | ✓ | ✓ | Đạt khung demo |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Nhắc việc của tôi (`nhac-viec`) | `generic (items/filters)` | — | — | ✓ | — | Có nguồn, chưa WF |
| Lỗi & phạt của tôi (`loi-cua-toi`) | `myDeptErrors` | — | bảng×4; KPI; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (4): `cay-van-hanh`, `lich-cham-cong`, `luong-kin-van-hanh`, `tai-khoan`.

## Checklist Ship (`ship`) — 11 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Đơn của tôi (`don-cua-toi`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Ảnh bill (`anh-bill`) | `shipBills` | Chụp ảnh | biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Ví tiền (`tien-cua-toi`) | `shipMoney` | Hôm nay; Hôm qua; Xác nhận đã nộp COD; detail | biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Lỗi & phạt của tôi (`loi-cua-toi`) | `myDeptErrors` | — | bảng×4; KPI; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (4): `cay-van-hanh`, `lich-cham-cong`, `luong-kin-van-hanh`, `tai-khoan`.

## Checklist Thu ngân (`thungan`) — 13 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan thu tiền (`tong-quan-thu-tien`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| COD ship nộp (`cod-ship-nop`) | `tnCod` | — | — | ✓ | ✓ | Đạt khung demo |
| Tiền mặt · CK (`tien-mat-chuyen-khoan`) | `tnTien` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Đối soát cuối ngày (`doi-soat-cuoi-ngay`) | `tnDoiSoat` | Chốt đối soát | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Phí ship tại quầy (`phi-ship-quay`) | `tnPhiQuay` | — | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Báo cáo ca (`bao-cao-ca`) | `tnCa` | Xuất CSV | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (4): `cay-van-hanh`, `lich-cham-cong`, `luong-kin-van-hanh`, `tai-khoan`.

## Checklist Kế toán nội bộ (`ketoan`) — 12 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan kiểm soát (`tong-quan-kiem-soat`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Đối soát thu ngân (`doi-soat-thu-ngan`) | `ktCashier` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Phí ship nhà (`tra-phi-ship-nha`) | `ktShipPay` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Đối soát tiền ngày (`doi-soat-tien-hang-ngay`) | `ktDaily` | Chốt đối soát hôm nay | bảng×2; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Kiểm soát kho (`kiem-soat-nhap-xuat-kho`) | `ktKhoControl` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (4): `cay-van-hanh`, `lich-cham-cong`, `luong-kin-van-hanh`, `tai-khoan`.

## Checklist Kế toán tổng hợp (`ketoan-th`) — 13 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan (`tong-quan-tong-hop`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Tổng quan kiểm soát (`tong-quan-kiem-soat`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Đối soát thu ngân (`doi-soat-thu-ngan`) | `ktCashier` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Phí ship nhà (`tra-phi-ship-nha`) | `ktShipPay` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Đối soát tiền ngày (`doi-soat-tien-hang-ngay`) | `ktDaily` | Chốt đối soát hôm nay | bảng×2; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Kiểm soát kho (`kiem-soat-nhap-xuat-kho`) | `ktKhoControl` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (4): `cay-van-hanh`, `lich-cham-cong`, `luong-kin-van-hanh`, `tai-khoan`.

## Checklist HCNS (`hcns`) — 14 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan nhân sự (`tong-quan-nhan-su`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Nhân sự (`nhan-su`) | `ktStaff` | Thêm nhân sự | ô nhập×1; bảng×2; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Giám sát tính lương (`cham-cong`) | `ktAttendance` | Xuất bảng tính lương (CSV); pay-dept | ô nhập×1; bảng×3; KPI; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Nghỉ phép (`nghi-phep`) | `ktLeave` | — | — | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Hợp đồng & hồ sơ (`hop-dong`) | `ktContract` | hr-contract-filter | ô nhập×1; bảng×2; biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Lương · Thưởng · Phạt (`luong`) | `ktSalary` | Chốt lương kỳ; scan; Đóng | form: Sửa nhân sự · , Thêm nhân sự; biểu đồ/thanh | — | ✓ | Có WF, chưa SCREEN_KEYS |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Nhắc việc (`nhac-viec`) | `generic (items/filters)` | Tạo nhắc việc | tìm kiếm; lọc 3 | — | — | Khung đạt, chưa nguồn/WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (3): `cay-van-hanh`, `luong-kin-van-hanh`, `tai-khoan`.

## Checklist Quản trị & Tối ưu (`quantri`) — 13 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan (`tong-quan-he-thong`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Điểm nghẽn (`luong-kin-diem-nghen`) | `qtBottlenecks` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Vấn đề hệ thống (`van-de-he-thong`) | `qtIssues` | Ghi vấn đề mới; Báo cáo Giám đốc; Ghi cập nhật | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Cải tiến (`cai-tien`) | `qtImprovements` | — | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Báo cáo Giám đốc (`bao-cao-giam-doc`) | `qtReport` | Gửi báo cáo Giám đốc | ô nhập×1; bảng×3; KPI; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| App & kết nối (`app-du-lieu-ket-noi`) | `qtConnections` | Tính lại dự phóng; Xuất báo cáo | bảng×3; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (4): `cay-van-hanh`, `lich-cham-cong`, `luong-kin-van-hanh`, `tai-khoan`.

## Checklist MKT Ads (`mkt`) — 12 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan quảng cáo (`tong-quan-ads`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Chiến dịch (`chien-dich`) | `mktCampaigns` | — | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Lead bàn giao Sale (`lead-ban-giao`) | `mktLeads` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Chi phí quảng cáo (`chi-phi-quang-cao`) | `mktChannels` | — | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Báo cáo hiệu quả (`bao-cao-ads`) | `mktDaily` | — | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (4): `cay-van-hanh`, `lich-cham-cong`, `luong-kin-van-hanh`, `tai-khoan`.

## Checklist Shopee (`shopee`) — 12 màn menu

| Màn | Renderer | Nút chính (trích) | Form / bảng / biểu đồ | 0388 | 0389 | Kết luận |
|---|---|---|---|---|---|---|
| Tổng quan Shopee (`tong-quan-shopee`) | `deptHomeStd` | — | — | ✓ | ✓ | Đạt khung demo |
| Đơn Shopee (`don-shopee`) | `spOrders` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Bàn giao đối tác (`ban-giao-kho-san`) | `spBatches` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | ✓ | Đạt khung demo |
| Hoàn / hủy đơn sàn (`hoan-huy-san`) | `spReturns` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Đối soát tiền sàn (`doi-soat-san`) | `spRecon` | — | ô nhập×1; bảng×3; biểu đồ/thanh | ✓ | — | Có nguồn, chưa WF |
| Lịch làm việc (`lich-lam-viec`) | `workSchedule` | Chấm công của tôi; Sửa đăng ký lịch của ; Tháng này; Tuần này; reg-bulk; sched-auto-toggle | ô nhập×2; bảng×5; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Chấm công (`cham-cong-ca-nhan`) | `commonAtt` | Duyệt OT phần dư hôm nay; Giải trình giờ dư ; Ra ca; Vào ca; Xác nhận vị trí; Đăng kí lịch tháng | bảng×7; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Thông báo (`thong-bao`) | `notifications` | Nhắn bộ phận; Trả lời; common-notif-readall | ô nhập×1; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Quy trình & Quy định (`quy-trinh-quy-dinh`) | `rules` | — | — | — | — | Khung đạt, chưa nguồn/WF |
| Đề xuất (`de-xuat`) | `proposals` | Tạo đề xuất | ô nhập×1; bảng×2; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Đơn từ (`don-tu`) | `donTu` | Tạo đơn | ô nhập×1; bảng×3; biểu đồ/thanh | — | — | Khung đạt, chưa nguồn/WF |
| Cây vận hành · Luồng kín (`cay-luong-kin`) | `cayLuongKin` | — | — | — | — | Khung đạt, chưa nguồn/WF |

Màn/hub ngoài menu còn trong `S` (4): `cay-van-hanh`, `lich-cham-cong`, `luong-kin-van-hanh`, `tai-khoan`.

## Việc cần làm cho v20 (ưu tiên)

1. [ ] HCNS: cấp SCREEN_KEYS + nguồn thật cho `luong`, `nghi-phep`, `hop-dong`, `nhac-viec`; sửa lệch ô tổng bảng Chấm công hôm nay; thêm cột Hình thức (và cân nhắc Thời gian/Lương cơ bản) vào bảng Nhân sự hoặc sửa mô tả màn cho khớp.
2. [ ] 0388: bổ sung khóa cho MKT 3 màn, Quản trị `van-de-he-thong/cai-tien`, Thu ngân `phi-ship-quay`, Ship `anh-bill`, Sale `chuong-trinh/phieu-can/ot`, Kho `phieu-can/che-bien/de-xuat-nhap/lich-su`, 5 màn Cài đặt con; đồng bộ `docs/anh-xa-du-lieu.md` với code (87 khóa, hết lệch `pos.today`/`db.tables`).
3. [ ] 0389: đổi WF_SCREENS sang tên menu mới (`lich-lam-viec`, `cham-cong-ca-nhan`), bổ sung Shopee hoàn/hủy + đối soát, Thu ngân phí ship quầy, MKT/Quản trị; thao tác chuyên biệt cho lương/hợp đồng/nghỉ phép thay panel chung.
4. [ ] 0390: đưa `cai-dat-ca-nhan` vào đối chiếu chuẩn settings; cấp nguồn 08 Giao diện hoặc ghi rõ giữ khung.
5. [ ] Menu/route: đưa `hcns:tai-khoan` trở lại menu HCNS hoặc ghi chủ ý bỏ; ánh xạ 4 màn Admin ngoài menu (dữ liệu kết nối, app kết nối, phân quyền, theo dõi) hoặc ghi chủ ý ẩn; nghiệm thu route Giám đốc 27 mục dùng màn Admin; xác định khóa màn thứ 283 chênh giữa docs và audit tĩnh trên trình duyệt thật.
6. [ ] Dọn renderer chết còn đăng ký nhưng không màn dùng: `ktHrHome`, `ktWeek`, `ktHome`, `ktCod`, `khoHome`, `myScheduleTeam`, `shipOrders` (kiểm lại trước khi xóa vì lớp cũ có thể gọi gián tiếp).
7. [ ] Nghiệm thu máy thật PC/Mobile từng bộ phận theo bảng trên: nút bấm có phản hồi thật, form ghi server, bảng không lệch cột, biểu đồ/KPI không lặp số, số thật kèm nhãn nguồn — audit tĩnh này chưa thay nghiệm thu đó.


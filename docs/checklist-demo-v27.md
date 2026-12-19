# CHECKLIST v1.191226.27 — 13 FILE CHUẨN TỪNG BỘ PHẬN

June gửi đủ 13 file độc lập 19/12/2026. Đối chiếu từng file: cả 13 cùng
một mã demo, chỉ khác tiêu đề, nhãn bộ phận và `setDept("<bộ phận>")` mở
đầu. Chuẩn chức năng/bảng/form vì vậy áp thống nhất, đăng nhập đúng bộ
phận nào chỉ vào màn bộ phận đó.

| # | File chuẩn | Bộ phận | SHA-256 |
|---|---|---|---|
| 01 | `01-admin.html` | Admin | `d05a8a37085d2d9c1532aed17c470270bb50bbd2a7f9d7f5016795473689bb95` |
| 02 | `02-giam-doc.html` | Giám đốc | `c2b1fcec838bcb8040fa07bcccdd78d3b0fa11195729784aca9962e1544bbb15` |
| 03 | `03-hcns.html` | HCNS | `f7d04bab9517f6132dfa5d61b541517de61d95c63c5564bc1363a31265076c7e` |
| 04 | `04-quan-tri-toi-uu.html` | Quản trị & Tối ưu | `1c946d269573911755a310aed30cb355f00f079afaa811d286b0aa3df4da0f15` |
| 05 | `05-ke-toan-tong-hop.html` | Kế toán tổng hợp | `d5eb9cca5a645a8541450df3e6330835b07dd8ea6bcf681be61d6488fb57678f` |
| 06 | `06-ke-toan-noi-bo.html` | Kế toán nội bộ | `5ffd4aa6b3a132f3d3748d33d7a4cccb81fd11546772ab75a70ee623f379857e` |
| 07 | `07-mkt-ads-marketing.html` | MKT Ads | `d8df81686d0d3c8fbcf3e525e3edfada5b01f989c066f1943423ab6fdf1466e7` |
| 08 | `08-sale.html` | Sale | `79c46b2c912896b39469ae013fc62faeef03f58ffc628735f0b040e08c35cc3d` |
| 09 | `09-shopee.html` | Shopee | `9dedb41def1a4c60c6b085191bd4079e8743bbb89e0525e1931d8cc4dab2c904` |
| 10 | `10-kho.html` | Kho | `1e4ca5ee021a2a624f05e994f9e1891ae43acdd502aaf8e5fc0a34703ecb3019` |
| 11 | `11-van-don.html` | Vận đơn | `cebec438f8109d9033b919eda2aba11c81720c5bb3abc3ca2e8d79bd197573e3` |
| 12 | `12-ship.html` | Ship | `3c9dee2375da6c4de877239131aa9da50dbc9993c358b7955e46cc9384c5015b` |
| 13 | `13-thu-ngan.html` | Thu ngân | `b3d343b561dc8d9493d8068ba3fdc526fed90e8a6e3542b6a1f5fb5565fd6724` |

## Cơ chế sửa ở v27

- Registry sinh đúng `DEPTS["ketoan-th"]`: home `tong-quan-tong-hop`,
  13 bộ phận, 187 lượt màn route riêng. `dataKeys` từng bộ phận khớp
  ACL `/api/data` phía server (hết xin khóa rồi bị cắt im lặng).
- Snapshot vận hành dùng chung liên bộ phận (`shared-state`: đơn, phiếu
  cân, phiếu Kho, COD, phí, Shopee, MKT, vấn đề Quản trị...) + phần riêng
  bộ phận tách phía server trong cùng một lượt lưu, không lộ lương/hồ sơ
  sang bộ phận khác. Snapshot áp theo `updatedAt`, dữ liệu POS/workflow
  mới thắng snapshot cũ.
- Workflow máy chủ nối nút demo: Sale tạo phiếu cân (giữ mã + từng dòng)
  → Kho cân xong kg → Sale thấy; chấm công vào/ra → HCNS; Vận đơn gán
  ship hàng loạt/đơn lẻ → Ship; Ship kết quả giao; Thu ngân xác nhận COD
  → đơn ĐÃ THU TIỀN.
- COD/phí ship/tiền ngày đổ đúng shape bảng Thu ngân/Kế toán từ workflow
  đơn ĐÃ NHẬN/ĐÃ THU TIỀN + POS hôm nay; Shopee hoàn/hủy + đợt bàn giao
  đúng cột demo, không đổ tổng shop vào bảng đơn; MKT kênh từ Inbox pages.
- Trang chủ bộ phận (`DEPT_HOME`) tính từ state/POS/workflow thật cho
  HCNS, Quản trị, Kế toán, Kế toán tổng hợp, MKT, Sale, Shopee, Kho;
  hết số demo cứng 2.960.000đ/44.080.000đ/65 lead/12.480.000đ.
- Bảng demo: dòng tự có `data-search` + `data-cat` suy từ chip lọc của
  panel, bảng chưa có khung được gắn `data-paged` dùng đúng thanh phân
  trang demo; không chèn panel/bảng mới, không lớp phủ.
- Form thêm dòng đầu tiên khi bảng rỗng, dùng modal demo: MKT chiến
  dịch/lead, Shopee đơn/hoàn hủy, Kế toán phí ship + xác nhận đối soát,
  Thu ngân COD ship. Lưu vào snapshot dùng chung.
- Đăng nhập: chuẩn hóa mã bộ phận (`ketoan-th`, `ke-toan-tong-hop`,
  `marketing`, `nhan-su`...), bộ phận tài khoản thắng cờ admin/director.

## Checklist từng bộ phận

| Bộ phận | Màn | Chức năng chính thật | Dữ liệu vào đúng ô demo |
|---|---:|---|---|
| Admin | 24 | Tổng quan, nhân sự, phê duyệt, kết nối, Cài đặt | POS + HR + workflow + ops hôm nay |
| Giám đốc | 24 | Như Admin, phê duyệt ngoại lệ/đơn từ | POS + HR + workflow |
| HCNS | 13 | Nhân sự, chấm công, lịch, nghỉ phép, hợp đồng, lương 13 cột | Neon Nhân Viên + workflow HR |
| Quản trị & Tối ưu | 12 | Vấn đề, cải tiến, điểm nghẽn, báo cáo Giám đốc, kết nối | ops + POS + HR people + snapshot chung |
| Kế toán tổng hợp | 10 | Tổng quan tổng hợp, đối soát thu ngân/tiền ngày, phí ship, kiểm soát kho | POS/Shopee + COD/phí từ workflow |
| Kế toán nội bộ | 11 | Đối soát thu ngân, trả phí ship nhà, tiền ngày, kiểm soát kho | POS + COD/phí từ workflow + Kho |
| MKT Ads | 11 | Chiến dịch, lead bàn giao + nhắc Sale, chi phí kênh, báo cáo | Inbox pages + form nhập + snapshot chung |
| Sale | 16 | Báo cáo ngày, KPI, phiếu cân gửi Kho, lịch, chấm công, OT | Neon Sale + HR chung + workflow cân |
| Shopee | 11 | Đơn sàn, bàn giao Kho, hoàn/hủy, đối soát tiền sàn | POS shop Shopee + form nhập |
| Kho | 19 | Phiếu cân kg, nhập/xuất, kiểm kho, chế biến, đối soát, tồn | Neon Kho + workflow cân/đơn |
| Vận đơn | 12 | Điều phối gán ship, giám sát ship, đối soát COD | POS + workflow đơn |
| Ship | 10 | Đơn của tôi, giữ/quét, kết quả giao, ví tiền, ảnh bill | POS + workflow đơn/COD |
| Thu ngân | 12 | COD ship nộp kèm bill, tiền mặt/CK, phí quầy, đối soát cuối ngày, báo cáo ca | POS + COD workflow + snapshot chung |

## Kiểm chứng

- `npm run check` đạt 442 file; `npm run build` đạt 54 CSS + 389 JS,
  registry 13 bộ phận/187 lượt màn.
- Trình duyệt mock auth/dữ liệu, PC 1440×900 + Mobile 390×844 từng màn:
  374/374 lượt, trắng 0, tràn ngang 0, chữ dọc 0. Vòng đầu còn 2 lượt lỗi
  console ở Thu ngân Đối soát cuối ngày (dòng COD mới thiếu action mẫu),
  đã sửa rồi quét lại màn đó PC+Mobile: lỗi 0, bảng + nút hiện đúng.
- Bấm nút chính/mở-lưu form: Admin, Giám đốc, HCNS Nhân sự/Lương, Quản
  trị vấn đề, Kế toán tổng hợp, Kế toán phí ship/đối soát, MKT lead/chiến
  dịch, Sale phiếu cân/báo cáo, Shopee đơn/hoàn hủy, Kho cân/nhập, Vận
  đơn điều phối gán ship, Ship đơn của tôi, Thu ngân COD/đối soát — đều
  gửi `record-upsert` kèm snapshot; cân/gán ship/chấm công/COD đồng bộ
  thêm workflow máy chủ.
- Kết quả: `kiem-tra-vitot-vn-v27/report.json` + `report-target.json`.

## Còn thiếu nguồn thật (không bịa số)

- POS June đã gỡ: đơn POS từng dòng, Shopee chi tiết, COD/phí từng đơn
  chỉ có khi June tự gắn lại cổng POS; app không tự nối lại.
- Kho tồn/phiếu, Sale lead/KPI, MKT Ads/lead, phí sàn/tiền về Shopee:
  form/bảng demo hoạt động và lưu dùng chung; số tự động cần nguồn thật
  tương ứng (Neon bộ phận/Ads/sàn) mới đổ vào.
- Ảnh bill/upload chưa có kho file; `blob:` không lưu snapshot.
- June chưa nghiệm thu máy thật; v27 để local, chưa đẩy GitHub/deploy.

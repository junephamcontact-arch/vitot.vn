# Checklist đối chiếu demo ↔ app mới v1.191226.21

- Chuẩn diện mạo + chức năng: demo `giao-dien-admin-vitot-xem-truoc`.
- Khóa giao diện 19/12/2026: chỉ sửa chức năng/logic/dữ liệu/quyền
  trên component sẵn có, không đổi màu/font/sidebar/thẻ/nút/bố cục.
- Kiểm chứng: harness mock đủ nguồn (POS tick VITOT SHOPEE +
  VITOT STORE 1, 4 Neon Sale/Kho/Ship/Nhân Viên, Inbox/Sheets/Drive/
  Shopee), đăng nhập từng bộ phận, mở từng màn menu PC 1440×900 +
  Mobile 390×844, bấm nút chính màn đầu mỗi bộ phận, chụp màn trắng
  + HCNS Nhân sự + màn đầu từng bộ phận.

## Nguyên nhân gốc HCNS Nhân sự trắng ở v20

1. Lớp trống 0385 luôn vẽ thân “Chưa kết nối” trước; 0388/0389/0391
   đua nhau đổ dữ liệu sau bằng timer 30/60/120ms, không timeout.
2. 0391 xin 6 khóa HR + workflow kiểu all-or-nothing, nuốt lỗi thành
   dữ liệu rỗng rồi đệm cả kết quả lỗi/rỗng 15 phút (cache độc).
3. 0391 render xóa panel nhân sự thật 0388 đã đổ; observer không xét
   `addedNodes`; timer bắn trước auth là mất lượt, không thử lại.
4. Server ACL cắt mọi `hr.*` của Sale/Kho/Ship/... trong khi client
   xin đúng các khóa đó; `wanted` rỗng sau ACL lại hiểu là lấy mọi
   khóa (rò dữ liệu chéo bộ phận).
5. `admin:nhan-su`/`giamdoc:nhan-su` không có trong 0391; phụ đề đầu
   màn không lớp nào sửa lại khi dữ liệu thật về.

## Sửa gốc một lần toàn hệ thống

- [x] Một cơ chế fetch chung: timeout 20s, thử lại GET lỗi mạng/5xx,
  lỗi đích danh; chờ auth sẵn sàng thay vì mất lượt.
- [x] Không đệm lỗi/rỗng ở 0388/0390/0391 và server; đổi cổng kết
  nối xóa đệm dữ liệu; nút Làm mới kéo tươi được mọi bộ phận.
- [x] 0385 giữ khung form mẫu: bảng/lịch/biểu đồ/form/lọc/tab/nút
  chức năng; chỉ blank giá trị demo.
- [x] 0388 `keysForScreen()`: mọi màn menu có khóa theo quy tắc hệ
  thống (màn chung theo tên, hub Admin, nghiệp vụ theo bộ phận),
  alias Giám đốc/Kế toán tổng hợp nhất quán.
- [x] Server ACL khớp client: HR chung mọi bộ phận (lọc dòng theo
  bộ phận/người nhận), HR nhạy cảm chỉ HCNS/Admin/Giám đốc; dataset
  thiếu nguồn là `missing:true` + lỗi đích danh, không vắng im lặng.
- [x] 0391 render phần đã có, không xóa panel thật khi rỗng/lỗi,
  thêm Admin/Giám đốc Nhân sự, observer `addedNodes`, sửa phụ đề.
- [x] Lớp cuối 0392 chống màn trắng: thân trống oan hiện khung form
  mẫu + trạng thái + Thử lại; dữ liệu thật về thì gỡ khung.
- [x] Màn thiếu nguồn thật (kể cả POS June đã gỡ): khung form mẫu +
  trạng thái rõ, không trắng, không tự kết nối lại POS.

## Checklist từng bộ phận

| Bộ phận | Màn menu PC+Mobile | Trắng oan | Ghi chú |
|---|---:|---:|---|
| Admin | 56 lượt | 0 | Hub cây chức năng có khóa; Cài đặt 8 màn form mẫu |
| Giám đốc | 56 lượt | 0 | Alias Admin nhất quán, gồm Nhân sự |
| Sale | 30 lượt | 0 | POS + Neon Sale + Inbox; lịch/chấm công/thông báo/lỗi có nguồn |
| Kho | 42 lượt | 0 | POS + Neon Kho + Sheets/Drive |
| Vận đơn | 28 lượt | 0 | POS + Neon Ship |
| Ship | 22 lượt | 0 | POS + Neon Ship; FAB quét giữ nguyên |
| Thu ngân | 28 lượt | 0 | POS + Sheets |
| Kế toán nội bộ | 26 lượt | 0 | POS + Neon Kho/Sheets/Drive |
| Kế toán tổng hợp | 28 lượt | 0 | Alias Kế toán |
| HCNS | 30 lượt | 0 | Nhân sự hiện bảng thật, không còn trắng |
| Quản trị & Tối ưu | 28 lượt | 0 | Mọi khóa hệ thống, HR nhạy cảm giới hạn |
| MKT Ads | 26 lượt | 0 | Inbox + POS |
| Shopee | 26 lượt | 0 | POS Shopee + cổng Shopee |

Màn Quy trình & Quy định giữ khung danh sách quy trình, không có
nguồn số — không tính trắng oan.

## Caveat

- June chưa nghiệm thu máy thật; “đã kiểm harness” không thay
  nghiệm thu thiết bị thật.
- Dữ liệu demo còn vật lí trong source/bundle dưới lớp trống.
- POS June đã gỡ 20:43 19/12/2026: harness mock POS chỉ để kiểm
  phạm vi có nguồn; live màn POS hiện “Chưa kết nối POS”.

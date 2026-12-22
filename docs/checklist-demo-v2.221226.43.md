# Checklist v2.221226.43 — Chuyển tab sidebar không nháy

## Bối cảnh

- June bổ sung: chuyển tab sidebar đều nháy, sau v42.
- Giữ giao diện khóa, không đổi nghiệp vụ/dữ liệu.

## Nguyên nhân gốc đã chứng minh từ code

- Mỗi lần chuyển màn `preserve=false` nên lõi thay toàn bộ
  `innerHTML` #content, kể cả quay lại tab vừa rời (đã có
  nhớ cuộn/lọc nhưng DOM vẫn tháo/dựng lại): ảnh/biểu đồ/
  panel phụ lớp sau chèn lại sau vẽ, mắt thấy nháy.
- Animation vào màn `screen-enter` mờ opacity 0→1 + dịch
  8px chạy mỗi lần bấm sidebar/tab dưới/drawer.
- Đóng băng chiều cao màn cũ (`minHeight`) rồi bỏ khi vẽ
  xong: màn mới ngắn/dài khác nhau là nhảy một nhịp.
- Sidebar: chuyển tab chỉ mở thêm nhóm đích, nhóm cũ vẫn
  mở, sidebar dài dần và mục dưới dịch chỗ; morph giữ
  `active` ở nút cũ nên có lúc hai nút sáng.
- Morph ghi đè thuộc tính `value` ô lọc/nháp bằng HTML
  nguồn khi quay lại tab.

## Đã sửa một đợt

- Đệm DOM từng tab (keep-alive, tối đa 12 tab LRU, tab có
  video/camera không đệm): rời tab cắt DOM vào đệm, quay
  lại gắn lại nguyên nút — dữ liệu đệm hiện ngay không
  trắng/nháy, cuộn/lọc/nháp/focus/panel phụ/biểu đồ giữ
  nguyên; dữ liệu mới morph đúng phần đổi, HTML giống hệt
  thì 0 mutation. Đăng xuất/đổi tài khoản xóa đệm.
- Bỏ animation mờ khi chuyển tab; bỏ đóng băng chiều cao
  màn cũ khi chuyển tab.
- Sidebar một nhóm mở theo chuẩn đã chốt; `active` chuyển
  đúng nút, giữ nguyên nút menu và cuộn sidebar.
- Morph giữ `value/checked/selected` của ô nhập.
- PC/Mobile/Tablet dùng chung lõi render nên cùng hưởng;
  tab dưới/drawer Mobile morph theo khóa như sidebar.

## Kiểm chứng

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.43/
  harness.mjs` ALL PASS 16: trước 6 lần chuyển tab thay
  ~92 nút DOM, sau quay lại 6 nhóm màn Kho/Ship/Sale/
  Admin/HCNS/Kế toán 0 mutation khi dữ liệu không đổi;
  đổi 1 số Sale chỉ phần đó đổi, ô lọc giữ nguyên; panel
  Độ trễ Ship sống qua chuyển tab; sidebar active chuyển
  đúng một nút.
- `npm run check` + `npm run build`: xem báo cáo bản.
- Chưa push, chưa nghiệm thu máy thật.

## Nghiệm thu June (PC + Mobile + Tablet)

1. Bấm lần lượt các tab sidebar Kho/Ship/Sale/Admin/HCNS/
   Kế toán rồi quay lại tab cũ: hiện ngay dữ liệu cũ,
   không mờ/trắng/nhảy, số mới tự cập nhật đúng chỗ.
2. Cuộn giữa danh sách, đặt lọc/tìm kiếm, chuyển tab khác
   rồi quay lại: cuộn và lọc còn nguyên.
3. Sidebar: chỉ một nhóm mở, nút đang chọn sáng đúng một
   nút, vị trí cuộn sidebar không nhảy.
4. Mobile tab dưới + drawer, Tablet rail: chuyển tab
   không nháy, FAB quét Ship/Kho còn nguyên.
5. Đăng xuất đăng nhập tài khoản khác: không thấy dữ
   liệu tab của tài khoản trước.

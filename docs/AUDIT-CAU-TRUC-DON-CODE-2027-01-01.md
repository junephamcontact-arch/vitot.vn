# AUDIT CẤU TRÚC + DỌN CODE VITOT — 01/01/2027

June yêu cầu Anti kiểm tra cấu trúc/dọn không gian. Phiên này không có connector Antigravity khả dụng nên audit tương đương 3 tuyến frontend/backend/workspace, không secret/dữ liệu thật, không đụng Ship/Thu ngân/phiếu cân đóng gói.

## Đã dọn an toàn v6.010127.31
- check-source bổ sung 0484/0485/0099/0100 còn thiếu.
- Xóa 3 .gitkeep thừa, import/const/if(false) chết ở server.js root.

## Phát hiện chính
- Frontend: 557 file, toàn bộ 416 JS + 99 CSS vào bundle, không file mồ côi; app.js ~3.359KB thô/568KB Brotli. 7 cặp gần trùng bản trước ~264KB source, seed demo ~34KB, registry screens ~30KB: cần harness/June duyệt từng cặp, chưa xóa vội. Thư mục cay-luong-kin 642KB phần lớn code sống HRM/lương/cài đặt, cấm xóa cả thư mục.
- Backend: monolith strangler 2 tiến trình, app-cu 28.628 dòng, dispatch if 2.542 dòng/309 route, registry ROUTES/createHandlers chết runtime chỉ test dùng, 34 hàm chết ~389 dòng phần lớn Ship khóa. Sheet còn cầu khẩn cấp/tính năng thật, không xóa hàng loạt.
- Workspace: 269 thư mục kiem-tra-vitot-vn-* cũ 19–24/12/2026, 124MiB; đợt 1 xóa node_modules lọt + 449 ảnh kiểm tra thu hồi ~121,5MiB, cần June duyệt vì ảnh bằng chứng lịch sử. Docs 292 checklist cũ 642KB.

## Cần June chốt đợt sau
1. Dọn workspace đợt 1 hay 1+2, giữ nén harness/report hay xóa thẳng.
2. Gỡ 7 cặp trùng frontend từng cặp kèm harness; cặp Sale-Kho chờ mở vùng Kho/cân.
3. Registry route/migration surface backend; code chết Ship/phiếu cân tách riêng nghiệm thu máy thật.

## Đợt dọn an toàn June duyệt — v6.010127.32 (01/01/2027)
- Workspace: xóa 449 ảnh kiểm tra (86,28MiB) + node_modules lọt/symlink (35,26MiB) trong 269 thư mục `kiem-tra-vitot-vn-*` = thu hồi 121,53MiB; giữ 387 file harness/report 2,54MiB.
- Frontend: gỡ file trùng chết `0193-shopee.js` (34.640B, khỏi manifest + module.json), seed demo rút gọn 12 khối bị 0385 làm trống (~9,3KB source, giữ key rỗng đúng kiểu), registry runtime rút gọn 35.151B → 2.166B (metadata màn đầy đủ còn trong docs sinh tự động).
- Backend: gỡ registry ROUTES/createHandlers chết của 8 module ngoài vùng khóa (admin/hcns/sale/quantri/mkt/giamdoc/shopee/ketoan-th, ~43KB), gateway giữ kiểm tra trùng route cho 5 module khóa/cận khóa (kho/ship/thungan/ketoan/vandon, 114 route), gỡ routeOwner/dispatchHandlers chết, 6 hàm chết app-cu ngoài phiếu cân/đóng gói, 4 hàm domain chỉ còn test + import thừa. Kiểm kê dispatch trực tiếp 295 handler trước/sau giống hệt.
- Tổng source repo giảm ~127,6KB. Build/check đạt, harness chống tái phát dọn code.
- Còn chờ mở khóa/harness riêng: 6 cặp trùng frontend còn lại 236.125B (0140 listener trùng, 0188/0195 wrapper Ship sống, 0136+0137 Sale-Kho, 0115 phiếu cân), registry 5 module khóa/cận khóa 25,0KB, 27 hàm chết Ship 16,3KB, seed salePeople/vùng cấm.

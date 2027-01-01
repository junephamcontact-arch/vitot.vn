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

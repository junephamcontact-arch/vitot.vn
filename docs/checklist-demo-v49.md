# Checklist v1.201226.49 — Rà gốc 4 Neon, chống mất dữ liệu

## Nguyên nhân gốc tìm thấy
- Auto-migrate backend (Sale → Nhân viên) nạp Sheet → Neon bằng DELETE-nạp-lại không có cổng nguồn rỗng: tab Sheet vắng/rỗng/đọc lỗi từng tab vẫn nạp 0 dòng, xóa staff Neon thật rồi màn Nhân sự 0 người.
- Kho bền cổng/workflow đặt sẵn sàng trước khi giải mã hộp: giải mã lỗi thì lần lưu kế tiếp ghi hộp rỗng đè hộp thật.
- Lớp giao diện không làm sạch chuỗi env Neon (tiền tố tên biến, nháy bao) như backend: backend chạy mà màn Neon rỗng.
- Cổng env tạo mới mỗi lượt /api/data nên quét lại toàn bộ database/bảng mỗi lần mở màn; quét lỗi vứt luôn cache tốt; dataset khóa chính rỗng vẫn đệm 15 phút.
- Tài khoản Quản trị + vai trò Admin cờ admin=false bị cắt ACL/kết nối/ghi nhân sự.

## Đã sửa (gồm v48 thiết bị + xóa cập nhật ngay)
- Cổng chống xóa pgImportGuard cho Nhân viên (staff/nhật ký/đăng nhập/thông báo/chấm công), Cài đặt hệ thống và Sale (báo cáo/lịch/chương trình): nguồn 0 hoặc <50% đích (đích ≥10) thì hủy nạp, giữ Neon.
- Kho bền chỉ sẵn sàng sau giải mã thành công; lỗi giải mã khóa ghi bền, không ghi đè. Cổng env không còn kích hoạt lưu hộp bền.
- cleanDbUrl dùng chung mọi env Neon; backend trả rỗng/lỗi thì đọc thẳng Neon Nhân viên env gộp nhân sự.
- Cache cổng env (quét bảng sống qua các lượt), quét lỗi dùng cache cũ gắn stale, khóa chính rỗng không đệm, force chỉ Admin/Quản trị/HCNS.
- isAdminLike dùng chung ACL, kết nối, ghi nhân sự; sourceCounts db.* lấy totalRows.

## Kiểm thử local
- Mock Neon HTTP 4 nguồn, chuỗi env dính tiền tố/nháy: sourceCounts db.sale/kho/ship/nhanvien đều có dữ liệu, hr.people 23 người (21 seed + 2 Neon), quét bảng 4 lượt đầu rồi dùng lại cache.
- Tạo nhân sự ghi Neon mock 201, tải lại còn; xóa mềm đúng 1 dòng, dòng còn lại giữ nguyên.
- Trình duyệt PC 1440×900 + Mobile 390×844 màn Admin Nhân sự: hiện đủ người Neon, không 0 người, không tràn ngang, không lỗi console.
- `npm run build` + `npm run check` đạt 443 file, 13 bộ phận, 187 lượt màn.
- Báo cáo: `~/workspace/kiem-tra-vitot-vn-v49/report.json`, `browser.json`, ảnh PC/Mobile cùng thư mục.

## Nghiệm thu June
- [ ] Mở Nhân sự: đủ nhân sự cũ, không 0 người; tạo 1 nhân sự, tải lại còn, xóa mềm 1 dòng trùng chỉ mất đúng dòng đó.
- [ ] Cài đặt → Kết nối & đồng bộ → Kiểm tra 4 Neon: Sale/Kho/Ship/Nhân viên đều Kết nối thành công, ghi thử đạt.
- [ ] Sale/Kho/Ship mở màn bộ phận thấy dữ liệu Neon của mình.
- [ ] Nếu nhân sự thật đã bị auto-migrate xóa trước v49: báo ngay để khôi phục từ Sheet/lưu trữ, không tạo lại tay toàn bộ.

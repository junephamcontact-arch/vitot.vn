# Checklist v2.221226.57 — HCNS/Admin danh sách nhân viên đồng nhất Neon, nút thao tác theo quyền, delta đơn/phép/lịch/công/lương

Rà toàn bộ HCNS/Admin 23/12/2026. Chưa push. Giữ nguyên giao diện demo, không thêm menu/panel/màn song song.

## Nguyên nhân gốc

- Dataset `hr.people` (lớp ngoài) bỏ mất `employee_code`/`attendance_code`/`boPhan`/`active` khi map từ bảng `staff` Neon Nhân viên, nên bảng Nhân sự HCNS/Admin chỉ hiện tên, không mã; panel HRM (`/api/legacy/hrm`) hiện mã — hai danh sách lệch nhau.
- Trạng thái suy bằng regex `/nghỉ/` ở client: nhân viên "Nghỉ phép"/"Nghỉ đột xuất" bị coi Đã nghỉ, bị loại khỏi `staffList`/danh sách Sale/Ship/Kho, trong khi backend `staffStatusActive` coi vẫn Đang làm.
- Khóa bộ phận lệch ba nơi: client `ketoan-th`, backend `ketoanth`/`ketoannb`, bảng demo `KT_DEPT_LBL` thiếu Giám đốc/Kế toán tổng hợp/nội bộ → pill/filter trống, chip online lọc mất người, ứng viên cấp quyền lương thiếu.
- Lớp 0460 (v52) ghi đè `CUSTOM.ktAttendance`/`CUSTOM.ktWeek` sau khi HRM 0456 đã bọc panel: nút Giải trình chấm công, Xếp lịch, Khóa/Mở khóa lịch của HCNS/Admin biến mất. Lớp lương 0457/0458 bọc cộng dồn nên không mất, nhưng quyền ứng viên lệch khóa bộ phận.
- Admin/Giám đốc chỉ nạp `hr.people/attendance/schedule`, thiếu `hr.leave/contracts/payroll` nên đơn/phép/lương ở Admin đứng yên; dữ liệu HRM chỉ tải một lần lúc vào, delta `people` từ người khác không làm tươi panel đơn/phép/lịch/công/lương.

## Đã sửa

- `server.js`: `hr.people` mang `employeeCode`, `attendanceCode`, `boPhan`, `active` (Nghỉ phép/đột xuất = Đang làm, chỉ nghỉ việc/đã nghỉ/khóa/xóa = Đã nghỉ); `hr.attendance/leave/contracts/payroll/schedule` mang `employeeCode`; số active tổng hợp cùng một định nghĩa.
- Client 0394: `ktRoster`/`staffList` mang mã + bộ phận gốc + active từ Neon; lọc danh sách theo `active`, không regex nghỉ; `deptKey` nhận `ketoanth`/`ketoannb` → `ketoan-th`/`ketoan-nb`; bổ sung nhãn Giám đốc/Kế toán tổng hợp/nội bộ vào bảng demo; Admin/Giám đốc nạp thêm `hr.leave/contracts/payroll`; delta scope `people` làm tươi HRM (giãn tối thiểu 10 giây, xếp hàng một lượt, không kéo Neon dồn dập).
- Bảng Nhân sự HCNS/Admin hiện "mã · vai trò" dưới tên, tìm được theo mã, pill bộ phận không trống; `ktStatusOf` hiện Đã nghỉ đúng hồ sơ Neon.
- 0456 xuất panel HRM, 0460 ghép panel Giải trình dưới Chấm công toàn bộ và panel Lịch/ca (xếp lịch, khóa/mở khóa) dưới Lịch toàn bộ — nút hiện theo quyền HCNS/Admin (`canManage`/`canManageAll`), người thường vẫn chỉ thấy phần cá nhân. Lớp lương giữ nguyên nút theo vai trò, ứng viên cấp quyền gồm cả khóa `ketoan-th`/`ketoan-nb`.
- Online: chip lọc nhận alias `ketoanth`/`ketoannb` (nối tiếp v56 phiên thật + heartbeat).

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.57/harness.mjs`: **22 PASS, 0 FAIL** (mã/bộ phận/trạng thái, online alias, nút không bị ghi đè, quyền lương, delta, PC/Mobile cùng panel không nhánh ẩn nút).
- `npm run check`: đạt 541 file, registry 13 bộ phận. `npm run build`: đạt 13 bộ phận, 200 lượt màn, 85 CSS + 456 JS.
- Chưa push/deploy, chưa nghiệm thu máy thật/Neon thật.

## June nghiệm thu sau khi bản lên

1. HCNS → Nhân sự và Admin → Nhân sự: mỗi dòng hiện mã nhân viên · tên · bộ phận · trạng thái khớp Neon Nhân viên; tìm theo mã ra đúng người; người Nghỉ phép vẫn Đang làm, người Đã nghỉ hiện Đã nghỉ.
2. HCNS/Admin → Chấm công: thấy bảng toàn bộ + panel bất thường, bấm Giải trình được; Lịch toàn bộ: thấy lịch + form Xếp lịch/Khóa lịch (HCNS/Admin), tài khoản thường không thấy.
3. Lương: nút chốt công/tính/duyệt/thanh toán hiện đúng vai trò HCNS/Kế toán/Giám đốc/Admin; cấp quyền lương thấy đủ HCNS/Kế toán tổng hợp/nội bộ.
4. Hai máy: một máy duyệt đơn/cấp phép/xếp lịch/chấm công, máy HCNS/Admin còn lại cập nhật trong khoảng 10 giây không tải lại trang.

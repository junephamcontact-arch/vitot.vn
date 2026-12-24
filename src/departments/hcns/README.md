# HCNS — module pilot độc lập (chưa push/deploy Production)

Pilot tách module theo Architecture V1.2.2 / Giai đoạn 0, mẫu
Ship + pilot Shopee. Đặc tả HRM:
`workspace/goals/vitot-operations-admin-app/files/dac-ta-hrm-vitot-2026-12-23.md`.
Checkpoint rollback: v2.221226.120 (commit GitHub hiện hành) +
`workspace/tai-cau-truc-vitot/pilot-hcns/checkpoint-v120.sha256`.

## giao-dien/ — 26 file khai báo màn, mỗi màn một file
- Tổng quan `0166/0252` custom `ktHrHome`; Nhân sự `0167/0253`
  `ktStaff`; Chấm công `0168/0254` `ktAttendance` (+`0346` định
  nghĩa); Lịch `0169/0255` `ktWeek`; Nghỉ phép `0170/0256`
  `ktLeave` (+`0367`); Hợp đồng `0171/0257` `ktContract`
  (+`0364`); Lương `0172/0258` `ktSalary` (+`0347/0357`);
  Thông báo `0176/0262` `notifications`; Quy trình `0177/0263`
  `rules`; Tài khoản `0178/0264` `account`; `0361` nhân sự
  dữ liệu động.
Nội dung file + thứ tự nạp manifest giữ nguyên byte-for-byte
so v120; chỉ đổi thư mục `screens/` thành `giao-dien/`.

## chuc-nang/
Chưa di chuyển renderer ở pilot này: logic HRM hiện nằm
`src/app/data/0456–0459-hrm-dot-1..4.js` (dùng chung) và một
phần renderer trong thư mục 14 `quan-tri-mkt-shopee/` +
`src/app/events/`. Di chuyển là đợt riêng cần June duyệt vì
chạm lớp dùng chung/thư mục 14. Ánh xạ ở `module.json`.

## Ngoài phạm vi pilot — không chạm
- 12 module còn lại, thư mục 14, lớp `src/app/data|events`.
- API/backend dùng chung (`backend/app-cu/server.js` HRM/lương/
  chấm công), database Neon Nhân viên, khóa `hr.*`.
- Giao diện, route, quyền, custom key, logic chấm công hiện
  hành: giữ nguyên tuyệt đối.

## Điều kiện trước deploy
June duyệt pilot; Render primary duy nhất (Railway bỏ
24/12/2026). Chưa push, chưa deploy Production.

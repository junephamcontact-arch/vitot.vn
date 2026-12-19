# Checklist v1.201226.41 — Truy vết 4 Neon, Nhân sự hết 0

## Nguyên nhân gốc
- Tài khoản June: bộ phận Quản trị & Tối ưu + cờ Admin. ACL `/api/data`
  theo bộ phận và `mergeLegacyStaff` chỉ chạy cho hcns/admin/giamdoc
  nên nhân sự cũ không gộp cho Quản trị/Admin-flag → Nhân sự 0.
- HCNS có thể bị backend cũ 403 `settings-staff` dù được xem Nhân sự
  ở giao diện mới.
- Cổng Neon Admin lưu trùng chuỗi env nhưng tên/mục đích lệch chặn mất
  env 4 Neon đúng phân loại Sale/Kho/Ship/Nhân viên.
- Neon HTTP SQL lỗi endpoint/pooler không có đường pg trực tiếp như
  backend cũ.

## Đã sửa
- Cờ admin/director thắng ACL bộ phận; Quản trị gộp nhân sự cũ.
- `/api/staff` lỗi/rỗng → đọc thẳng Neon Nhân viên env, chỉ boolean PIN.
- Env 4 Neon authoritative: bỏ cổng lưu trùng chuỗi, giữ nhãn đúng bộ phận.
- Neon HTTP lỗi → fallback pg Pool trực tiếp.
- `/api/data` trả `sourceCounts` db.sale/db.kho/db.ship/db.nhanvien/hr.people
  và từng source có `datasetCounts` để kiểm số bản ghi, không lộ secret/PIN.
- Client Admin/HCNS/Quản trị xin đủ db.* + hr.*; Sale/Kho/Ship xin db bộ phận.

## Nghiệm thu sau deploy
- [ ] June (Quản trị/Admin) mở Nhân sự: đủ người cũ, PIN/Key trạng thái.
- [ ] HCNS Nhân sự đủ người; Admin đủ người.
- [ ] Sale thấy báo cáo/chương trình Neon Sale; Kho thấy phiếu/tồn Neon Kho;
      Ship thấy đơn/claim Neon Ship.
- [ ] `/api/data` sourceCounts 4 nguồn > 0 khi bảng có dữ liệu.

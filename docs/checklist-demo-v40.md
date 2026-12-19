# Checklist v1.201226.40 — Nhân sự hiện đủ dữ liệu cũ

- Nguyên nhân v39 Nhân sự 0 người: màn chỉ đọc `hr.people` từ cổng Neon;
  nhân sự cũ chuẩn của backend cũ có thể đang ở Neon Nhân viên hoặc cầu
  tạm Sheets theo công tắc nguồn, không trùng nguồn cổng đang quét.
  Thêm nữa bảng `staff` cũ chỉ có cột `pin` gốc, không có `pin_status`,
  nên trạng thái PIN/Key POS luôn rỗng thành Chưa đặt/Chưa cài.
- Server gộp `/api/staff` của backend cũ vào `hr.people` cho
  Admin/HCNS/Giám đốc: đủ họ tên, bộ phận, vai trò, SĐT, trạng thái
  Đang làm/Nghỉ việc, `pinStatus`, Key POS Đã cài/Chưa cài.
  Chỉ lấy trạng thái, không lấy giá trị PIN/Key, không trả `keyHint`.
  Hồ sơ phụ từ Neon (ngày sinh, địa chỉ, Gmail, hợp đồng...) giữ nguyên.
- Neon `staff`: chỉ SELECT boolean có/không của PIN/Key POS
  (`pin_set`/`key_set`), không SELECT giá trị nhạy cảm.
- Client dự phòng đọc `db.nhanvien.rowsByTable.staff` khi `hr.people`
  rỗng; Admin/HCNS/Giám đốc nhân sự 0 thì không đệm 15 phút, thử lại
  sau 30 giây.
- Kiểm thử mock backend cũ: Admin + HCNS đều nhận 3 người
  (2 Đang làm, 1 Nghỉ việc), PIN/Key đúng từng dòng, không lộ keyHint.
  Báo cáo: `~/workspace/kiem-tra-vitot-vn-v40/report.json`.
- `npm run build` đạt 13 bộ phận/187 lượt màn; `npm run check` đạt 443 file.
- Chưa đẩy GitHub/deploy. Sau deploy June mở Admin/HCNS → Nhân sự
  nghiệm thu số người thật; số thật chỉ xác nhận được trên live có env.

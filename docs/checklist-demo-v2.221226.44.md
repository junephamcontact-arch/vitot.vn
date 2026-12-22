# Checklist v2.221226.44 — Bộ phận nào Neon đó, chặn tải lại toàn bộ

## June chốt

- Sale chỉ Neon Sale, Kho/phiếu cân/tồn chỉ Neon Kho,
  Ship/COD chỉ Neon Ship, HCNS/lịch/chấm công chỉ Neon
  Nhân viên. Admin tổng hợp qua đệm máy chủ/delta, không
  kéo chéo toàn bảng. Chặn tải lại toàn bộ.

## Nguyên nhân gốc (audit frontend + backend v43)

- Khóa HR chung nằm allow-list mọi cổng Neon: màn Sale
  xin lịch/chấm công vẫn quét/chạm cổng Kho/Ship.
- Frontend cộng hr.* cho mọi bộ phận; HCNS/Admin/Giám đốc/
  Quản trị nạp cả db.sale/kho/ship/nhanvien ngay khi vào.
- Không truyền keys = tải mọi khóa 4 Neon; db.tables đếm
  mọi bảng mỗi lượt; delta scope tải lại nguyên dataset +
  workflow; đổi bộ phận không đệm theo bộ phận.
- dbQuery hint lệch bảng không bị chặn; Admin customers
  kéo toàn pos_received_orders không đệm; Sale nạp lại
  kéo chéo error_catalog (Nhân viên) mỗi lượt.
- Fallback DATABASE_URL chung cho kho kết nối.

## Đã sửa

- Server: canonicalNeonKeys — Sale/Kho/Ship chỉ db của
  mình, hr.* chỉ Neon Nhân viên; collectDatasets chỉ gọi
  cổng đúng bộ phận có khóa được xin, cổng không rõ bộ
  phận không cấp dữ liệu; không keys = summary Admin,
  bỏ db.tables; delta have/sig: dataset không đổi trả
  unchanged, không gửi lại rows; bỏ fallback Neon chung.
- Backend: dbQuery chặn hint chéo bảng đích danh
  (DB4_CROSS_DEPT); Admin customers cửa sổ 3 tháng +
  đệm 5 phút; error_catalog đệm 15 phút phía Sale.
- Frontend: keysForDept cứng theo bộ phận (Admin/Giám
  đốc/Quản trị chỉ summary + hr, HCNS chỉ Nhân viên);
  đệm theo bộ phận — chuyển tab quay lại hiện đệm, chặn
  full reload khi đã có đệm (force tay mới qua); gửi
  have=sig, unchanged không áp/vẽ lại; scope people/
  attendance/schedule/cod không kéo workflow toàn bộ;
  scope lạ/kết nối/pageshow không tải toàn bộ.
- Kho/Ship thao tác ngay giữ nguyên: giữ/hủy/xác nhận
  ghi POS đúng bản ghi, cân delta rev như cũ.

## Kiểm chứng

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.44/
  harness.mjs` 23 PASS: kéo chéo từng bộ phận = 0
  (ngoài lịch/chấm công của mình từ Neon Nhân viên).
- `npm run check` + `npm run build`: xem báo cáo bản.
- Chưa push, chưa nghiệm thu máy thật/panel thật.

## Nghiệm thu June

1. Sale/Kho/Ship/HCNS đăng nhập, chuyển tab qua lại:
   hiện đệm ngay không nháy/trắng, số mới cập nhật đúng chỗ.
2. Admin vào tổng quan: không chờ nạp 4 Neon; mở màn
   Kho/Ship/Sale số vẫn đủ qua delta/scope.
3. Panel truyền sau 1 giờ: từng Neon chỉ tăng theo bộ
   phận mình; Kho/Ship giữ/hủy/xác nhận/cân ngay như cũ.

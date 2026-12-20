# CHECKLIST v2.201226.36 — XUNG ĐỘT ktRoster TỰ HỢP NHẤT (LOCAL, CHƯA ĐẨY)

Ngày: 20/12/2026. June chưa nghiệm thu máy thật.

## Lỗi June chụp
Toast: "Chưa lưu được: Dữ liệu ktRoster đã có bản mới hơn trên máy chủ."

## Nguyên nhân gốc
- `ktRoster` nằm trong snapshot riêng theo bộ phận+màn
  (`dept:screen:state`), version riêng từng màn. Sửa nhân sự ở
  màn khác màn từng lưu trước (hoặc người khác vừa lưu) là
  `baseVersion` cũ, máy chủ từ chối đúng luật chống ghi đè v35.
- Client cũ khi bị từ chối hoàn `state.ktRoster` về bản máy chủ
  và báo lỗi: sửa vừa bấm mất, June phải sửa lại.

## Đã sửa (0394)
- Hợp nhất 3 chiều base/local/server cho mọi khóa shared/private
  bị từ chối vì bản mới hơn, rồi tự gửi lại tối đa 3 lượt với
  version mới; không hiện toast xung đột nếu hợp nhất lưu được.
- Mảng nhân sự khớp theo sourceId/legacyId/id, dự phòng
  tên+bộ phận+vai trò; hợp nhất từng trường: trường chỉ một phía
  sửa giữ phía đó, cả hai sửa cùng trường giữ sửa vừa bấm,
  người thêm mới hai phía gộp đủ không trùng.
- Xóa một phía mà phía kia đã sửa dòng đó: giữ dòng đã sửa
  (không mất dữ liệu); phía kia chưa sửa: xóa thật.
- Lỗi cứng khác (quyền, lịch khóa, quá lớn) vẫn báo rõ như cũ.

## Kiểm chứng local
- Stub hợp nhất 4/4 đạt: sửa SĐT Phạm Nhật + server sửa vai trò
  người khác + thêm người mới gộp đủ; xóa gặp sửa giữ dòng;
  xóa gặp chưa sửa xóa thật; cùng trường local thắng, trường
  khác của server giữ nguyên.
  Report: `~/workspace/kiem-tra-vitot-vn-v2.201226.36/report.json`.
- `npm run check`: đạt 509 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 71 CSS + 437 JS, dist v36.

## Bổ sung: notifUnread + rà mọi khóa xung đột
- `notifUnread` là số dẫn xuất từ thông báo Neon nhưng vẫn nằm
  trong snapshot riêng nên tự xung đột version. Đã gỡ khỏi
  SNAP_KEYS cùng khóa dẫn xuất/UI `adminNotifs`,
  `myAttendanceHistory`, `ktOpen`, `dispatchSelected`; nạp lại
  tự tính từ nguồn thật, snapshot cũ còn các khóa này cũng
  không áp lại.
- Rà mọi khóa shared/private còn lại: hợp nhất 3 chiều áp cho
  mảng đối tượng (ktRoster, donTu...), map ô lịch/COD
  (calModes, codPaid... kể cả rejected từng ô), object và số.
- Toast lỗi lưu không còn hiện tên khóa/version/máy chủ cho
  nhân viên: chỉ "Chưa lưu được, đã báo Admin." (lịch khóa giữ
  câu rõ việc). Xung đột hợp nhất được thì lặng hoàn toàn.

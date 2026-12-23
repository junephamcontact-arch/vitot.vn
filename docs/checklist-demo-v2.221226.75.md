# Checklist v2.221226.75 — Tab Đơn của tôi chuyển ngay, boot hồ Ship Admin

Test v74: Đơn của tôi (7) bấm không chuyển, tải lại về 0, chỉ bấm
Chờ chuyển mới nạp 7/0/5; Vận đơn hồ 5 đã khớp. Sửa local, chưa push.

## Nguyên nhân gốc

- Lớp giữ màn cũ 0437: render lượt bấm tab xong,
  `restoreIfPossible()` chạy sau orig render khi data chưa ready,
  khôi phục ảnh cũ và ghi đè `state.shipTab` về tab của ảnh cũ.
  Bấm Đơn của tôi trông không chuyển; bấm Chờ chuyển (đúng tab
  ảnh cũ / sau data-ready) mới thấy số nạp.
- `apply()` hồ Ship chỉ vẽ khi chữ ký đổi: lượt apply đầu bị ảnh
  màn cũ nuốt render nhưng chữ ký đã cập nhật, lượt sau sig không
  đổi nên không vẽ lại, DOM kẹt 0 sau tải lại.
- Boot route `don-ship-admin` chỉ dựa boot interval 1 giây;
  dataset Admin không gồm `db.ship`, không có mốc data-ready/
  authed nạp hồ tường minh.

## Đã sửa

- [ ] Bấm tab/điều hướng nhả ảnh cũ + cấm khôi phục ảnh cũ cho
      màn đó trong phiên; lượt vẽ `opts.user` cùng màn không bị
      ảnh cũ nuốt. Đổi tài khoản/đăng xuất xóa cấm khôi phục.
- [ ] Handler tab 0415 gọi `vitotReleaseKeptScreen(true)`, vẽ ép
      ngay, nạp xong vẽ lại đúng tab vừa bấm.
- [ ] `apply()` đang ở màn Ship luôn vẽ lại (HTML giống hệt bị
      lõi render bỏ qua, không nháy thêm).
- [ ] Boot: `vitot:data-ready` + `vitotWhenAuthed` ở màn Ship
      nạp hồ ngay một lượt, không tăng polling (load tự gộp
      busy/cổng nhịp).
- [ ] Counts một nguồn giữ nguyên: mine/dong/cho từ
      `state.orders`; Vận đơn hồ khớp như v74.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.75/harness.mjs`.
- `npm run check` + `npm run build`: xem báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

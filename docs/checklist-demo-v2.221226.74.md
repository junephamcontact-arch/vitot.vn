# Checklist v2.221226.74 — Tab Ship Admin chuyển ngay, một nguồn số

Test thật Admin: Đơn của tôi (6) bấm không rời Chờ chuyển, thẻ/tab
số lệch, Vận đơn hồ 0 trong khi 252579/252578 chờ. Sửa local,
chưa push.

## Nguyên nhân gốc

- Handler tab ở 0415 đăng kí capture trước lớp giữ màn cũ 0437;
  renderScreen lượt bấm bị ảnh màn cũ nuốt, lượt nhả ảnh vẽ theo
  state/đệm chưa đồng bộ nên tab trông không chuyển.
- Ảnh màn cũ không lưu `shipTab`: DOM hiện Chờ chuyển trong khi
  state có thể là Đơn của tôi, số thẻ/tab lệch nguồn.
- `shipScreen()` thiếu hub Admin `vh-van-don`/`vh-ship`/
  `tong-quan-dvvc`: Admin vào Vận đơn không nạp hồ, hồ 0 dù
  Chờ chuyển có 252579/252578.
- Cổng nhịp poll chặn nạp lại khi `state.orders` rỗng.
- Morph khớp nút tab/list/thẻ Ship theo vị trí, giữ active cũ.

## Một nguồn

- [ ] Bấm Đơn của tôi: set tab, nhả ảnh cũ tường minh, ép vẽ ngay
      từ `state.orders`; nạp nền chỉ bổ sung.
- [ ] Ảnh màn cũ lưu/khôi phục cùng `shipTab` với DOM.
- [ ] Hub Admin Vận đơn/Ship nạp cùng hồ Ship; KPI/tab/Vận đơn
      đếm từ `state.orders` sau một lượt apply (mine/dong/cho/sent).
- [ ] State rỗng không bị cổng nhịp chặn nạp lại.
- [ ] Morph khóa theo `data-ship-tab`/`data-ship-list`/
      `data-ship-code`; active tab không giữ ở nút cũ.
- [ ] Payload rỗng/counts lệch vẫn giữ số cũ như v73.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.74/harness.mjs`.
- `npm run check` + `npm run build`: xem báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

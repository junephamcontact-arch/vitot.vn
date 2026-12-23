# Checklist v2.221226.73 — Một nguồn số Ship/Vận đơn

Test thật Admin 23/12/2026: Đơn của tôi 6, Chờ chuyển hàng 2
(252579/252578), bấm Đơn của tôi không chuyển tab, tải lại số về
0/danh sách trống; Vận đơn hồ 0 không khớp Chờ chuyển 2. Sửa local,
chưa push.

## Nguyên nhân gốc

- Ảnh màn cũ hiện số 6/2 trong khi `state.orders` chưa nạp; bấm tab
  nhả ảnh cũ rồi vẽ từ state rỗng nên tưởng tab không chuyển.
- Vào Đơn Ship/Điều phối bằng sidebar (`data-go`) không nạp hồ;
  chỉ bottom nav (`data-screen`) mới nạp, Admin/Vận đơn thấy hồ 0.
- Payload rỗng lượt thứ hai ghi đè `lastGood`/cache dù diag máy chủ
  còn mã đơn; counts máy chủ lệch danh sách vẫn được áp.
- `/api/vandon/pool` lọc riêng (chỉ claim), khác luật hồ Ship
  (mã 6 số, ghi chú nội bộ, kết quả, `shipFlowOf`).

## Một nguồn

- [ ] Tab/KPI/Điều phối cùng đếm từ `state.orders` sau một lượt apply.
- [ ] Bấm Đơn của tôi/Đang đóng/Chờ chuyển đổi tab + vẽ ngay từ đệm,
      nạp nền bổ sung, không chờ SSE/poll.
- [ ] Sidebar/drawer/bottom nav vào Đơn Ship/Điều phối đều nạp hồ.
- [ ] Cache hồ khôi phục vào `state.orders` trước cổng nhịp poll.
- [ ] Counts lệch danh sách: không áp, tải đầy đủ lại.
- [ ] Payload rỗng chỉ chấp nhận khi complete, không stale, diag
      chứng minh POS 8/9/2 + claim rỗng; diag còn 252579/252578 mà
      list rỗng thì giữ số cũ.
- [ ] Vận đơn pool cùng luật hồ chung Ship, trả counts + diag mã đơn.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.73/harness.mjs`:
  Admin mine 6, waiting 252579/252578, payload rỗng/mismatch không
  xóa số, bấm tab chuyển ngay.
- `npm run check` + `npm run build`: xem báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

# Checklist v2.221226.76 — Ship một state một render

Test v75 vẫn: Đơn của tôi bấm không chuyển, tải lại về 0,
Vận đơn lệch số. Sửa local, chưa push.

## Nguyên nhân gốc

- Ba lớp cùng giữ/hoãn DOM Ship: ảnh màn cũ 0437, đệm DOM lõi
  0086 (kèm bỏ qua HTML giống hệt), chống nháy 0440 gộp/hoãn
  render. State đã đổi nhưng DOM cũ vẫn quyết định tab/số/list.
- Handler tab trùng ở 0140 + 0224 + 0415; render lượt bấm có thể
  bị lớp sau ghi đè/hoãn.
- Boot hồ phụ thuộc mốc data-ready/authed/route và cổng nhịp;
  vào màn không luôn vẽ lại từ state.orders đang có.
- SNAP Ship bị pos.today/Neon ghi đè, lệch tab/KPI/Vận đơn.

## Đã sửa

- [ ] Gỡ hẳn ảnh màn 0437 cho mọi màn Ship/Vận đơn: không chụp,
      không khôi phục, không giữ render; xóa ảnh Ship đã lưu
      từ bản cũ. Màn khác giữ nguyên cơ chế.
- [ ] Lõi 0086 không stash/take đệm DOM màn Ship/Vận đơn và
      không bỏ qua render vì HTML giống hệt.
- [ ] Chống nháy 0440 không gộp/hoãn render Ship/Vận đơn.
- [ ] Một handler tab duy nhất ở 0415: đổi state.shipTab, vẽ
      trực tiếp ngay, chặn handler trùng; nạp nền bổ sung rồi
      vẽ lại đúng tab. Bỏ handler tab ở 0140/0224.
- [ ] Boot một cổng `bootShipPool`: route trực tiếp/tải lại/
      đăng nhập/data-ready/điều hướng đều khôi phục cache hồ
      vào state.orders, vẽ ngay và nạp hồ tươi một lượt gộp.
- [ ] SNAP dangDong/choChuyen/daGui/shipMine chỉ sync từ
      state.orders; pos.today/Neon không ghi đè. Số demo ban đầu
      daGui về 0, không hiện số giả trước khi hồ nạp.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.76/harness.mjs`.
- `npm run check` + `npm run build`: xem báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

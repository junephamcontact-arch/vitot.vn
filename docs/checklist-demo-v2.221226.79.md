# Checklist v2.221226.79 — Một đường hồ Ship/Vận đơn, POS 6/7 rời mọi luồng

June báo 23/12/2026: 252587 đã hủy trên POS nhưng app còn Đơn
của tôi/Chụp ảnh; POS Chờ chuyển 21 đơn app không đọc đủ.
Sửa local, chưa push.

## Sơ đồ một đường duy nhất

```text
POS (8 Đang đóng / 9 Chờ chuyển / 2 Đã gửi / 6 Đã hủy / 7 Đã xóa)
  -> hợp key 5 Ship nhà CHỈ ĐỌC (key nào thấy mã thì đọc mã đó;
     không key Admin/chung, không ghi bằng key Ship khác)
  -> snapshot trạng thái trường tối thiểu + thẻ đệm hồ
     + đọc bù đúng mã còn thiếu
  -> shipPoolClassify79 phân loại MỘT LẦN
       |- Vận đơn/Admin: assignable đủ 8/9 chưa claim để gán
       |    (kể cả ghi chú thường/đối tác) + blocked kèm lý do
       |- Hồ chung Ship: chỉ 8/9 chưa claim, ghi chú nội bộ rỗng
       |- Hố chờ / Đơn của tôi: đúng Ship đang giữ
       `- POS 6/7: rời cả ba, dọn claim, không Chụp ảnh/xác nhận
```

## Chồng chéo đã bỏ

- Gộp thẻ reader + viewer (hai danh sách thẻ chồng nhau): bỏ.
  Một danh sách thẻ key đọc hồ; mã key này mù lộ qua snapshot
  hợp key và đọc bù đúng mã.
- Đệm MCP chồng đệm hồ: bỏ đệm MCP ở đường hồ, đệm hồ là lớp
  duy nhất.
- Lọc ghi chú/claim/đối tác ở nhiều endpoint + client lọc lại:
  gom vào `shipPoolClassify79`; client chỉ nhận kết quả
  common/assignable/dispatchOnly/hiddenReason.
- Lọc sàn ở tầng thẻ làm Vận đơn không biết lý do: bỏ; classify
  trả lý do marketplace/non-6-digit/external-note/outcome.
- Lớp còn giữ có lý do: đệm hồ incremental (tiết kiệm POS),
  delta client (tiết kiệm truyền), note-owner repair (dựng claim
  từ dòng Ship POS), outcome tombstone (kết quả app đã ghi).
  POS 6/7 thắng tất cả các lớp này.

## Nguyên nhân gốc 21 đơn / 252587

- Key Ship thường mù đơn partner rỗng; một key đọc hồ mù là
  Vận đơn mất đơn. Snapshot nay hợp tầm nhìn 5 key Ship.
- Phân trang dừng ở trang đầu khi POS cap dưới 100 dòng/trang:
  21 đơn cap 20 mất đơn thứ 21. Nay lật theo total_entries/cỡ
  trang thật.
- Đơn ghi chú thường bị ẩn hồ chung đúng luật nhưng cũng vắng
  khỏi Điều phối: nay dispatch-only cho Vận đơn gán, Ship không
  thấy ở 2 tab chung.
- Cache incremental chỉ gộp đơn còn 8/9/2 nên đơn hủy 6/7 còn
  thẻ cũ; claim thiếu thẻ đọc trực tiếp thấy 6/7 vẫn dựng mine.
  Nay snapshot kéo tombstone 6/7, claim/hồ/nút loại ngay, sổ
  đối soát ghi ended_at/pos_status.

## Nghiệm thu

- [ ] POS Chờ chuyển 21: Vận đơn rawWaiting=21; assignable +
      blocked + claimed đối chiếu đủ 21; hồ chung chỉ không
      ghi chú.
- [ ] Gán đơn ghi chú thường vào hố chờ được; Ship khác không
      thấy 2 tab chung; đúng Ship thấy Đơn của tôi + Chụp ảnh.
- [ ] 252587 POS 6: rời Đơn của tôi/hồ chung/Điều phối, không
      Chụp ảnh/xác nhận, toast đã hủy, claim đã dọn.
- [ ] POS 8/9/2 hố chờ/reserve chưa chụp chỉ Chụp ảnh; POS 2
      đã chụp mở 4 nút; POS 6/7 chụp/xác nhận trả
      POS_CANCELED_DELETED, client loại thẻ, không retry.
- [ ] Ghi POS vẫn key riêng Ship đang giữ; hợp key chỉ đọc.

## Đường truyền

- Snapshot hợp key: tối đa 2 list trường tối thiểu/key Ship dùng
  được mỗi lượt hết đệm (TTL thích ứng, single-flight,
  incremental, terminal cửa sổ 10 phút). Ước tính thô: 5 key x
  2 list x ~1-3KB = 10-30KB/lượt máy chủ-POS, không qua Neon;
  đệm 4-30 giây nên không nhân theo số người xem. Đánh đổi:
  thêm lượt POS để không mất đơn; Neon không tăng.
- Đọc bù chỉ mã snapshot thấy mà thẻ thiếu, lô 5, đệm 15 giây.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.79/harness.mjs`:
  29 PASS (21 đơn mô phỏng, phân trang cap 20, POS 8/9/2/6/7).
- `npm run check` + `npm run build`: xem báo cáo.
- Chưa push/deploy, chưa nghiệm thu máy thật/đơn thật.

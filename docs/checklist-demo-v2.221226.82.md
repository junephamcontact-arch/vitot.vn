# Checklist v2.221226.82 — Hiển thị đủ đơn Chờ chuyển hàng

- POS thật lúc truy 23/12/2026: Đang đóng hàng 0; Chờ chuyển hàng 7 đơn 252650, 252647, 252645, 252642, 252641, 252638, 252622 — ghi chú nội bộ rỗng, chưa đối tác. App hồ chung/Vận đơn phải hiện đủ 7 (trừ đơn vừa có claim/ghi chú sau mốc truy).
- Gốc mất đơn: snapshot hợp key đối chiếu đầy đủ kéo cả Đã gửi hàng (2.706 đơn, tối đa 50 trang/key) nên vượt 8 giây chờ ở handler, snapshot bị bỏ, mã Chờ chuyển key đọc hồ mù không được bù.
- v82: đối chiếu đầy đủ chỉ Đang đóng/Chờ chuyển; Đã gửi chỉ kéo cửa sổ incremental để loại đơn vừa rời hồ; claim Đã gửi đọc trực tiếp đúng mã.
- Snapshot mang ghi chú/đối tác thật: thẻ snapshot ghi chú rỗng đã biết vào hồ chung Ship + Vận đơn gán được; ghi chú thường dispatch-only; book/ship ngoài blocked kèm lý do; POS hủy/xóa rời mọi luồng.
- Nghiệm thu máy thật: Ship Chờ chuyển và Vận đơn chưa gán/hồ chung đối chiếu đủ mã POS; tìm từng mã ở Điều phối/Giám sát đều ra.

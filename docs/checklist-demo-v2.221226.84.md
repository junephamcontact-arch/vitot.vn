# Checklist v2.221226.84 — Đọc đủ đơn 8/9 khi key Ship mù đơn chưa đối tác

- Gốc: hợp list key 5 Ship vẫn mù đơn chưa đối tác (252645/252641 POS 9 ghi chú rỗng, 252647 POS 9 mất so v82) nên snapshot không có mã để bù thẻ; hồ 4 khớp nhau nhưng thiếu so POS.
- Đọc bù dải mã: quét 240 mã gần nhất quanh mã lớn nhất đã thấy, đọc trực tiếp đúng mã trường tối thiểu bằng key Ship chỉ-đọc, không key Admin/chung; đệm 8/9 60 giây, trạng thái khác 10 phút, không thấy 2 phút.
- Diag từng key: mã Đang đóng/Chờ chuyển từng key thấy, total_entries, gap; coverage/probe trong poolDiag hồ Ship + Vận đơn.
- Key chưa đủ quyền (gap/key lỗi/list hụt): coverage.complete=false + cảnh báo Admin kiểm tra quyền Key POS 5 Ship, không im lặng báo đủ.
- 252645/252641 ghi chú rỗng: hồ chung Ship + Vận đơn gán/tìm được. 252647 ghi chú thường: Vận đơn gán được, Ship không thấy hồ chung. 252642 đối tác ngoài: Vận đơn thấy kèm lý do.
- Đường truyền: đệm nguội tối đa ~240 lượt get nhỏ một lần, ổn định ~24 lượt/phút máy chủ–POS, không qua Neon, không nhân theo người xem.
- Nghiệm thu máy thật: tìm 252645/252641/252647/252642 ở Vận đơn đều ra; hồ chung khớp POS 9 ghi chú rỗng chưa claim.

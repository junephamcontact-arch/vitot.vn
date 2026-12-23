# Checklist v2.221226.83 — Vận đơn thấy/tìm đủ đơn 8/9

- POS thật 23/12/2026: 252642 Chờ chuyển hàng, ghi chú nội bộ "báo ck", đối tác SHIP NỘI THÀNH; 252645/252641 Chờ chuyển hàng, ghi chú rỗng, chưa đối tác.
- 252642: ẩn hồ chung Ship (có ghi chú), Vận đơn thấy/tìm được kèm lý do đã có đối tác ngoài, không tính chưa gán Ship nhà.
- 252645/252641: ghi chú rỗng chưa claim phải ở hồ chung Ship + Vận đơn gán/tìm được; kết quả cũ/tombstone trên máy Admin không làm tìm ra 0.
- Snapshot hợp key cập nhật ghi chú/đối tác lên thẻ cũ kể cả cùng mốc updated_at; hồ chung chỉ đơn không ghi chú, chưa claim.
- Nghiệm thu máy thật: Vận đơn chưa gán/hồ chung khớp danh sách mã; tìm 252642/252645/252641 đều ra đúng lý do/trạng thái.

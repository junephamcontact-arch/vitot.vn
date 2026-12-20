# Checklist v2.201226.4 — Ship xác nhận không cần ảnh bằng chứng (local, chưa đẩy)

Ngày 20/12/2026. June chưa nghiệm thu máy thật.

- June: Ship hiển thị nút kết quả là đủ điều kiện xác nhận.
- Bỏ chặn ảnh bằng chứng với đơn giữ bằng nút Giữ đơn ở cả
  Đã nhận, Hủy, Hoàn, Hoàn 1 phần và ghi bù ngoại tuyến.
- Giữ chốt trạng thái POS: chỉ Đã gửi hàng (2) mới hiện/ghi kết quả;
  kết quả vẫn ghi POS thật và đọc lại kiểm chứng (v2.201226.3).
- Thẻ Ship ở Đang đóng hàng/Chờ chuyển hàng chỉ hiện
  "Chờ Đã gửi hàng", không còn nút chụp ảnh bằng chứng.
- proofRequired luôn false; nhãn sổ Ship "Giữ đơn".

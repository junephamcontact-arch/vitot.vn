# Checklist v2.201226.5 — Ship 2 hình thức xác nhận POS (local, chưa đẩy)

Ngày 20/12/2026. June chưa nghiệm thu máy thật.

- Quét trực tiếp đơn **Chờ chuyển hàng (9)**: vào Đơn của tôi và mở ngay
  4 nút Đã nhận/Hủy/Hoàn/Hoàn 1 phần, không cần ảnh.
- Nhấn **Giữ đơn**: vào Đơn của tôi, chỉ hiện **Chụp ảnh**; ảnh nén nhanh,
  gửi nhị phân, lưu Drive + Neon Ship xong mới mở 4 nút.
- Giữ đơn ở Đang đóng hàng (8): chờ đóng hàng xong mới chụp ảnh xác nhận.
- Quét lại đơn đã Giữ đơn chưa ảnh không lách được yêu cầu ảnh.
- Backend chặn confirm/outcome/ghi bù nếu Giữ đơn chưa ảnh
  (`PROOF_REQUIRED`); đủ điều kiện thì ghi thẳng POS từ
  Chờ chuyển hàng (9) hoặc Đã gửi hàng (2) sang 3/6/5/15 và đọc lại kiểm chứng.
- Hủy/Hoàn/Hoàn 1 phần vẫn bắt lý do; một đơn một kết quả giữ nguyên.

# Checklist v2.221226.86 — Đặc tả luồng Ship/Vận đơn June 20:49 23/12/2026

- Ship bỏ 2 tab Đang đóng hàng/Chờ chuyển hàng; chỉ Đơn của tôi + Đơn chờ lấy. Đơn chờ lấy kéo hồ chung POS 8 Đang đóng hàng + POS 9 Chờ chuyển hàng (vẫn chỉ đơn không ghi chú nội bộ hiện hồ chung theo chốt trước), giữ/quét đưa về Đơn của tôi.
- Đơn của tôi luôn hiện 4 nút Đã nhận/Hủy/Hoàn/Hoàn 1 phần; chưa chụp thêm nút Chụp ảnh. Chỉ POS Đã gửi hàng + đã chụp/quét mới xác nhận được; chưa Đã gửi hàng bấm nút báo "Liên hệ Kho chuyển trạng thái để xác nhận."
- Ảnh Ship lưu IndexedDB trên máy Ship, giữ 3 ngày, tự dọn quá hạn: lưu bản gốc + đọc lại kiểm chứng trước, nén thay bản nhẹ ở nền (nén lỗi vẫn giữ bản gốc). Badge tách "chưa lưu xong trên máy" khỏi "đã lưu trên máy · chưa ghi POS".
- Vận đơn gán vào thẳng hố Ship (Đơn của tôi đúng Ship, Ship khác không thấy Đơn chờ lấy), thông báo nêu tên người đã gán, thẻ hiện Người gán; assigned_by lưu bền ở claim + sổ lịch sử để Vận đơn đối soát. Gán lại cùng đơn không báo trùng.
- Giữ/chụp ghi tên Ship vào ghi chú POS bằng Key POS riêng; hủy giữ ghi đè "Hủy giữ lúc HH:mm" (nhận cả dòng "Đã hủy giữ" cũ để đơn cũ quay hồ).
- Admin/Vận đơn gỡ đơn Ship qua unclaim như cũ; Ship bị gỡ/đổi nhận thông báo nêu tên người gỡ.
- Kiểm chứng local: harness v86; npm run check; npm run build. Chưa nghiệm thu máy thật/đơn thật.

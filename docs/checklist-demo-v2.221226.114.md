# Checklist v2.221226.114 — Ship giữ/quét không bị nhả lại

- [ ] Ship giữ/quét ghi thông tin Ship lên POS bằng Key POS chung June đã cấu hình trước; key riêng cũ chỉ dự phòng khi key chung không lưu.
- [ ] Key ghi trước không lưu/không quyền thì key dự phòng ghi tiếp trong cùng lượt giữ, không hoàn claim/nhả đơn oan.
- [ ] Ship thiếu key riêng vẫn giữ/quét/xác nhận bằng key chung; chốt chặn cũ không còn chặn khi đã có key chung.
- [ ] Hủy giữ ghi đè Hủy giữ cùng thứ tự key chung trước, key riêng dự phòng, đọc lại kiểm chứng.
- [ ] POS Đã gửi hàng (2) xác nhận Đã nhận chuyển POS sang Đã nhận (3) bằng key chung trước.
- [ ] Không động Vận đơn: actorKey gán giữ nguyên một key như cũ.
- [ ] Nghiệm thu máy thật: giữ/quét đơn thật không bị nhả, POS hiện tên Ship.

# Checklist v2.201226.96 — thẻ cân gọn, bỏ Nhận cân, loa 5 giây

- Thẻ cân: đầu thẻ chỉ mã phiếu + trạng thái; Sale/giờ/đã chờ một dòng phụ; sản phẩm chỉ hiện một lần trong dòng cân; ghi chú/người cân/kg rõ; pill trạng thái không bẻ chữ dọc; nút Cân + chụp ảnh / Báo hết hàng cùng hàng, cao 32px, bo 10px.
- Bỏ nút Nhận cân. Cân + chụp/lưu ghi người cân; loa còn nhắc khi còn dòng chờ cân, chỉ dừng khi cân xong, báo hết hàng hoặc hủy.
- Loa đọc đúng “Có {số} đơn chờ cân”, lặp mỗi 5 giây bằng timer local; không gọi Neon/POS theo nhịp loa; đang đọc thì không chồng tiếng; hết chờ thì hủy câu đang xếp.
- Trình duyệt vẫn cần chạm đầu tiên để mở tiếng theo chính sách iOS/Android; chạm bất kỳ trong app mở khóa và đọc câu đang chờ.
- Kiểm chứng local: xem báo cáo phiên chính kèm ảnh PC 1440, Mobile 390/360.

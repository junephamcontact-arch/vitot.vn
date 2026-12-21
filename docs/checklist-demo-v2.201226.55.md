# Checklist v2.201226.55

## June báo
- Hủy giữ nhả đúng trên POS nhưng thoát ra vào lại vẫn đang giữ đơn.
- Không kéo/thao tác bằng Key POS Admin khi chưa được phép.
- Vẫn không ghi thông tin Ship vào ghi chú nội bộ POS.

## Nguyên nhân
- Tombstone hủy giữ chỉ nằm trong phiên; cache hồ bền không lưu sau hủy giữ nên vào lại khôi phục thẻ cũ ở Đơn của tôi.
- Máy chủ có thể hồi sinh claim từ dòng active lệch ship_id, whole-map RAM cũ hoặc refresh cũ ghi đè hủy giữ.
- Trường API đúng là `note` (Internal note), `note_print` là ghi chú in. Đơn test 252234: POS 8, `note` rỗng, `partner` rỗng, `updated_at` dừng trước lượt test — lệnh ghi chưa chạm POS.
- Bản cũ ghi được nhờ Key đồng bộ dự phòng khi Key Ship không đọc được đơn partner rỗng. Bản mới bỏ dự phòng theo chốt A1 nhưng vẫn bắt đọc trước bằng Key Ship nên dừng trước khi ghi.

## Đã sửa local
- Tombstone hủy giữ lưu bền theo tài khoản/bộ phận 7 ngày; cache hồ lọc đơn đã hủy giữ về đúng hồ 8/9; hủy giữ/claim/lỗi dứt khoát đều lưu cache ngay.
- Máy chủ: unclaim vá mọi dòng active đúng shop/đơn; reconcile chống dựng lại claim đã hủy; whole-map lọc tombstone; generation guard chống refresh cũ; unclaim kiểm chứng vắng mặt, còn claim trả 503 không báo giả.
- Claim/hủy giữ/proof/Vận đơn gán chỉ dùng Key POS riêng của Ship; bỏ fallback Key Admin/đồng bộ để kéo/thao tác.
- Ghi chú Ship: note hiện tại lấy từ thẻ hồ đã đọc được phép, Key Ship ghi thẳng `pos_order_write.note`, kiểm chứng bằng đáp ghi hoặc đọc lại Key Ship; lỗi phân loại `SHIP_KEY_CANNOT_READ_ORDER` / `SHIP_KEY_WRITE_UNVERIFIED` / `POS_IGNORED_NOTE_WRITE` vào sổ/audit Admin.
- Key Admin/đồng bộ chỉ đọc được phép: hồ 8/9, enrich, gate trạng thái, đọc kiểm chứng. Ngoại lệ ghi duy nhất: Vận đơn/Admin bấm Xử lí POS Hủy/Hoàn/Hoàn 1 phần theo chốt C.

## Kiểm chứng local
- Logic/source/bundle 13/13 đạt.
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local v2.201226.55, legacyReady=true, legacyError rỗng.

## Nghiệm thu máy thật sau deploy
- [ ] Giữ đơn → hủy giữ → đơn về đúng hồ 8/9 → thoát app/vào lại vẫn ở hồ, không quay lại Đơn của tôi.
- [ ] Giữ đơn 8/9 → ghi chú nội bộ POS có đúng 1 dòng Ship tên + SĐT; hủy giữ → dòng bị xóa.
- [ ] Ship chưa Key POS chỉ xem, nút mờ.
- [ ] Nếu ghi chú vẫn không vào: Admin xem audit/sổ lỗi mã phân loại để chốt quyền sửa đơn của tài khoản POS Ship; không dùng Key Admin ghi thay.

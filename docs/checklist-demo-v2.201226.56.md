# Checklist v2.201226.56

## June báo / chốt
- Ship chưa mượt: hồ nhanh không nháy; giữ/quét/chụp; ghi/xóa note bằng key Ship; hủy giữ bền; cổng Đã gửi hàng; kết quả/ví/ảnh; Ship chưa key chỉ xem; thông báo ngắn.
- Test v55 giữ đơn vẫn không ghi POS; ưu tiên nguyên nhân quyền/trường/key.
- 10:09 21/12/2026: thay key Admin bằng key của một Ship bất kỳ để bảo mật; lấy dữ liệu từ key Ship đó cho Ship còn lại thao tác; ai ghi vẫn ghi đúng tên người đó bằng key riêng.

## Nguyên nhân đã xác định
- Trường POS đúng là `note` = Internal note; `note_print` là ghi chú in. Payload ghi hiện tại đúng trường/dạng cơ bản.
- Lỗi còn lại có thể do tài khoản POS Ship thiếu quyền sửa đơn, key thuộc sai tài khoản/shop, job nền bị bỏ qua vì lệch ID người giữ, hoặc note cache không chắc chắn. v56 phân loại rõ trong audit/sổ Admin: `SHIP_KEY_NO_EDIT_PERMISSION`, `SHIP_KEY_CANNOT_READ_ORDER`, `SHIP_KEY_WRITE_UNVERIFIED`, `POS_IGNORED_NOTE_WRITE`, `SHIPNOTE_SKIPPED_HOLDER_MISMATCH`.
- Nhiều đường đọc hồ/gate/enrich/thẻ mine/Vận đơn vẫn dùng key đồng bộ/Admin; Vận đơn Xử lí POS còn ghi bằng key đồng bộ.
- Client còn state cũ tự mở kết quả khi quét/chụp/proof ở POS 8/9, hàng chờ cũ có thể gửi lại, interval/observer quét DOM gây nháy.

## Đã sửa local
- Key Ship đọc hồ: ưu tiên `ship_pool_reader_ship_id`; key cấu hình đồng bộ chỉ dùng khi trùng đúng key một Ship; chưa chọn thì Sơn → Chiến → Dần → Bảo → Hoàng → Ship còn lại có key. Key đồng bộ không khớp Ship nào không dùng cho hồ Ship.
- Key Ship đọc hồ chỉ đọc hồ 8/9, trạng thái dùng chung, enrich thiết yếu và đọc kiểm chứng. Giữ/quét/chụp/hủy giữ/kết quả/ghi-xóa note/phí/trạng thái ghi bằng key riêng của Ship thao tác/chủ kết quả, đúng tên người đó.
- Vận đơn/Admin bấm Xử lí POS cho Hủy/Hoàn/Hoàn 1 phần: ghi bằng key riêng của Ship chủ kết quả; audit ghi người bấm xử lí và Ship chủ kết quả. Không ghi bằng key Admin/key Ship đọc hồ.
- Note: chỉ dùng note cache khi biết chắc POS có trường `note`; không ghi mù tránh ghi đè ghi chú cũ. Ghi/xóa đọc lại chờ POS cập nhật 0/500/1200ms, lỗi quyền phân loại rõ, job nền lỗi tự quét thử lại sau 20 giây.
- Hồ nhanh: enrich chỉ khi thiếu khách/địa chỉ/COD/sản phẩm thiết yếu, thiếu SĐT đơn thuần không kéo chi tiết POS/khách; enrich hồ chặn tối đa 1 giây, claim enrich nền không chặn giữ/quét.
- Client: `resultReady` chỉ đúng khi POS 2 ở map/merge/quét/chụp/proof; bỏ sticky nút; hàng chờ kết quả cũ chưa POS 2 bị bỏ, không tự gửi khi đơn đổi trạng thái sau này.
- Không nháy: delta SSE không đổi không render/nạp tươi; load hồ dedupe 15 giây; bỏ observer khối Cần chú ý, ẩn bằng CSS từ đầu; giảm interval normalize/mount/key Ship; Ví/Ảnh chỉ nạp khi vào đúng màn.
- Thông báo ngắn giữ nguyên: POS 8 “Chờ đóng hàng xong.”; POS 9 “Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển.”; chưa key “Chưa có Key POS, liên hệ quản lí.”
- Ship chưa key vẫn chỉ xem, nút mờ, máy chủ chặn thao tác; ảnh xếp theo thời gian chụp, lưu nền, lỗi ảnh không mở kết quả ở POS 8/9 và không khóa thao tác hợp lệ ở POS 2.

## Kiểm chứng local
- `npm run check`: 518 file, registry 13 bộ phận.
- `npm run build`: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: `version=v2.201226.56`, `legacyReady=true`, `legacyError=""`.
- Kiểm tra source/bundle: key Ship đọc hồ, không fallback key Admin ở visible/Vận đơn write, mã audit quyền/skipped, note known guard, resultReady POS 2, hàng chờ POS 2, không observer Cần chú ý, bundle đúng version.
- Không đẩy GitHub, không deploy theo nhiệm vụ local.

## Nghiệm thu máy thật sau khi June duyệt deploy
- [ ] Chọn/thay key đọc hồ là key một Ship; Ship còn lại thấy đủ hồ 8/9; nếu thiếu đơn partner rỗng thì cấp quyền xem tất cả cho tài khoản POS Ship đọc hồ hoặc dùng tài khoản POS chuyên đọc.
- [ ] Ship chưa key chỉ xem, nút mờ, thông báo ngắn.
- [ ] Giữ/quét/chụp POS 8/9 ghi đúng 1 dòng Ship tên + SĐT vào ghi chú nội bộ POS bằng key riêng; hủy giữ xóa đúng dòng, đơn về đúng hồ, thoát/vào lại vẫn ở hồ.
- [ ] POS 8 hiện “Chờ đóng hàng xong.”; POS 9 hiện “Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển.”; chỉ POS 2 hiện 4 nút.
- [ ] Đã nhận ghi ví/đối soát, phí ĐVVC khi trống; Hủy/Hoàn/Hoàn 1 phần bắt lý do, Vận đơn Xử lí POS ghi bằng key Ship chủ kết quả.
- [ ] Hồ hiện ngay, không nháy, đơn mới không chờ 10 giây; camera quét thật; ảnh theo thời gian chụp; mobile khóa zoom.
- [ ] Nếu note vẫn không vào: Admin xem audit/sổ mã lỗi. `SHIP_KEY_NO_EDIT_PERMISSION` = cấp quyền sửa đơn cho tài khoản POS Ship; app không ghi thay bằng key Admin/key Ship đọc hồ.

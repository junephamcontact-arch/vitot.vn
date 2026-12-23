# Checklist v2.221226.58 — Ship chưa Key POS vẫn bấm tab/bottom nav xem đơn

June báo 23/12/2026: Ship Bảo ấn Đơn của tôi / tab Đang đóng hàng / Chờ chuyển hàng / bottom nav không phản hồi. Phân tích code, không check web. Chưa push. Giữ nguyên giao diện demo.

## Nguyên nhân gốc

- Lớp giữ ảnh màn cũ `0437`: khi mở lại app, ảnh chụp DOM màn Ship được khôi phục (stale) và **mọi** `renderScreen` cùng màn bị nuốt, kể cả bấm tab Đang đóng/Chờ chuyển. Vòng chờ nhả ảnh chỉ nhả khi dữ liệu chính sẵn sàng (`dataReadySeen && __vtDataReadyOk`), **không có hạn** — dữ liệu chính lỗi/chưa về là tab đứng yên vô hạn, trông như app treo. Bảo key POS không giải mã được nên hồ/dữ liệu dễ lỗi/chậm, đúng điều kiện kích hoạt.
- Lớp chống nháy `0440`: bấm tab là render cùng màn, bị gộp/hoãn như vẽ nền (throttle 250ms, hoãn khi vừa cuộn <350ms) — chạm ngay sau cuộn thấy không phản hồi.
- Lớp chưa-key `0446` chỉ khóa nút ghi POS (Giữ/Hủy giữ/Chụp/Xác nhận/Quét), không khóa tab/bottom nav — nhưng khóa sót trên DOM đệm/ảnh màn cũ không được gỡ khỏi nút điều hướng, thông báo "Chưa có Key POS" và lớp phủ vô hình (màn tải tắt, backdrop drawer đóng) chưa có `pointer-events:none` nên có thể ăn chạm.
- Thẻ đơn `shipCard` gọi `o.phone.replace(...)`: một đơn thiếu SĐT/khách/địa chỉ làm render tab ném lỗi, lớp 0385 khôi phục màn cũ cùng màn → tab trông như không phản hồi. `state.shipSeq/shipItemsOpen` thiếu cũng ném lỗi tương tự.

## Đã sửa

- `0437`: chạm điều hướng (`[data-ship-tab]`, `[data-go]`, `[data-nav-toggle]`) nhả ảnh màn cũ ngay ở capture trước handler tab/bottom nav; ảnh cũ tự nhả sau tối đa 8 giây kể cả dữ liệu chính chưa về.
- `0440` + handler tab `0140/0224`: render do người dùng bấm tab gắn `user:true`, vẽ ngay kể cả vừa cuộn; vẽ nền vẫn gộp/hoãn chống nháy như cũ.
- `0446`: chưa Key POS chỉ mờ/khóa nút ghi POS (gồm FAB Quét mã ở tabbar); tab hồ đơn, bottom nav, sidebar/drawer luôn bấm xem được, gỡ khóa sót khỏi nút điều hướng, capture click không chặn điều hướng.
- CSS: thông báo chưa key, màn tải khi tắt, backdrop drawer khi đóng đều `pointer-events:none`; chỉ khi mở mới nhận chạm.
- `shipCard/shipOrders`: null-safe mã/khách/SĐT/địa chỉ/sản phẩm, guard `state.orders/shipSeq/shipItemsOpen/shipTab` — một đơn lỗi dữ liệu không giết cả tab.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.58/harness.mjs`: **20 PASS, 0 FAIL** — chạy thật 0446 với tài khoản Ship chưa key: chạm từng tab Đơn của tôi/Đang đóng/Chờ chuyển + bottom nav không bị chặn, Giữ đơn/FAB Quét mờ khóa + báo "Chưa có Key POS, liên hệ quản lí."; chạy thật 0440: render bấm tab vẽ ngay, render nền vẫn gộp; stale nhả khi chạm + hạn 8 giây; thẻ đơn null-safe; lớp phủ pointer-events; version.
- `npm run check` và `npm run build`: xem kết quả kèm báo cáo bản.
- Chưa push/deploy, chưa nghiệm thu máy thật.

## June nghiệm thu sau khi bản lên

1. Máy Ship Bảo (chưa nhập lại Key POS): mở app, bấm lần lượt Đơn của tôi → Đang đóng hàng → Chờ chuyển hàng, danh sách đổi ngay; bottom nav Ví tiền/Ảnh bill/Chức năng/Đơn của tôi chuyển màn được.
2. Nút Giữ đơn/Quét mã mờ, bấm báo "Chưa có Key POS, liên hệ quản lí.", đơn không biến mất.
3. Đóng/mở lại app rồi bấm tab ngay: vẫn phản hồi, không đứng yên.
4. Ship có key (Sơn/Dần): tab/bottom nav/giữ đơn như cũ.

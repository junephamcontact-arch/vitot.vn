# Checklist v2.221226.101 — POS hủy trừ tiền, Ship Hủy ngay, Ví Hôm nay/Hôm qua

## June chốt 23/12/2026
- POS hủy thì trừ COD/phí và chuyển đơn sang Hủy.
- Ship tự hủy thì vào Hủy ngay.
- Giao diện lưu đơn Hôm nay/Hôm qua trong 2 ngày; Neon giữ tạm tới đối soát rồi tự xóa, không giữ 7 ngày.
- Chỉ khi chuyển trạng thái Đã nhận mới ghi phí ship ở ĐVVC.

## Đã sửa đúng điểm
- POS hủy/xóa đơn đang giữ hoặc đã Đã nhận: dòng chuyển Hủy, COD đã thu và phí đã thu về 0 ở đúng ngày nhận gốc. Đơn nhận hôm qua bị POS hủy hôm nay trừ ở Hôm qua, không tạo số âm Hôm nay.
- Snapshot POS terminal vá sổ Neon/đối soát sang Hủy với COD/phí hiệu dụng 0; SSE/client chuyển thẻ/bản ghi local ngay, máy không có thẻ thì tải Ví từ Neon.
- Ship nhập lý do Hủy: đơn vào Hủy trong Ví ngay trước khi API trả, COD/phí 0; timeout giữ Hủy và thử lại idempotent, lỗi dứt khoát mới hoàn tác.
- Ví tải cả `day=today` và `day=yesterday`, hiện Đã nhận/Hủy/Hoàn/Hoàn 1 phần, gộp Neon/local theo mã đơn không cộng trùng; bản ghi local tự dọn ngoài Hôm nay/Hôm qua.
- Neon Ship cửa sổ COD/đối soát 2 ngày. Sổ chỉ tự xóa khi đã đối soát và ra khỏi 2 ngày; chưa đối soát/đang giữ/hàng chờ Vận đơn giữ ngoại lệ tới khi đối soát xong. Ảnh bill trên máy 3 ngày không đổi.
- Phí ĐVVC: chỉ Đã nhận điền `partner_fee` lượt riêng sau status bằng Key Ship; Hủy/Hoàn/Hoàn 1 phần/POS hủy không ghi phí ĐVVC.
- Không đụng giữ/hủy giữ/gán/gỡ/hồ chung/ảnh bill/giao diện ngoài Ví và đường kết quả Ship.

## Đường truyền
- Ví mở/tải lại gọi 2 lượt `my-today` Hôm nay/Hôm qua thay vì 1 lượt; mỗi lượt chỉ dòng kết quả của chính Ship trong ngày, ước tính vài KB tới vài chục KB tùy số đơn.
- POS hủy vá Neon một lần cho mỗi chuyển trạng thái terminal, có cache chống poll 5 giây ghi lặp; không kéo chéo Neon, không tải toàn bảng.

## Kiểm chứng
- Harness v101: 20 PASS, 0 FAIL — POS hủy hôm nay/hôm qua, Ship tự Hủy ngay/hoàn tác lỗi dứt khoát, Ví Hôm nay/Hôm qua, purge theo đối soát, chỉ Đã nhận ghi phí ĐVVC.
- `npm run check`: đạt 541 file/13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 85 CSS + 456 JS.
- [ ] Máy thật Ship: Đã nhận một đơn, POS hủy đơn đó, Ví chuyển Hủy và trừ đúng COD/phí; tải lại vẫn còn Hủy.
- [ ] Máy thật Ship: tự Hủy một đơn Đã gửi hàng, vào Hủy ngay; chuyển Hôm qua/Hôm nay đúng ngày, quá 2 ngày không còn trên giao diện.
- [ ] Vận đơn đối soát xong, kiểm tra dòng cũ ngoài 2 ngày tự dọn ở lượt purge kế tiếp; dòng chưa đối soát không bị xóa.

# ĐÓNG GÓI PHÒNG BAN — SHIP (v5.281226.52)

## Luồng khóa cứng
- Ship chỉ có **Đơn chờ lấy** và **Đơn của tôi**. Hồ chung gồm POS Đang đóng hàng (8) + Chờ chuyển hàng (9), chỉ đơn **không có ghi chú nội bộ**.
- Giữ/quét đưa đơn về Đơn của tôi. Bốn nút Đã nhận/Hủy/Hoàn/Hoàn 1 phần luôn hiện, chỉ bấm được khi POS Đã gửi hàng (2).
- Đã nhận ghi POS ngay, không hộp xác nhận; chỉ Đã nhận ghi `partner_fee` ở lượt riêng song song, lỗi phí không chặn kết quả.
- COD trả 100% trước 22:00 cùng ngày, phí ship không trừ vào COD. `shipping_fee` là phí báo khách; `partner_fee` là chi phí thật, Thu ngân chỉ sửa `partner_fee`.
- Ship dùng RAM/local/POS, không ghi Neon Ship trong vận hành. Ví cache Hôm nay/Hôm qua trên máy Ship, cùng nguồn ghi chú POS với Admin.

## File chủ
- `src/departments/ship/chuc-nang/0415-ho-ship-pos-8-9.js`
- `src/app/data/0426-noi-neon-drive-that-sale-kho-ship.js` (Ví, confirm/outcome/unclaim)
- `src/app/data/0435-realtime-delta-tuc-thi.js` (SSE/delta)
- `backend/modules/ship/{handlers,domain,index}.js`, `backend/app-cu/server.js` (handler legacy còn lại)

## API/dữ liệu chính
- `/api/legacy/ship-pos/confirm`, `/outcome`, `/unclaim`, `/my-today`, `/cod-deposit`
- `/api/legacy/ship-pos-note-stats`, `/api/legacy/ship-stats`
- POS là nguồn kết quả chính; app ghi nhận để đối soát. Tên Ship ghi vào ô người giao ĐVVC/ghi chú theo 6 mẫu June chốt 24/12/2026.

## Quy tắc không tự đổi
Không sửa logic/API/giao diện/dữ liệu Ship + Thu ngân khi June chưa duyệt riêng. Không tự thêm nhãn ĐVVC; lấy đúng `partner_name` POS. Không nới luật hồ chung.

## Checklist nghiệm thu/rollback
- [ ] Hồ chờ chỉ đơn 8/9 không ghi chú nội bộ; giữ/quét về Đơn của tôi.
- [ ] Đơn 8/9 không bấm kết quả; đơn 2 bấm Đã nhận ghi POS + Ví ngay.
- [ ] SĐT bấm gọi được; Ví Hôm nay/Hôm qua khớp Admin cùng thời điểm.
- Rollback: quay commit trước, không sửa dữ liệu POS/Neon để “khớp” giao diện.

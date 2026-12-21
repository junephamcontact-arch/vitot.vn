# Checklist v2.201226.83

Ngày: 21/12/2026

## Vấn đề June báo
- Ship xác nhận được rồi nhưng POS không chuyển trạng thái.

## Bằng chứng kiểm tra
- Live v82, Neon Ship khỏe sau đợt timeout 16:33–16:38 21/12/2026.
- POS VITOT FOOD còn đơn Đã gửi hàng có ghi chú Ship chưa chuyển Đã nhận, ví dụ 252266 (Nguyễn Gia Bảo), 252252/252246/252243/252256 (Nguyễn Bá Dần), 252275/252251 (Lê Tuấn Sơn) tại lượt đọc khoảng 16:43.
- Healthz live: lịch nền chung `legacyBackground=false`, vòng ghi chú Ship `shipnoteBackground=true`.
- Nguyên nhân gốc: xác nhận Đã nhận ghi sổ app + xếp hàng chờ ghi POS, chỉ bắn ghi bù nền một lượt; vòng ghi bù định kỳ nằm trong lịch nền chung đang tắt nên lượt đầu lỗi/chưa kịp là hàng chờ nằm im, POS giữ nguyên Đã gửi hàng.

## Đã sửa
- Xác nhận kết quả: thử ghi POS ngay trong lượt xác nhận tối đa 10 giây bằng key riêng của Ship, đọc lại kiểm chứng; xong trả `posQueue=done`, chưa xong giữ hàng chờ.
- Service chính chạy vòng ghi bù hàng chờ Ship mỗi 60 giây cùng vòng ghi chú Ship, không bật POS sync/key Admin, không chạy trùng service phụ.
- Hủy/Hoàn/Hoàn 1 phần vẫn theo chốt C: chuyển hàng chờ Vận đơn xử lí trạng thái POS, không tự đổi POS thay Vận đơn.
- Key Ship bị từ chối quyền ghi trạng thái vẫn thành xung đột rõ cho Vận đơn/Admin, không ghi hộ bằng key Admin.

## Kiểm thử
- `node --check backend/app-cu/server.js` đạt.
- `npm run check` và `npm run build`: xem kết quả lượt dựng v83.

## Nghiệm thu máy thật (June/Ship)
- Ship bấm Đã nhận ở đơn Đã gửi hàng: POS chuyển Đã nhận ngay hoặc trong vòng ghi bù tối đa khoảng 1 phút.
- Nếu POS vẫn không chuyển sau 1 phút: mở Vận đơn/Admin hàng chờ ghi POS xem đơn xung đột/lý do, thường là key Ship chưa có quyền sửa đơn.

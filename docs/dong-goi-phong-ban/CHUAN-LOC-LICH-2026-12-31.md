# ĐÓNG GÓI — CHUẨN LỌC LỊCH TOÀN APP (v6.311226.17)

> June chốt 31/12/2026 (ảnh mẫu): thiết kế lọc lịch này là chuẩn dùng lại toàn app. Ghi nhớ lâu dài ở `AGENTS.md` mục "Chuẩn lọc lịch Vitot".

## Mẫu chuẩn
- Nút kỳ hiện tại (icon lịch + nhãn kỳ, ví dụ "Hôm nay", "Tháng này", "01/12/2026 → 31/12/2026").
- "So sánh với" + nút kỳ trước cùng độ dài ("Trước đó 1 ngày", "Trước đó 7 ngày"...) — chỉ hiện ở màn báo cáo/tổng quan có ý nghĩa so sánh: Tổng quan Sale, Admin Kho (5 chỉ số), Phí ship nhà Kế toán, đo truyền Neon, Báo cáo Marketing Ads. Màn vận hành (phiếu cân, lịch sử phiếu, kiểm soát kho) không hiện so sánh.
- Bấm nút mở lịch: cột preset trái — Hôm nay / Hôm qua / 7 ngày qua / 30 ngày qua / 90 ngày qua / Tháng trước / Đầu tuần đến nay / Đầu tháng đến nay.
- Ô từ ngày → đến ngày (dd/mm/yyyy) + nút xóa chọn; lịch 2 tháng cạnh nhau PC (Th MM YYYY, T2–CN, hôm nay viền xanh, khoảng chọn xanh nhạt, hai đầu xanh Vitot), nút ‹‹ ›› chuyển tháng.
- Chân lịch: "Mặc định ▾" (về kỳ mặc định của màn) bên trái; "Đóng" / "Áp dụng" bên phải.
- Mobile: lịch gọn 1 tháng, preset cột hẹp, nút chạm 38–40px, không tràn ngang.

## Cách triển khai (lean, một component)
- `src/app/data/0484-chuan-loc-lich-toan-app.js` + `src/styles/layout/0100-chuan-loc-lich-toan-app.css`, đăng ký cuối trong `tools/build-static.mjs`.
- Component bọc các nhóm lọc sẵn có (chip kỳ, select kỳ Kiểm soát kho, cặp Từ/Đến ngày Marketing Ads), ẩn điều khiển gốc, giữ nguyên logic lọc từng màn: Áp dụng bấm đúng chip/select/ô ngày gốc; kỳ ngoài danh sách gốc (30/90 ngày, Tháng trước, Đầu tuần/Đầu tháng) đi qua "Tùy chọn" + điền từ–đến ngày gốc.
- Màn không hỗ trợ tùy chọn (đo truyền Neon, Shopee dữ liệu): preset ngoài khả năng bị khóa, không giả lập số.
- Không đụng Ship/Vận đơn/Thu ngân đã khóa (`data-ship-period` bị loại trừ).
- Ngày tính theo Asia/Bangkok; tuần bắt đầu thứ Hai.
- Không thêm truy vấn/polling/đường truyền: chỉ giao diện, dữ liệu tải theo logic cũ của từng màn.

## Kiểm chứng
- Logic preset 31/12/2026: 7 ngày qua 25–31/12, 30 ngày qua 02–31/12, 90 ngày qua 03/10–31/12, Tháng trước 01–30/11, Đầu tuần 28–31/12, Đầu tháng 01–31/12; kỳ trước của 25–31/12 là 18–24/12 (7 ngày).
- DOM giả lập: nhóm chip Tổng quan Sale hiện "Tháng này + So sánh với Trước đó 31 ngày", lịch 2 tháng/8 preset, Áp dụng 30 ngày qua bấm chip Tùy chọn; select Kiểm soát kho Áp dụng 7 ngày qua đổi select `7d`; Marketing Ads Áp dụng Hôm qua điền 30/12/2026 vào cặp ngày gốc.
- `npm run build` + `npm run check` đạt, backend harness 34 PASS.

## Chờ nghiệm thu máy thật
- PC: Tổng quan Sale/Admin Kho/Phí ship nhà/Marketing Ads mở lịch 2 tháng, chọn preset + khoảng tay, Áp dụng đúng kỳ, nút So sánh hiện kỳ trước.
- Mobile 390: lịch 1 tháng không tràn, preset bấm được, Đóng/Áp dụng đủ chạm.
- Phiếu cân/lịch sử phiếu/Kiểm soát kho: chỉ nút kỳ, không nút so sánh, lọc như cũ.

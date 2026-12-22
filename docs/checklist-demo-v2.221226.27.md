# Checklist v2.221226.27 — Tối ưu Ship không webhook, nhịp thích ứng

June lệnh qua CẤP CAO 16:24 22/12/2026. Local, chưa push/deploy. Nền v26 hủy giữ ghi đè Đã hủy giữ + giờ giữ nguyên.

## Chuẩn v27
- Không webhook: endpoint Pancake trả 410, gỡ đường xử lí webhook ở server chính + backend.
- Một đường kéo POS chung phía máy chủ bằng key đọc hồ một Ship, chỉ trạng thái 8 Đang đóng hàng / 9 Chờ chuyển hàng / 2 Đã gửi hàng; single-flight, 5 Ship dùng chung đệm.
- Giữa hai lượt đối chiếu đầy đủ (5 phút) chỉ kéo đơn vừa cập nhật (`updated_at`, chồng lấn 120 giây) rồi gộp vào đệm; lượt đầy đủ dọn đơn đã rời 8/9/2.
- Trường thẻ tối thiểu: bỏ customer/customer_id/partner/partner_fee/prepaid/assigning_seller khỏi lượt kéo hồ.
- Nhịp thích ứng: có thay đổi 5 giây, không đổi 15 giây rồi 30 giây (cả poll trạng thái dùng chung, đệm hồ và poll dự phòng client).
- POS chậm/lỗi: giữ hồ cũ hiện tiếp, backoff 5→10→20→30 giây, không xóa hồ, toast lỗi client giãn tối thiểu 60 giây.
- Ngoài 08:00–21:00 Asia/Bangkok dừng kéo POS (poll trạng thái + đệm hồ), hồ cũ vẫn hiện.
- Delta đúng thẻ đã đổi cho 5 máy qua SSE/poll nhẹ, giữ cuộn/vị trí.
- Giữ/hủy giữ/xác nhận ghi POS bằng key riêng từng Ship, cập nhật đệm ngay không kéo lại toàn hồ, một thao tác một lệnh chống trùng/chồng.

## Kiểm chứng (harness trích hàm thật)
- Harness `~/workspace/kiem-tra-vitot-vn-v2.221226.27/harness.mjs` ALL PASS 22: 5 client đồng thời = 1 lượt kéo; nhịp 5/15/30 giây; POS lỗi giữ hồ + backoff không kéo dồn; ngoài khung dừng kéo; delta 100 thẻ đổi 1: 21.591B → 239B giảm 98,9%; mở hồ từ đệm 0ms local; webhook tắt; chỉ 8/9/2; trường tối thiểu; giữ cuộn.
- Độ trễ giữ/hủy/xác nhận: không đổi đường ghi v25/v26 (ghi thẳng key riêng, khóa theo đơn), chưa đo POS thật đợt này.
- `npm run check` đạt 525 file/13 bộ phận; `npm run build` đạt 200 lượt màn.
- Chưa nghiệm thu máy Ship/POS thật.

## Nghiệm thu máy Ship thật (June/Ship)
1. 5 Ship mở hồ cùng lúc giờ cao điểm: đơn mới hiện trong khoảng 5 giây, không nháy/mất cuộn.
2. Để yên hồ ít đơn 1 phút: không giật, không toast lỗi.
3. Giữ đơn 8/9, hủy giữ kiểm ghi chú POS Đã hủy giữ + giờ, Ship khác thấy đơn quay hồ.
4. Đơn Đã gửi hàng xác nhận Đã nhận/Hủy/Hoàn, ví COD cộng một lần.
5. Tắt mạng/mở lại: hồ cũ còn hiện, không báo lỗi dồn dập.

## File đẩy
server.js, backend/app-cu/server.js, src/app/data/0415-ho-ship-pos-8-9.js, package.json, src/config/app-config.js, index.html, README.md, docs/cau-truc-man-route-quyen.md, docs/checklist-demo-v2.221226.27.md (+ src/config/screen-registry.js nếu khác GitHub). Không đẩy dist/.

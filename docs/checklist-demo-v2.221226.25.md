# CHECKLIST v2.221226.25 — SHIP CHỈ ĐỌC POS 8/9/2, MỘT LƯỢT KÉO DÙNG CHUNG (22/12/2026)

June chốt 15:53–16:00: Ship chỉ hiển thị đơn, giữ đơn, xác nhận khi giao. Đọc đúng 3 trạng thái POS: 8 Đang đóng hàng, 9 Chờ chuyển hàng, 2 Đã gửi hàng. Chỉ Đã gửi hàng mới xác nhận được. Trạng thái không đúng báo: “Trạng thái không đúng, liên hệ Kho.”

## Phạm vi đọc/ghi

- Hồ chung: 8 + 9. Đơn 2 có ghi chú tên Ship nhà hoặc claim app về Đơn của tôi, hiện 4 nút Đã nhận/Hủy/Hoàn/Hoàn 1 phần. Đơn 8/9 không nút kết quả.
- Không quét/đọc danh sách trạng thái nào khác; làm tươi nền SSE chỉ 8/9/2, webhook lọc 8/9/2, ngoài khung 08:00–21:00 không kéo POS.
- Không đọc lẻ từng đơn để bù hồ/kiểm tra trạng thái trước xác nhận. Cổng xác nhận chỉ dựa lượt quét 8/9/2 gần nhất hoặc snapshot sổ đã ghi Đã gửi hàng.
- Giữ/hủy giữ/xác nhận ghi thẳng POS bằng key riêng từng Ship. Hủy/Hoàn ghi lý do + pending-vandon như cũ. Ví COD cộng một lần, ảnh bill lưu máy/Drive 3 ngày, pending cũ Vận đơn giữ nguyên.
- Claim rời 8/9 sang 2 còn Đơn của tôi. Claim không còn thấy ở 8/9/2 giữ thẻ snapshot không nút kết quả, Ship liên hệ Kho. Đơn ghi chú tên Ship đã rời 8/9 mà app không có claim và không thấy ở lượt quét 2 thì không hiện.

## Một lượt kéo dùng chung cho 5 Ship

- Trước: hồ gộp key đọc hồ + key riêng người xem, đệm tách theo key → 5 Ship có thể kéo 5 lượt × 3 trạng thái.
- Nay: một key đọc hồ của một Ship, đệm/single-flight phía máy chủ theo shop + trạng thái. 5 máy mở đồng thời chờ chung 1 lượt kéo gồm 3 lượt list 8/9/2.
- Đệm hồ tốt trả ngay cho poll thường, làm tươi nền; fresh chờ lượt dùng chung, burst gộp 2,5 giây. Client nhận delta rev/SSE, không tự kéo POS.
- Giữ/hủy/xác nhận phát pool-changed qua SSE; máy khác nhận delta rev, không kéo POS theo từng máy/màn.

## Neon Ship chậm/down

- Bằng chứng healthz 15:51/15:56 Neon Ship timeout khoảng 7 giây, phòng khác khỏe.
- Pool Ship: chờ kết nối tối đa 3 giây, query tối đa 5 giây (trước 8/20 giây).
- Hồ hiện từ đệm POS dùng chung; tra sổ kết quả/schema ảnh/snapshot/ảnh bằng chứng có giới hạn, không chặn hồ.
- Claim/xóa claim chờ Neon tối đa 1,5 giây, lỗi thì claim RAM + hàng ghi bù khóa chống trùng, thử lại giãn 5/15/30/60 giây.
- Đã nhận/Hủy-Hoàn ghi POS xong mới ghi sổ; sổ/ví/phí chậm thì hàng ghi bù idempotent + `ledgerPending` và câu “Đã ghi POS, sổ đang ghi bù.”, không mất kết quả POS, không cộng ví trùng.

## Kiểm chứng harness v25

Harness: `workspace/kiem-tra-vitot-vn-v25/harness.cjs` — ALL PASS.

- 5 client mở hồ đồng thời: list POS đúng `[[9],[8],[2]]` = 1 lượt kéo dùng chung; toàn harness chỉ list 8/9/2.
- Hồ chung 8/9, đơn 2 ghi chú tên Ship về Đơn của tôi `resultReady=true`, đơn trạng thái 3/6 không hiện.
- Delta rev đổi 1 đơn: payload 21.952B → 1.946B, giảm 91,1% trong harness 66 đơn.
- Giữ đơn 9 ghi ghi chú POS; xác nhận khi 9 trả 409 đúng câu liên hệ Kho, POS không đổi.
- Claim sang 2 còn Đơn của tôi; Đã nhận POS 2→3, ví `countedOnce=true`, bấm lại `already=true`.
- Hủy giữ ghi đè “Đã hủy giữ”; Hủy ở Đã gửi hàng ghi lý do, `pending-vandon`.
- Neon Ship down giả lập: hồ hiện 17ms từ đệm, giữ đơn ghi POS 13ms, đơn 2 về Đơn của tôi, xác nhận ghi POS 421ms kèm sổ ghi bù.
- `npm run check`: 525 file, 13 bộ phận đạt. `npm run build`: 200 lượt màn đạt.

Chưa nghiệm thu máy Ship thật/POS thật/Neon thật. Số delta là harness, chưa phải panel truyền thật.

## June/Ship test máy thật

1. 5 Ship mở hồ cùng lúc: đơn hiện, không toast lỗi, không chờ lâu.
2. Giữ đơn 9, Kho chuyển Đã gửi hàng: đơn còn Đơn của tôi, hiện 4 nút.
3. Bấm Đã nhận: POS chuyển Đã nhận, đơn rời Đơn của tôi, ví cộng một lần.
4. Xác nhận khi chưa Đã gửi hàng: báo “Trạng thái không đúng, liên hệ Kho.”
5. Hủy giữ ở 8/9 quay hồ chung; hủy giữ ở Đã gửi hàng rời Đơn của tôi.

# Checklist v2.201226.70

## Phân tích truyền dữ liệu hồ Ship
- June xác nhận đơn 252243 đã có người nhận; logic đúng: hồ Đang đóng hàng/Chờ chuyển hàng chỉ để đơn chưa ai nhận, đơn đã nhận nằm Đơn của tôi của Ship giữ.
- Server đã lọc claim khi bắt đầu lượt đọc, nhưng claim/unclaim có thể xảy ra trong lúc đọc POS/enrich nên payload cũ vẫn có thể gửi đơn vừa nhận vào hồ hoặc giữ đơn vừa hủy ở mine.
- SSE pool-changed trước đây chỉ báo nạp lại, không mang action/orderIds để gỡ thẻ hồ ngay; SSE nối lại chỉ nạp tươi nếu hồ chưa từng tải, nên lượt claim bị lỡ lúc đứt kết nối có thể chờ an toàn 5 phút.
- Client mergeOld có thể thừa hưởng picked/ảnh/claimMethod của lượt giữ trước vào thẻ hồ chưa ai nhận.

## Phương án
- A (chọn): chốt lại claim ngay trước khi gửi payload; SSE mang action/orderIds, claim/gán gỡ thẻ khỏi hồ ngay rồi nạp tươi; SSE nối lại nạp tươi; thẻ hồ reset trạng thái claim cũ. Không tăng poll POS/Neon.
- B (không chọn): tăng poll toàn hồ — tốn POS/Neon và dễ nháy màn.
- C (không chọn): chỉ lọc server đầu lượt — còn race và SSE lỡ sự kiện.
- Không dùng key Admin; không đụng POS. Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật/POS thật.

## Đã sửa
- Backend đọc latestClaims sau enrich, dựng lại mineFinal/pool/packing/poolDiag/counts theo claim cuối.
- Outer server phát pool-changed kèm action/orderIds; gán loạt chỉ phát đơn assigned thật.
- Client gỡ ngay đơn claim/assign khỏi hồ 8/9, confirm/outcome gỡ thẻ, sau đó nạp tươi; hello SSE nối lại nạp tươi.
- Thẻ packing/waiting reset ship/mine/picked/photo/proof/claimMethod/receive/claimedAt/holder; diag client giữ poolDiag để Admin đối chiếu.

## Kiểm chứng local
- Logic/source mock: 8/8 đạt.
- npm run check: 518 file, registry 13 bộ phận.
- npm run build: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: version=v2.201226.70, legacyReady=true, legacyError="".

## Nghiệm thu
- [ ] 252243 đã có người nhận: không hiện Đang đóng hàng/Chờ chuyển hàng của Ship khác, chỉ hiện Đơn của tôi của người giữ.
- [ ] Đơn chưa ai nhận hiện hồ 8/9 mã cao xuống thấp; Ship nhận/gán xong biến mất khỏi hồ ngay trên màn Ship/Admin/Vận đơn đang mở.
- [ ] Hủy giữ xong đơn quay lại hồ 8/9, không còn picked/ảnh/method của lượt giữ trước.
- [ ] Đứt/nối lại SSE sau khi có claim: hồ tự nạp tươi, không chờ 5 phút.

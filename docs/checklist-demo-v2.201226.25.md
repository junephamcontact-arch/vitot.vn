# Checklist v2.201226.25 — Dần giữ đơn không xác nhận + xác nhận loạt ĐÃ GỬI HÀNG + thông báo khi thoát app

Ngày: 20/12/2026. Trạng thái: xong local, chưa đẩy GitHub/deploy. June chưa nghiệm thu máy thật.

## Nguyên nhân truy vết (code, chưa kiểm dữ liệu live của Dần)

1. Thiếu/mất Key POS riêng (key nằm dưới id nhân sự cũ hoặc giải mã hỏng) chặn sớm 400 ở claim/confirm/outcome/proof-captured, trong khi đọc hồ/gán đơn dùng key đồng bộ nên vẫn thấy/giữ nhiều đơn mà không xác nhận, không ghi nhận được.
2. Khớp người giữ strict `shipId === user.id`: id nhân sự đổi đời sau chuyển dữ liệu là cùng một người bị coi ship khác, mất nút/khóa chụp ảnh/hủy giữ.
3. Claim `reserve`/`pos-note` suy thành reserve bắt ảnh; proof-captured không key trả 400 làm client khóa nút.
4. POS lệch trạng thái 9/2 trả 400, không ghi nhận đối soát COD/phí.
5. Thoát app không thông báo: app chưa từng có Web Push/service worker/manifest, chỉ chuông trong app + SSE khi đang mở.

## Đã sửa

- [x] Thiếu Key POS riêng không chặn giữ/quét/xác nhận/kết quả: đọc/ghi nhận bằng key đồng bộ, ghi sổ + Đối soát COD/phí ngay, POS ghi bù hàng chờ.
- [x] `shipClaimOwnedBy`: khớp id dạng chữ hoặc đúng tên Ship, áp claim/unclaim/proof/bill-photo/confirm/outcome/offline/hồ/my-today.
- [x] Proof-captured không key/không thấy đơn/POS lệch trạng thái (trừ Đang đóng hàng 8) vẫn mở xác nhận khi chính Ship đang giữ + đã chụp.
- [x] Confirm/outcome POS lệch trạng thái: ghi nhận sổ + đối soát + hàng chờ ghi POS, không trả 400 mất ghi nhận.
- [x] `shipOfflineOutcome` vào Đối soát ngay, xóa claim đúng một dòng.
- [x] Đơn ĐÃ GỬI HÀNG (2) Ship đang giữ: nút xác nhận mở cho Ship; màn Admin/Vận đơn hiện thanh "Xác nhận một loạt N đơn Đã nhận" kèm tách theo Ship, June bấm một lần ghi nhận + đối soát theo đúng Ship giữ, POS ghi key Ship/key đồng bộ, chưa ghi được thì hàng chờ. Endpoint `POST /api/legacy/ship-pos/admin-confirm-sent`, chỉ Admin thật/Vận đơn, tối đa 100 đơn/lượt, đơn đã có kết quả/chưa Ship giữ/POS chưa Đã gửi hàng bị bỏ qua kèm lý do.
- [x] Web Push thật: `src/sw.js` + `manifest.webmanifest`, nút "Bật thông báo khi thoát app" sau đăng nhập, đăng ký lưu Neon Nhân viên `push_subscriptions` theo tài khoản, VAPID tự sinh lưu bền settings (khóa riêng không trả ra), `insertNotifications` tự đẩy push cho người nhận kể cả khi thoát app, endpoint chết 404/410 tự dọn. iPhone cần thêm app vào màn hình chính rồi mở từ đó.

## Kiểm chứng local

- `npm run check`: đạt 500 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 54 CSS + 431 JS, `dist/sw.js` + `dist/manifest.webmanifest` có mặt.
- Mã hóa push aes128gcm giải mã vòng tròn đúng nội dung + delimiter; VAPID JWT ES256 verify đạt.
- Server local: `/healthz` v2.201226.25, `legacyReady=true`, `legacyError=""`; `/sw.js` 200, manifest đúng, index có manifest + version mới.

## June nghiệm thu máy thật sau khi đẩy

- [ ] Dần mở Đơn của tôi: đơn Đã gửi hàng có nút Đã nhận, bấm là ghi nhận + vào đối soát COD/phí.
- [ ] June/Admin mở màn Ship: thấy thanh đơn ĐÃ GỬI HÀNG + nút xác nhận một loạt, bấm xác nhận, thẻ rời hồ, đối soát đủ dòng theo Ship.
- [ ] Kiểm tra 5 Ship: key Dần có/chưa, giải mã được không (nếu chưa, Admin nhập lại key Dần một lần).
- [ ] Mỗi nhân viên bấm "Bật thông báo khi thoát app" một lần, cho phép thông báo, thoát app chờ tin mới hiện trên điện thoại. iPhone: thêm vào màn hình chính trước.

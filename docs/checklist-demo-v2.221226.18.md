# CHECKLIST v2.221226.18 — Ship ghi POS trực tiếp, bỏ hàng chờ (22/12/2026)

June chốt 13:58–14:03 22/12/2026: Ship ấn nhận mấy lần không được, lag giật;
BỎ hàng chờ ghi Ship; hủy giữ ở 8/9/2 đều nhả đơn + ghi đè "Đã hủy giữ"
trực tiếp bằng Key Ship riêng. Backend đã khôi phục nguyên bản v17 từ
GitHub rồi áp lại đủ 6 mục bằng mốc duy nhất + `node --check` sau mỗi lô.
Chưa push/deploy, chưa sửa dữ liệu thật, không gọi POS thật khi kiểm chứng.

## Nguyên nhân gốc (bằng chứng trong code v2.221226.17)

1. **Khóa nút do kiểm tra Key sai phương thức**: `0446` gọi
   `vitotApiFetch("/api/legacy/ship-pos/my-key", {})` — có body nên gửi POST,
   máy chủ chỉ nhận GET → 404 mãi, `known` không xác nhận, fail-closed khóa
   mờ Giữ/Quét/Chụp/Xác nhận/Hủy giữ tới khi lượt tải hồ về; lỗi bị nuốt,
   thử lại sau 30 giây cũng 404.
2. **Không khóa thao tác theo đơn**: Giữ/Quét/Hủy giữ/4 kết quả bấm liên tục
   gửi nhiều POST chồng nhau, mỗi lượt vẽ lại toàn màn.
3. **Hiện thành công lạc quan + hàng chờ**: giữ đơn chuyển thẻ sang Đơn của
   tôi trước khi POS ghi xong, ghi chú POS chạy nền (`shipnoteBackground`) +
   hàng chờ ghi bù; Đã nhận/Hủy/Hoàn client xếp hàng trên máy, máy chủ
   `shipOfflineOutcome` ghi sổ + xếp hàng chờ rồi mới ghi POS nền. POS lỗi
   thì thẻ đã biến mất/báo xong nhưng POS chưa đổi, Ship bấm lại không được.
4. **Bão tải hồ + vẽ lại**: SSE `pool-changed`/`pos-status` mỗi sự kiện kéo
   tươi toàn hồ sau 150ms (`fresh=1` chỉ gộp đệm 2,5 giây phía máy chủ);
   giờ cao điểm nhiều Ship giữ/xác nhận → mọi máy kéo hồ POS 8+9 (2 trạng
   thái × 2 key) + Neon snapshot/ảnh/kết quả, thẻ thay DOM giữa chừng làm
   mất chạm, lag giật. Hồ render toàn bộ thẻ, không phân trang.
5. **Claim chờ đối chiếu nặng**: đơn chưa có trong gương claim phải chờ
   `shipClaimReconcileActiveNow` (3 DELETE + INSERT...SELECT + refresh toàn
   bảng claim Neon) ngay trên đường bấm.
6. **Hủy giữ không nhả/không ghi đè (sáng 22/12)**: Ship đã quét/chụp mà POS
   sang Đã gửi hàng (2) bị chặn cứng 409 `POS_WRONG_STATUS`; ghi đè lỗi thì
   trả 200 `clear_failed` + hẹn ghi bù nền 5/20/60/180 giây, trong lúc đó
   dòng Ship cũ còn trên POS nên `shipNoteOwnerRepair` dựng lại claim →
   đơn nhảy về Đơn của tôi/hồi sinh sau tải lại. Client chuyển thẻ lạc quan
   + tombstone trước khi máy chủ xác nhận nên màn hình và POS lệch nhau.

## Đã sửa phía client (local)

- `0446`: my-key gọi GET đúng; lỗi thử lại giãn 5→15→30 giây; nhớ trạng
  thái key đã xác nhận của đúng tài khoản trên máy 12 giờ (chỉ true/false,
  không giá trị key) để mở lại app không khóa nút chờ; máy chủ vẫn chặn ghi
  nếu key đã gỡ. Quét DOM khóa nút chỉ trong `#content`/hộp thoại.
- `0415`: khóa thao tác theo đơn cho Giữ/Quét/Hủy giữ (5 bấm = 1 POST),
  nút khóa + nhãn "Đang giữ…/Đang hủy giữ…" ngay khi bấm; **không hiện
  thành công lạc quan** — POS ghi xong mới sang Đơn của tôi/về hồ, lỗi thẻ
  giữ nguyên + nút mở lại + thông báo ngắn đúng trạng thái. Hủy giữ POS 2:
  thẻ rời Đơn của tôi ngay, không vào hồ chung 8/9, tombstone + đệm hồ
  không hồi sinh sau tải lại/đăng nhập lại. Lượt tải tươi nền gộp tối thiểu
  4 giây (delta SSE đã áp tại chỗ), nút Làm mới tay `fresh=2` đi ngay;
  hoãn vẽ lại hồ khi ngón đang chạm để không mất chạm.
- `0426`: gỡ hàng chờ kết quả trên máy (hàng chờ cũ gửi một lượt trực tiếp
  rồi xóa); Đã nhận/Hủy/Hoàn/Hoàn 1 phần khóa nút, ghi trực tiếp, thành
  công mới ghi thẻ/ví tại chỗ, lỗi mở nút thử lại; tín hiệu chụp ảnh không
  thử lại nền; sau kết quả không kéo tươi toàn hồ; nộp COD khóa nút;
  Làm mới tay dùng `fresh=2`.
- Luật giữ nguyên: chưa Key chỉ xem nút mờ; đơn 8/9 chỉ giữ/quét/chụp,
  không 4 nút; POS 2 mới 4 nút; lỗi kỹ thuật hiện
  "Chưa thực hiện được, đã báo Admin" trừ thông báo trạng thái đã chốt
  ("Chờ đóng hàng xong." / "Chưa chuyển ĐÃ GỬI HÀNG, liên hệ Kho chuyển." /
  "Chưa có Key POS, liên hệ quản lí.").

## Backend — ĐÃ ÁP ĐỦ 6 MỤC (local, chưa deploy)

1. `my-key` nhận cả GET lẫn POST (client cũ còn cache gọi POST không 404).
2. Claim/Giữ/Quét: bỏ đường ngoại tuyến/hàng chờ; ghi dòng Ship vào ghi chú
   POS trực tiếp bằng Key Ship riêng trước khi trả thành công; lỗi ghi →
   502 "Chưa ghi được POS, thử lại sau.", claim mới hoàn (ghi hủy giữ vào
   sổ, xóa claim, tombstone), claim cũ giữ nguyên để bấm lại; một truy vấn
   dòng lịch sử đang giữ chặn Ship khác đang giữ mà gương RAM chưa thấy.
   Vận đơn gán/gán khẩn cấp cùng luật ghi trực tiếp, lỗi bỏ gán/báo skipped.
3. Hủy giữ 8/9/2: bỏ chặn POS 2; ghi đè "Đã hủy giữ" trực tiếp bằng Key
   Ship **trước** khi ghi sổ hủy giữ và xóa claim; lỗi ghi → 502, claim/thẻ
   giữ nguyên, nút mở lại; thành công mới xóa claim + tombstone hủy giữ
   7 ngày chống `shipNoteOwnerRepair`/hồ dựng lại; trả `posStatus` thật để
   client đưa thẻ về hồ 8/9 hoặc rời hẳn ở 2. Không hẹn ghi bù nền.
4. Đã nhận: bỏ `buttonShown`/ngoại tuyến/hàng chờ; chuyển POS 2→3 + phí
   ĐVVC + ghi chú trực tiếp trong lượt bấm; lỗi → 502 mở nút, bấm lại
   idempotent ghi phần còn thiếu (POS đã 3 của chính Ship trả already +
   ghi nốt phí); sai trạng thái thông báo ngắn đúng trạng thái, không ghi sổ.
5. Hủy/Hoàn/Hoàn 1 phần: ghi dòng lý do vào ghi chú POS trực tiếp, lỗi →
   502 không ghi kết quả; thành công mới ghi sổ/ví + báo Vận đơn. Giữ chốt
   C: Vận đơn xử lí trạng thái POS, dấu `pending-vandon` là việc của Vận
   đơn, không phải hàng chờ ghi bù của Ship.
6. Bỏ hàng chờ ghi Ship: tắt vòng ghi bù nền `shipPosQueueReplayTick`,
   `shipShipnoteRetryScan`, `shipFeeFillRetryScan`, `shipShipnoteRetryOrder`
   (trả ngay, thân cũ không chạy); xóa `shipnoteBackground`,
   `shipOfflineClaim`, `shipOfflineOutcome`, `shipPosQueueReplaySoon` và mọi
   trigger replay; chụp ảnh/gắn ảnh bỏ ghi chú nền trùng (đã ghi lúc giữ).
   **Dòng `pending` cũ trước v18 không tự ghi bù nữa — Vận đơn xử lí tay ở
   màn hàng chờ.** Hiệu năng: đối chiếu claim chạy nền tối đa 15 giây/lượt
   không chặn bấm; đệm hồ `fresh=1` gộp 6 giây, Làm mới tay `fresh=2` đi ngay.

## Kiểm chứng đã chạy

- Harness client `~/workspace/kiem-tra-vitot-vn-v18/harness-client.cjs`
  (chạy lại sau backend): my-key GET mở nút; giữ 5 bấm = 1 ghi; giữ lỗi thẻ
  ở hồ + mở nút; hủy giữ 8/9 về hồ chung, 2 rời hẳn; hủy lỗi đơn vẫn của
  tôi; Đã nhận trực tiếp 0 hàng chờ; Hoàn lỗi không ghi kết quả.
  **ALL CLIENT HARNESS PASS.**
- Harness backend `~/workspace/kiem-tra-vitot-vn-v18/harness-backend.cjs`:
  server thật + POS giả MCP local + DB giả PGlite, không POS thật, không
  Key/PIN thật. 26 checks **ALL PASS**: my-key GET+POST; giữ 1 bấm = 1 ghi
  note POS, `posQueue` rỗng; giữ lỗi 502 hoàn claim giữ lại được; hủy giữ
  8/9/2 ghi đè "Đã hủy giữ" trong lượt bấm, 8/9 quay hồ giữ lại được, 2
  không quay hồ; hủy lỗi 502 giữ claim bấm lại thành công; giữ bấm liên
  tục 5 lượt = 1 ghi; Đã nhận POS 2→3 + phí ĐVVC 30.000 ghi thẳng, bấm
  liên tục 3 lượt = 1 ghi trạng thái; Hủy ghi dòng lý do trực tiếp +
  `pending-vandon`, POS giữ 2.
- `node --check backend/app-cu/server.js` đạt sau mỗi lô sửa.
- `npm run check` đạt: 525 file, registry 13 bộ phận.
- `npm run build` đạt: registry 13 bộ phận, 200 lượt màn; build tĩnh 80
  CSS + 448 JS vào `dist/` (không đẩy `dist/` theo quy trình).
- Chưa kiểm chứng: PC 1440/Mobile 390 thật, POS thật, Neon thật — chờ
  June nghiệm thu máy thật sau deploy. Harness backend chạy DB giả nên
  đường sổ Neon thật chưa được chứng minh bằng harness này.

## June nghiệm thu máy thật (sau deploy)

1. Ship có Key: giữ đơn 8 và 9 — bấm liên tục chỉ một lượt, thẻ sang Đơn
   của tôi, mở POS thấy đúng một dòng Ship trong ghi chú nội bộ.
2. Hủy giữ ở 8, 9, 2: thẻ rời Đơn của tôi ngay, POS ghi chú thành
   "Đã hủy giữ", đơn 8/9 quay hồ chung, đơn 2 không quay hồ; tải lại +
   đăng nhập lại vẫn đúng, không nhảy về Đơn của tôi.
3. Mạng yếu/POS lỗi: bấm giữ/hủy giữ/Đã nhận hiện thông báo ngắn, thẻ giữ
   nguyên, nút mở lại bấm thử được, không báo thành công giả.
4. Đã nhận ở POS 2: POS chuyển Đã nhận + phí ĐVVC có số ngay sau bấm.
5. Hủy/Hoàn: ghi chú POS có dòng lý do ngay, Vận đơn nhận thông báo.
6. Ship chưa Key: nút mờ chỉ xem, thông báo "Chưa có Key POS, liên hệ
   quản lí."
7. Giờ cao điểm hồ nhiều đơn: cuộn/bấm không giật mất chạm.

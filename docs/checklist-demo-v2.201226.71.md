# Checklist v2.201226.71

## Phân tích note / claim / owner
- June báo hồ chung vẫn hiển thị tất cả đơn; đơn có ghi chú Ship phải ẩn hồ chung, tên ai trả về Đơn của tôi người đó.
- Hồ 8/9 trước đây chỉ lọc claim app (`latestClaims`), không lọc `internalNote` POS. Claim thiếu/lệch mirror/alias nên đơn đã ghi `Ship: Tên - SĐT` vẫn lọt hồ chung.
- `Đã hủy giữ` không phải chủ đơn; note không đọc được trường `note` thì không đoán chủ.

## Phương án
- A (chọn): note Ship là nguồn chủ hiển thị; nhận diện duy nhất theo SĐT/tên chuẩn/alias, ẩn hồ chung, trả mine đúng người, sửa claim+sổ thiếu/lệch để chủ thao tác được. Note lạ/nhiều chủ vẫn ẩn hồ chung + diag, không trả nhầm.
- B (không chọn): chỉ ẩn theo note, không sửa claim — chủ thấy đơn nhưng hủy giữ/xác nhận có thể lỗi vì thiếu claim.
- C (không chọn): chỉ tin claim app — giữ nguyên lỗi June báo.
- Không dùng key Admin; không ghi POS trong lượt lọc hồ. Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật/POS thật.

## Đã sửa
- Backend `shipNoteOwnerOf`: parse `Ship: Tên - SĐT` và `Ship Tên`, bỏ `Đã hủy giữ`, khớp SĐT/tên bỏ dấu/alias duy nhất.
- Backend `shipNoteOwnerRepair`: claim thiếu/lệch được sửa nguyên tử + ghi sổ active; đồng bộ `myClaims` trước khi dựng mine.
- Pool/packing/waiting lọc cả claim cuối và `noteOwnerByOrder`; `poolDiag.hidden` thêm `noteOwnedIds/noteUnknownIds`.
- Client bỏ thẻ hồ có owner/claimedBy/holder/ship, đơn của chính mình chuyển mine; cache cũ của Ship khác không hiện hồ chung.

## Kiểm chứng local
- Logic/source mock: 10/10 đạt.
- npm run check: 518 file, registry 13 bộ phận.
- npm run build: 200 lượt màn, 75 CSS + 442 JS.
- Healthz local: version=v2.201226.71, legacyReady=true, legacyError="".

## Nghiệm thu
- [ ] Đơn ghi chú `Ship: Nguyễn Gia Bảo - SĐT`: không hiện Đang đóng/Chờ chuyển của Ship khác, hiện Đơn của tôi của Bảo.
- [ ] Đơn ghi chú tên Chiến/Sơn/Hoàng/Dần: trả đúng Đơn của tôi từng người, Admin/Vận đơn thấy đúng người giữ.
- [ ] Đơn `Đã hủy giữ` hoặc chưa ghi chú Ship: hiện hồ chung mã cao xuống thấp.
- [ ] Chủ đơn hủy giữ/xác nhận được sau khi app sửa claim theo note; không hồi sinh ở hồ chung.

# Checklist v2.221226.35 — Neon Ship down, hủy giữ không về hồ (252467/252432)

## Nguyên nhân gốc (17:20–17:22 22/12/2026)

- healthz Neon Ship down 3.001ms = trần chờ kết nối pool Ship 3 giây;
  Kho/Sale/Nhân viên ok. Probe dùng chung pool truy vấn, đệm lỗi 15 giây.
- Hủy giữ: POS ghi "Đã hủy giữ" xong, ghi sổ Neon lỗi → máy chủ trả
  503 giữ nguyên claim; qua được sổ thì refresh Neon kiểm chứng lại
  có thể hồi sinh claim/timeout. Đơn không về trạng thái cũ.
- Hồ chung lọc bỏ mọi đơn có chủ trong ghi chú POS
  (`!noteOwnerByOrder.has`), kể cả Ship vừa hủy giữ mà ghi chú/đệm
  còn dòng Ship cũ → 252467/252432 biến mất khỏi hồ Ship lẫn Giám
  sát Admin (tìm tháng này 0, hồ Admin 0; 252412 vẫn khớp).

## Bản sửa

- Hủy giữ ghi POS xong (kể cả clear_pending đã gửi ghi): nhả claim
  RAM + tombstone ngay, đơn 8/9 về hồ chung, đơn 2 rời Đơn của tôi,
  không phụ thuộc Neon Ship; sổ hủy giữ + clear_pending + hủy hàng
  chờ cũ ghi bù idempotent (`unclaim-ledger`, source_key claim),
  đáp `ledgerPending`. Bỏ 503 giữ claim và refresh Neon sau xóa.
- Hồ 8/9: chỉ ẩn đơn chủ ghi chú còn hiệu lực/ship ngoài/không nhận
  diện (`noteHiddenIds`); đơn vừa hủy giữ hiện lại hồ chung Ship +
  Giám sát Admin thấy, không hồi sinh claim.
- Tra sổ trước hủy giữ/giữ đơn/trước xác nhận có trần 1,2–1,5 giây;
  giữ/xác nhận ghi POS bằng key riêng vẫn chạy khi Neon Ship down,
  sổ/ví ghi bù chống trùng, ví cộng một lần như cũ.
- Probe: đệm lỗi 5 giây (ok 15 giây), trần probe Ship 3,5 giây,
  single-flight sẵn có không xếp hàng chiếm pool.

## Kiểm chứng

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.35/harness.mjs`:
  13 PASS, 0 FAIL (252467/252432 giả lập về hồ, ship khác/ship ngoài
  vẫn ẩn, Neon down hủy giữ 200 nhả claim + ghi bù chống trùng, POS
  lỗi giữ claim, ví một lần, kiểm tra code thật).
- Chưa push, chưa nghiệm thu máy thật: June/Ship hủy giữ đơn 8/9
  lúc Neon Ship chậm, đơn hiện hồ chung + Giám sát, POS thấy
  "Đã hủy giữ + giờ"; giữ/xác nhận đơn 2, ví COD một lần.

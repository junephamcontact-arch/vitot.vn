# CHECKLIST v2.201226.35 — SỬA GỐC AUDIT (LOCAL, CHƯA ĐẨY, CHƯA DEPLOY)

Ngày: 20/12/2026. Phạm vi: sửa local một đợt theo audit, giữ nguyên
giao diện đã khóa (chỉ chức năng/logic/dữ liệu/phân quyền trên
component sẵn có). Không dữ liệu thật, không đẩy GitHub, không
deploy. June chưa nghiệm thu máy thật.

## Nguyên nhân gốc và đã sửa

1. **P0 Đặt lại dữ liệu demo**: nút/panel/tìm kiếm/handler/reset
   còn trong source, lớp sau chỉ che UI. Đã gỡ tận source
   (0354/0375/0377/0286/0287/0411): không còn `demo-reset`,
   `resetDemoData`, `INITIAL_STATE` trong bundle.
2. **Shared-state toàn cục last-writer-wins**: client gửi toàn
   snapshot, mọi user ghi mọi khóa. Nay patch theo khóa đã đổi
   (`patchVersion:2`, `patch.shared/sharedCells/private`,
   `baseVersions`), máy chủ kiểm chủ sở hữu/quyền theo khóa
   (tài chính Thu ngân/Kế toán, MKT, Shopee, lịch/COD theo ô
   người), version từng khóa/ô chống ghi đè cũ, khóa bị từ chối
   trả `current` để client hoàn đúng khóa/ô. Client cũ gửi
   snapshot bị 409 `PATCH_REQUIRED`. Xóa rỗng `[]/{}`/ô `del`
   thắng bản cũ (có version thì rỗng là xóa thật). Cắt payload:
   validate toàn bộ patch trước khi mutate, khóa quá lớn/quá sâu
   trả 413 rõ khóa, không cắt im lặng, không mutate nửa patch.
3. **Báo OK trước bền**: mọi mutation workflow (order/weigh/
   contract/payroll/leave/proposal/improvement/actions/settings/
   schedule-policy/record) chờ `connSaveAndWait`, lỗi trả 503.
   Shutdown flush realtime + store + metrics (trần 8 giây) trước
   khi đóng. Idempotent trùng chỉ OK khi đã bền và đúng chủ.
   `connSave()` còn lại chỉ ở đường nền/audit/normalize.
4. **Mutate trước validate**: contract/payroll/leave validate
   toàn bộ fields trước khi unshift/gán; số lương chuỗi không
   chứa chữ số bị từ chối thay vì nuốt thành 0. Lỗi không để
   bản ghi ma.
5. **CTE ghi bị retry**: `sqlIsReadOnly` (server) +
   `sqlIsReadOnly35` (backend cũ): `WITH...INSERT/UPDATE/DELETE`,
   `EXPLAIN ANALYZE` là ghi, không retry/fallback; chỉ
   SELECT thuần mới đọc.
6. **Giám đốc lọt quyền**: Giám đốc không ghi HCNS (`hrWrite`
   chỉ HCNS/Admin thật, vẫn duyệt nghỉ từ 3 ngày), không mở CRUD
   Neon thô kể cả GET rows. Sanitize cột chứa
   `pin/token/secret/password/hash/...` theo chứa từ khóa
   (`pin_encrypted`, `token_value` bị lọc; `pinStatus` giữ),
   không `SELECT *`/`RETURNING *` cột nhạy cảm.
7. **`wfPublic` lộ đơn khách**: orders chỉ bộ phận liên quan
   (Sale/Kho/Vận đơn/Ship/Thu ngân/Kế toán/Shopee/Admin/Giám
   đốc/Quản trị), Ship thường chỉ đơn của mình/chưa gán; weigh
   Sale/Kho; lịch/chấm công theo mình/bộ phận/HCNS; shared-state
   lọc theo quyền đọc từng khóa.
8. **Realtime**: máy chủ đọc `?since=` + `Last-Event-ID`, lỡ
   event ngoài vòng đệm gửi `resync` để client bù chọn lọc;
   shared-state delta kèm `keys`, audience theo quyền đọc khóa
   (không broadcast `*`); thêm scope `cod` (Thu ngân/Kế toán/
   Vận đơn/Ship nạp `db.ship`+workflow đúng màn COD/đối soát),
   `connections` (Admin/Giám đốc/Quản trị), `runtime-policy`
   khi đổi business settings. Client `relevant` bổ sung Thu
   ngân/Kế toán/Vận đơn/Ship, Kế toán nhận delta payroll
   (ACL `hr.payroll` cho Kế toán/Kế toán tổng hợp).
9. **Toast thành công trước API**: lớp 0442 giữ toast ok của
   form/act tới khi mọi POST của thao tác xong; API lỗi thì bỏ
   toast ok, giữ toast lỗi. `persist()`/`syncWorkflow()` trả
   promise, lỗi API kèm `e.body` để hoàn khóa bị từ chối.
10. **Client chưa nối HCNS**: lớp 0442 nối contract-upsert
    (sửa hợp đồng/hồ sơ/gia hạn), payroll-upsert (sửa lương),
    payroll-close (chốt/mở lại kỳ kèm lý do), proposal-create/
    prepare/decide (mã đề xuất thêm hậu tố duy nhất, map trạng
    thái + money khi nạp), improvement-delete (nút Xóa cùng
    component cho người gửi/người duyệt, xác nhận rồi mới gọi,
    toast sau API).

## Kiểm chứng local (stub TEST, không dữ liệu thật)

- `npm run check`: đạt (509 file, registry 13 bộ phận).
- `npm run build`: đạt, 437 file JS; bundle không còn
  `demo-reset`/`resetDemoData`, hiện `v2.201226.35`.
- Test stub HTTP local (upstream giả lập user TEST, store
  `/tmp`, tắt background, không Neon/POS): **28/28 pass** —
  quyền khóa tài chính, stale version, xóa rỗng, wfPublic lọc,
  snapshot cũ 409, ô codPaid theo chủ, truncation 413 không
  mutate nửa patch, contract/payroll validate, Giám đốc 403
  HCNS, proposal idempotent/chủ/prepare/decide, improvement
  delete chủ/người khác, realtime `?since` phát lại delta
  codPaid cho Thu ngân và không broadcast Sale.
- Test unit: **17/17 pass** — CTE ghi/đọc, sanitize cột biến
  thể, toast gate (API lỗi bỏ toast ok, toast chỉ sau API OK).
- Giới hạn: chưa test trên Neon/POS thật, chưa test máy thật
  PC/Mobile, chưa kiểm chứng shutdown flush dưới tải thật.

## June nghiệm thu máy thật (sau khi June chốt đẩy/deploy)

- [ ] Cài đặt Admin không còn khối/nút đặt lại dữ liệu, tìm
      kiếm cài đặt không còn mục đó.
- [ ] Hai máy sửa cùng khóa lịch/COD: máy cũ không ghi đè máy
      mới, báo lỗi rõ và hoàn đúng ô.
- [ ] Sale không sửa được số Thu ngân/Kế toán/MKT/Shopee;
      Thu ngân/Kế toán thấy COD cập nhật không tải lại trang.
- [ ] Xóa hết một danh sách rồi tải lại: vẫn trống, không
      sống lại.
- [ ] Form hợp đồng/lương/đề xuất: toast thành công chỉ hiện
      sau khi lưu xong; tắt mạng thử một lần thấy toast lỗi,
      không thấy toast thành công giả.
- [ ] Giám đốc: duyệt đề xuất/nghỉ dài được, không sửa được
      hợp đồng/lương, không mở được dữ liệu Neon thô.
- [ ] Đóng góp cải tiến: người gửi xóa được đóng góp của mình
      sau xác nhận; người khác không xóa được.

## Còn chờ June chốt

- Từ chối đề xuất trên UI hiện không có ô lý do: client gửi lý
  do mặc định "Giám đốc từ chối trên app". June chốt có cần ô
  nhập lý do riêng không (đổi giao diện nên chưa tự thêm).
- Kỳ lương client suy từ tiêu đề màn (12/2026); khi mở kỳ mới
  cần June chốt cách chọn kỳ trên màn lương.
- Chưa đẩy GitHub/deploy theo lệnh đợt này; June chốt mới đẩy.

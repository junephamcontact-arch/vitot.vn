# Checklist v1.201226.50 — Tắt kiểm soát thiết bị là đăng nhập mọi tài khoản, máy dùng chung

## Nguyên nhân gốc (v49 tắt vẫn chặn Hoàng Thị Quỳnh)

- Tài khoản June dept `quantri` + vai trò Admin, cờ `admin=false` bị ACL cũ (`user.admin || dept==='admin'`) chặn ở `/api/settings` và đường snapshot: lần tắt không bao giờ thành cài đặt explicit.
- Client POST `/api/settings` không gửi header `x-vitot-request` mà server bắt buộc: lưu Bảo mật explicit luôn 403 kể cả Admin thật.
- Snapshot incidental từ màn/thiết bị khác mang `deviceRegister:true` mặc định/cũ, `updatedAt` mới hơn snapshot đã tắt, thắng theo mốc thời gian và hồi sinh chặn thiết bị.
- Cache đồng bộ 60 giây + cache kết quả đăng nhập bị chặn giữ kết quả cũ qua lần đổi công tắc/backend spawn lại.
- UI công tắc chỉ đọc snapshot, không nạp giá trị server đã giải quyết.

## Đã sửa — một nguồn sự thật

- Cài đặt hệ thống explicit (`devicePolicyUpdatedAt>0`, chỉ ghi khi Admin-like thật lưu Bảo mật) thắng tuyệt đối; snapshot không bao giờ lật explicit.
- Chưa có explicit: snapshot Admin/Quản trị từng tắt (`false`) thắng mọi snapshot `true` incidental, tự chữa thành explicit khi đồng bộ — June không phải gạt lại công tắc đang tắt. Bật lại phải lưu Bảo mật thật.
- `isAdminLike` (gồm June Quản trị + vai trò Admin) sửa được Cài đặt hệ thống và đồng bộ snapshot `settings-save`; snapshot incidental không ghi explicit.
- Client luôn gửi `x-vitot-request: 1`; nạp `devicePolicy` đã giải quyết từ `/api/settings` vào state/draft, công tắc hiện đúng giá trị backend áp.
- Đồng bộ công tắc xuống backend trước mọi đăng nhập (trước cache lượt thử), bỏ cache bỏ-qua 60 giây; kết quả `DEVICE_BLOCKED` không đệm. Backend lỗi ghi bền settings vẫn áp giá trị bộ nhớ, trả `persisted:false`.
- `/healthz` thêm `devicePolicy {deviceRegister, source}` để kiểm live không cần đăng nhập.
- Tắt = bỏ chặn thiết bị chính mọi tài khoản (kể cả máy của tài khoản khác, lượt từng bị chặn/gỡ, máy dùng chung), không gắn thiết bị mới, không sinh cờ thiết bị; chấm công cùng cổng `enforceDevicePolicy` tôn trọng tắt.

## Kiểm thử local

- Đúng ca June (dept `quantri`, vai trò Admin, `admin=false`): Quỳnh/A Lan bị chặn 403 PC + Mobile trên máy chủ máy → June tắt qua snapshot `settings-save` → snapshot incidental `true` mới hơn không lật → Quỳnh/A Lan vào 200 PC + Mobile + thiết bị mới, Admin/June máy chung 200, đúng bộ phận Sale.
- June GET `/api/settings` 200 `devicePolicy:false`; POST không header 403, có header bật lại → Quỳnh 403, tắt lại → 200; healthz `devicePolicy:false/system`.
- Restart cùng kho: explicit tắt còn, backend tươi tự chữa trước đăng nhập, Quỳnh/A Lan máy chung 200.
- Kho mới chỉ tắt thời snapshot + snapshot `true` mới hơn: Quỳnh 200, healthz tắt/system (tự chữa explicit).
- Trình duyệt PC 1440×900 + Mobile 390×844 màn Bảo mật: snapshot cũ `true` nhưng công tắc hiện Tắt theo server, header đúng, không tràn ngang, 0 lỗi console.
- `npm run build` + `npm run check` đạt 443 file, 13 bộ phận, 187 lượt màn. Log không chứa PIN test.
- Báo cáo: `~/workspace/kiem-tra-vitot-vn-v50/report.json`, ảnh PC/Mobile cùng thư mục.

## Nghiệm thu June

- [ ] Hoàng Thị Quỳnh đăng nhập ngay trên máy đang bị chặn (PC + điện thoại), không cần gạt lại công tắc.
- [ ] A Lan + tài khoản khác đăng nhập máy dùng chung được khi công tắc đang tắt.
- [ ] Cài đặt → Bảo mật hiện Đăng ký thiết bị = Tắt; `/healthz` hiện `devicePolicy.deviceRegister:false`.
- [ ] Chỉ bật lại Đăng ký thiết bị khi muốn áp lại thiết bị chính.

# AUDIT CODE THỪA — 28/12/2026 (v5.281226.53)

## Bằng chứng đã kiểm tra
- 565 file JS/CSS trong `src/` đều có tham chiếu trong `docs/source-manifest.json`, `tools/build-static.mjs` hoặc `tools/check-source.mjs`: **0 file ứng viên không dùng**.
- 66 cặp file trùng SHA-256 trong các lớp màn hình/layer. Đây là lớp ghi đè theo thứ tự build; file trùng có thể cố ý áp lại định nghĩa sau các lớp trung gian. **Chưa xóa** vì xóa một bản có thể đổi cascade/route/giao diện, nhất là Ship/Kho đang khóa.
- `/api/legacy/*` và handler trong `backend/app-cu/server.js` còn là đường vận hành thật của Ship/Vận đơn/Kho cân; chưa xóa/chuyển trong đợt bandwidth.
- Ảnh đăng nhập PNG cũ không còn được tham chiếu sau khi chuyển WebP; build không đưa PNG vào `dist/` nữa. Source PNG giữ để rollback, xóa hẳn để đợt riêng có June duyệt vì mỗi lần xóa qua GitHub tạo thêm deploy.

## Đã dọn an toàn trong đợt này
- Bỏ tải nền JS/CSS bản mới trên mọi máy.
- Bỏ preload hero; ảnh đăng nhập PNG 216.018 byte → WebP 91.034 byte.
- Bundle không chèn banner đường dẫn từng file; nén sẵn Brotli 11/gzip 9 lúc build.
- Cache ảnh/brand/vendor 30 ngày; ETag/304 nhận cả weak/list/`*`.

## Đợt sau cần June duyệt riêng
1. P2: gộp helper legacy/root trùng sau khi có test tham chiếu động.
2. P3: giảm `/api/legacy/*` theo từng module, không chạm Ship/Thu ngân/Kho cân khi chưa có checklist máy thật.
3. P4: gỡ wrapper/layer chồng lớp theo từng phòng ban, đối chiếu ảnh PC/Mobile trước/sau.
4. Split `app.js` theo bộ phận: giảm tải ban đầu lớn nhưng rủi ro route/hoisting cao, cần đặc tả + nghiệm thu riêng.

## Đợt dọn v5.281226.53 — 65/66 cặp trùng SHA
- Chạy bundle v52 trong VM với DOM stub, snapshot toàn cục/state/registry/function source: hash `18f07146d930b3c86734c04609ffaf8a12d84c2909a8ef4c001ad2a6eb21505c`.
- Bỏ riêng từng bản sao thứ hai: 65 cặp cho snapshot giống hệt; bỏ đồng thời cả 65 vẫn giống hệt.
- Đã gỡ 65 file bản sao khỏi manifest/module/registry docs và xóa source: giảm 130.833 byte JS thô trước nén.
- Giữ 1 cặp `0138/0222-lop-cap-nhat.js` vì bản sao thứ hai bọc lại `CUSTOM.mySchedule`, snapshot khác; không xóa để tránh đổi giao diện/lịch Sale.
- P2 helper/P3 legacy/P4 wrapper còn lại làm đợt riêng theo module, không chạm Ship/Vận đơn/Thu ngân/Kho cân trong đợt này.
- P2/P4 nhỏ: xóa bản chết `handleAuth` trùng nguyên văn + export trùng, bản chết `isPrivateIp` legacy (bản sau thắng hoisting), stub `db4Track` 0 call site; gộp `neonDayKey/neonBytes` vào `backend/shared/metrics.js`; alias `LEGACY_DEPT_ENDPOINTS` thay bảng liệt kê lại 13 khóa.
- P3 `/api/legacy/*` giữ nguyên: client còn 193 tham chiếu, state/deps vẫn ở legacy/root. P4 `createHandlers/ROUTES/dispatchHandlers` để đợt riêng vì chạm contract 13 module gồm Ship/Kho.

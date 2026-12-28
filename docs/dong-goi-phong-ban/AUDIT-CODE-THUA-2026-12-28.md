# AUDIT CODE THỪA — 28/12/2026 (v5.281226.52)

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

# Checklist v2.221226.28 — Admin hủy giữ đơn cho Ship

June lệnh qua CẤP CAO 16:27 22/12/2026. Local, chưa push/deploy. Nền v27 tối ưu Ship không webhook giữ nguyên. Không tự hủy các đơn ví dụ Đỗ Văn Chiến đang giữ.

## Chuẩn v28
- Nút **Hủy giữ** nhỏ gọn bo 10px trong Giám sát Ship, cạnh đơn đang giữ của 5 Ship nhà (chi tiết Đang giữ/Tổng), ở nguyên giao diện Admin, khóa giao diện.
- Bấm hiện hộp xác nhận nêu mã đơn + tên Ship; Admin xác nhận mới chạy; một thao tác một lệnh, khóa bấm đúp cả nút lẫn hộp xác nhận.
- Máy chủ ghi đè dòng Ship trên POS thành **Đã hủy giữ + giờ** bằng key riêng của Ship đang giữ; đọc lại đúng một đơn kiểm chứng mới nhả claim.
- Key Ship thiếu/lỗi/chưa có quyền sửa đơn: báo rõ nguyên nhân cho Admin, claim giữ nguyên, không tự dùng key Admin.
- Đơn 8/9 quay hồ chung, đơn 2 rời Đơn của tôi; giữ thẻ trong đệm hồ để delta phát ngay cho 5 Ship, không chờ lượt kéo POS kế tiếp.
- Nhật ký: Admin nào hủy giữ cho Ship nào, mã đơn, giờ, kết quả; lỗi ghi cũng có nhật ký giữ nguyên claim.

## Kiểm chứng
- Harness `~/workspace/kiem-tra-vitot-vn-v2.221226.28/harness.mjs` ALL PASS 17: key Ship đang giữ; ghi đè kiểm chứng trước xóa claim; lỗi quyền báo rõ + claim giữ; thiếu key không dùng key Admin; hộp xác nhận mã + tên Ship; chưa xác nhận chưa ghi; bấm đúp 1 ghi; thành công quay hồ; thất bại không báo giả; delta đơn 9 vào hồ chung/rời Đơn của tôi, đơn 2 rời Đơn của tôi không vào hồ; nút bo 10px chỉ đơn đang giữ Ship nhà.
- `npm run check` đạt 525 file/13 bộ phận; `npm run build` đạt 200 lượt màn.
- Chưa nghiệm thu PC/Mobile/POS thật; chưa hủy đơn thật nào.

## Nghiệm thu thật (June/Admin)
1. Giám sát Ship → chi tiết Đang giữ của một Ship → Hủy giữ một đơn 8/9: hộp xác nhận đúng mã + tên, POS thành Đã hủy giữ + giờ, đơn quay hồ chung, Ship khác giữ được.
2. Hủy giữ đơn Đã gửi hàng: đơn rời Đơn của tôi của Ship, không vào hồ chung.
3. Ship chưa có key/chưa quyền sửa đơn: báo rõ, đơn vẫn ở Ship đó.
4. PC + Mobile nút không tràn, bấm đúp chỉ một lượt.

## File đẩy
backend/app-cu/server.js, src/app/data/0423-giam-sat-ship-hom-nay.js, package.json, src/config/app-config.js, index.html, README.md, docs/cau-truc-man-route-quyen.md, docs/checklist-demo-v2.221226.28.md (+ src/config/screen-registry.js nếu khác GitHub). Không đẩy dist/.

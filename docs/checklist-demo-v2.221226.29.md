# Checklist v2.221226.29 — Giữ đơn chỉ thành công khi POS có tên Ship

June báo qua CẤP CAO 16:30 22/12/2026: Ship ấn giữ đơn mà ghi chú POS không có tên. Local, chưa push/deploy. Nền v28.

## Nguyên nhân gốc
- Đáp ghi POS vọng lại ghi chú có tên được tính thành công, không đọc lại đơn: POS trả vọng nhưng không lưu thì app vẫn báo đã giữ, ghi chú thật không có tên.
- Nhánh claim cũ/đua claim ghi chú lỗi chỉ báo 502, claim vẫn ở Đơn của tôi.
- Thiếu dòng tên Ship (untracked) vẫn qua thành giữ thành công.

## Chuẩn v29
- Một lượt ghi duy nhất bằng key riêng từng Ship, khóa bấm đúp client + khóa ghi theo đơn máy chủ.
- Giữ thành công chỉ khi đọc lại đúng một đơn thấy đúng một dòng `Ship: tên Ship - SĐT`, không dòng trống đầu; giữ ghi chú bộ phận khác, ghi đè dòng Ship cũ/Đã hủy giữ thành tên mới.
- Ghi lỗi/đọc lại không thấy tên/thiếu quyền: hoàn claim, đơn ở hồ chung, báo ngắn **Chưa giữ được, thử lại.**, không hiện đã giữ, không delta giả. Nguyên nhân quyền key ghi rõ trong nhật ký Admin.
- Nhật ký giữ: mã đơn, Ship, giờ, kết quả ghi/đọc lại, mã lỗi rút gọn, không secret.

## Kiểm chứng
- Harness `~/workspace/kiem-tra-vitot-vn-v2.221226.29/harness.mjs` ALL PASS 15: một lượt ghi, đáp vọng không tính ok, đọc lại đúng một dòng, đệm thẻ không tính, thiếu tên lỗi, key thiếu quyền báo rõ, key riêng từng Ship, hoàn claim mọi nhánh, khóa bấm đúp, POS bỏ qua ghi chú không thành công.
- `npm run check` đạt 525 file/13 bộ phận; build đạt. Chưa nghiệm thu POS/máy Ship thật, không ghi POS thật.

## Nghiệm thu thật (June/Ship)
1. Ship giữ một đơn 8/9 thật: app báo đã giữ, mở POS đúng mã đơn thấy ghi chú nội bộ đúng một dòng Ship: tên - SĐT, ghi chú cũ còn nguyên.
2. Ship chưa quyền sửa đơn giữ thử: app báo Chưa giữ được, thử lại; đơn vẫn ở hồ chung, không vào Đơn của tôi; Admin xem nhật ký thấy mã quyền key.
3. Bấm đúp giữ: chỉ một lượt ghi, một dòng Ship trên POS.
4. PC + Mobile giữ/hủy giữ không tràn, không nháy.

## File đẩy
backend/app-cu/server.js, package.json, src/config/app-config.js, index.html, README.md, docs/cau-truc-man-route-quyen.md, docs/checklist-demo-v2.221226.29.md (+ src/config/screen-registry.js nếu khác GitHub). Không đẩy dist/.

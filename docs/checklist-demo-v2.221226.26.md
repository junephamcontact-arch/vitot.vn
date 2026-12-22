# Checklist v2.221226.26 — Hủy giữ ghi đè Đã hủy giữ + giờ, tối ưu đường truyền

June chốt 16:15 22/12/2026. Local, chưa push/deploy.

## Vì sao mấy hôm nay thao tác không thành công (bằng chứng code)
- Xóa trắng ghi chú: POS có thể bỏ qua note rỗng; đã bỏ từ v63, ghi đè Đã hủy giữ.
- Đọc lại kiểm chứng cũ: đọc một đơn không được thì kéo list hồ 8/9/2 bằng 2 key (tối đa 6 lượt list) — chậm, timeout, kết luận lỗi dù ghi đã chạm POS.
- Ghi thử tối đa 2 lượt/lần bấm + xóa toàn bộ đệm hồ sau ghi → 5 Ship kéo lại POS.
- Claim chỉ xóa sau khi POS kiểm chứng cleared (giữ nguyên, đúng chuẩn); ghi lỗi giữ claim, không nhả giả.

## Chuẩn v26
- Ghi đè đúng một dòng Ship thành `Đã hủy giữ HH:mm` (giờ Việt Nam) bằng key riêng Ship hủy, một lượt ghi duy nhất, khóa bấm đúp theo đơn.
- Đọc lại đúng một đơn kiểm chứng mới nhả claim/báo thành công; không kéo list hồ.
- Ghi/đọc lại lỗi: giữ Đơn của tôi, báo ngắn thử lại.
- Thành công: đệm hồ dùng chung cập nhật tại chỗ + delta rev cho 5 Ship; 8/9 quay hồ chung, 2 rời Đơn của tôi không quay hồ chung; Ship khác giữ tiếp ghi đè tên mới.
- Không xóa trắng, không dòng trống đầu, ghi chú bộ phận khác giữ nguyên.

## Số lượt gọi POS hủy giữ trước/sau
- Trước: 1–2 ghi + đọc một đơn 2 key + fallback tối đa 6 list hồ + xóa đệm (5 Ship kéo lại).
- Sau (harness): bấm đúp = 1 ghi, 0 list, đọc lại một đơn; delta đổi 1 đơn 21.952B → 1.946B.

## Kiểm chứng
- Harness v26 ALL PASS: hủy 8/9/2 ghi đè kèm giờ, giữ ghi chú Sale, bấm đúp 1 ghi, ghi lỗi giữ claim, 8 quay hồ chung, 2 rời hẳn, Ship khác ghi đè tên mới, hồi quy v25 (hồ chung 1 lượt kéo 8/9/2, xác nhận, Neon down).
- npm run check 525 file/13 bộ phận; build 200 lượt màn đạt.
- Chưa nghiệm thu máy Ship/POS thật: quyền sửa đơn từng key Ship vẫn là điểm quyết định trên POS thật.

## File đẩy
backend/app-cu/server.js, package.json, src/config/app-config.js, index.html, README.md, docs/cau-truc-man-route-quyen.md, docs/checklist-demo-v2.221226.26.md (+ src/config/screen-registry.js nếu khác GitHub). Không đẩy dist/.

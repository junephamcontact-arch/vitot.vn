# CHECKLIST v2.221226.19 — Ghi chú Ship trả về Đơn của tôi, SĐT riêng ẩn hồ (22/12/2026)

## June chốt
- Đơn ghi chú nội bộ POS có dòng `Ship: <tên> - <SĐT>` thì trả về Đơn của tôi của đúng Ship đó để xác nhận, ẩn khỏi hồ chung.
- Ghi chú chỉ có một dòng SĐT Việt Nam đứng riêng = đã book ship ngoài: ẩn luôn khỏi hồ chung Ship nhà, không trả về Đơn của tôi của Ship nhà nào.
- Ưu tiên: dòng Ship tên Ship nhà → Đơn của tôi đúng người; chỉ SĐT riêng → ẩn hẳn; Đã hủy giữ → hồ chung.

## Lỗ hổng gốc đã chứng minh
1. Chỉ quét hồ Đang đóng hàng (8)/Chờ chuyển hàng (9) để nhận diện chủ theo ghi chú. Đơn ĐÃ GỬI HÀNG (2) có tên Ship mà claim Neon thiếu không vào hồ, không vào Đơn của tôi, Ship không xác nhận được.
2. Claim vừa sửa từ ghi chú trong lượt đọc có thể chưa bền vào gương claim đọc lại ở cuối lượt; bộ lọc cuối `mineFinal` dựa gương đó nên lọc mất thẻ khỏi Đơn của tôi dù ghi chú POS đã có tên Ship (harness tái hiện: noteOwned đủ, mine rỗng).
3. Danh sách POS xin `fields` mà đáp thiếu trường `note` thì không đọc lại không-fields, nhận diện chủ/SĐT ship ngoài bị bỏ qua.
4. Chưa có quy tắc SĐT đứng riêng = ship ngoài.

## Đã sửa (`backend/app-cu/server.js`)
- Quét thêm đơn ĐÃ GỬI HÀNG (2) giới hạn 3 trang mới nhất, đệm/gộp lượt như hồ 8/9, chỉ để nhận diện chủ theo ghi chú và dựng Đơn của tôi (đơn 2 hiện 4 nút xác nhận), không hiện vào hồ chung. Đơn đã có kết quả/tombstone vẫn bị loại, không hồi sinh.
- Claim đối chiếu từ ghi chú trong chính lượt đọc được gộp vào nguồn claim cuối; ghi chú POS là nguồn bền qua tải lại/đăng nhập lại.
- Thiếu trường `note` trong đáp fields → đọc lại trang không fields.
- Dòng SĐT Việt Nam đứng riêng (10 số bắt đầu 0, khoảng trắng/dấu chấm/gạch, +84) → ship ngoài, ẩn hồ chung, không vào Đơn của tôi. SĐT trong câu dài, mã đơn, số tiền, ghi chú cân kg không ẩn nhầm. Có dòng Đã hủy giữ → quay hồ chung. Có dòng Ship tên Ship nhà → thắng quy tắc SĐT.
- Giữ nguyên chốt v18: ghi thẳng POS bằng Key Ship riêng, bỏ hàng chờ, khóa giao diện.

## Kiểm chứng
- Harness backend POS giả `~/workspace/kiem-tra-vitot-vn-v19/harness.cjs` (SĐT giả, POS list cố tình thiếu `note` khi xin fields): ALL PASS 20 checks — đơn 8/2 ghi chú Ship A không claim Neon về đúng Đơn của tôi A, đơn 2 `resultReady`; đơn ghi chú Ship B chỉ vào mine B; hồ chung ẩn đơn có Ship A/B và SĐT đứng riêng/+84; SĐT trong câu dài, Đã hủy giữ, ghi chú kg/mã/tiền vẫn ở hồ chung; tải lại bền.
- `npm run check` và `npm run build`: xem báo cáo bàn giao kèm bản.

## June nghiệm thu máy thật
1. Mở Ship Hoàng/Sơn: đơn POS ghi chú có tên mình ở 8/9/2 phải nằm Đơn của tôi, không nằm hồ chung; đơn 2 bấm được 4 nút kết quả.
2. Đơn ghi chú chỉ một dòng SĐT: không thấy ở hồ chung lẫn Đơn của tôi.
3. Đơn Đã hủy giữ: quay hồ chung.
4. Đăng nhập lại vẫn đúng như trên.

## File cần đẩy
- `backend/app-cu/server.js`
- `package.json`, `src/config/app-config.js`, `index.html`, `README.md`, `docs/cau-truc-man-route-quyen.md`, `docs/checklist-demo-v2.221226.19.md`
- Không đẩy `dist/`.

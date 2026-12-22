# CHECKLIST v2.221226.20 — Neon Ship timeout chập chờn (22/12/2026)

## Bằng chứng
- Healthz: 14:14 Ship down timeout 15.002ms, 14:15 hồi 302ms, 14:19 down 15.092ms, 14:20 down 14.999ms, 14:21 hồi 447ms. Kho/Sale/Nhân viên 1–503ms. Timeout đúng ~15 giây = `connectionTimeoutMillis` của pool.

## Nguyên nhân gốc (code)
1. **Khóa ghi chú Ship mượn client pool truy vấn**: `shipPosOrderWriteLock` lấy client từ pool Ship (max 4) + `pg_advisory_lock`, giữ suốt lượt gọi POS ghi ghi chú (nhiều giây/lượt, repair hồ nhiều đơn). Bốn lượt chồng nhau cạn pool → probe `SELECT 1`, hồ, ví xếp hàng đúng 15 giây rồi `timeout expired`. Neon khác không có khóa này nên khỏe.
2. **Một timeout thoáng bật cầu tạm ngay**: `dbQuery` gọi `activateEmergency` cho mọi lỗi kết nối, `deptDown.ship` khóa mọi truy vấn Ship tới khi probe gỡ — lỗi DB dễ bị suy thành chưa giữ/chưa kết quả.
3. Probe không single-flight/đệm ở tầng backend, chờ pool không trần riêng; đối chiếu claim toàn sổ chạy nền mỗi 15 giây; client transaction lỗi trả client hỏng về pool; mở advisory lock lỗi vẫn trả client còn giữ khóa về pool.

## Đã sửa
- Khóa advisory dùng **pool riêng** max 4, chờ tối đa 3 giây; không lấy được khóa thì chạy khóa RAM như cũ. Pool truy vấn không còn bị khóa ghi chú chiếm. Mở khóa lỗi thì hủy client.
- Pool truy vấn 4 Neon: max 6, chờ kết nối tối đa 8 giây, idle 30 giây, query/statement timeout 20 giây.
- Timeout/kết nối thoáng: câu đọc thử lại một lần sau 0,4 giây, hỏng nữa mới cầu tạm; chỉ quota/too-many-connections cầu tạm tức thì. Câu ghi không chạy lại.
- Probe `SELECT 1`: single-flight theo bộ phận, đệm kết quả 15 giây, trần 7 giây, client về muộn bị hủy không rò; probe 4 Neon song song.
- Đối chiếu claim nền giãn 15 → 60 giây/lượt. Transaction lỗi kết nối hủy client.
- Màn Ship lỗi tải: giữ dữ liệu màn cũ, hiện “Chưa tải được, thử lại.”, không suy chưa giữ/chưa kết quả, không đẩy đơn về hồ. Nghiệp vụ Ship v18/v19 giữ nguyên, khóa giao diện.

## Kiểm chứng
- Harness pool `~/workspace/kiem-tra-vitot-vn-v20/harness-pool.cjs`: ALL PASS 12 — mô phỏng cũ 4 khóa cạn pool probe timeout, mới probe ngay; 100 lượt lỗi không rò client; probe chồng gộp 1 lượt; bất biến code.
- Hồi quy lọc ghi chú POS (harness v19 chạy lại trên v20): ALL PASS 20 — đơn tên Ship A/B về đúng Đơn của tôi kể cả ĐÃ GỬI HÀNG hiện 4 nút, đơn chỉ SĐT ẩn hồ Ship nhà, Đã hủy giữ quay hồ chung, tải lại bền.
- `npm run check` đạt 525 file/13 bộ phận; `npm run build` đạt 200 lượt màn.

## Nghiệm thu sau deploy (chưa đóng lỗi tới khi June nghiệm thu máy Ship thật)
1. Healthz 3 mốc cách nhau 5 phút: Neon Ship ok, không timeout; Kho/Sale/Nhân viên khỏe.
2. Đo lag mở hồ/Đơn của tôi/ví COD, giữ, hủy giữ 8/9/2, Đã nhận + phí + COD, ảnh bill; bấm đúp không trùng; chưa Key chỉ xem.
3. Đơn ghi chú tên Hoàng/Sơn nằm đúng Đơn của tôi, đơn chỉ SĐT ẩn hồ Ship nhà.
4. Lỗi mạng/DB: màn giữ dữ liệu cũ, “Chưa tải được, thử lại.”, không thành công giả, không đẩy đơn về hồ, không mất claim.
5. June nghiệm thu trên máy Ship thật mới đóng lỗi; đã live ≠ đã nghiệm thu.

## File cần đẩy
- `backend/app-cu/server.js`, `src/app/data/0415-ho-ship-pos-8-9.js`
- `package.json`, `src/config/app-config.js`, `index.html`, `README.md`, `docs/cau-truc-man-route-quyen.md`, `docs/checklist-demo-v2.221226.20.md`
- `src/config/screen-registry.js` chỉ đẩy nếu khác bản GitHub. Không đẩy `dist/`.

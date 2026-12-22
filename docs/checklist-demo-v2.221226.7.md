# Checklist v2.221226.7 — sao chép Neon Kho sang Neon mới vitot-kho-2

## Phạm vi
- June đã tạo Neon mới `vitot-kho-2` (young-sea-88235397, Singapore Free, trống) và yêu cầu sao chép toàn bộ Neon Kho cũ sang mới.
- Không đưa chuỗi kết nối qua chat/log/GitHub. Chưa push/deploy trong nhiệm vụ này, chưa June nghiệm thu máy thật.
- Chưa cắt app sang đích trong giờ vận hành: `DATABASE_URL_KHO` giữ nguyên, app vẫn chạy Neon Kho cũ.

## Đã dựng
- `backend/app-cu/server.js`: endpoint Admin-only `POST /api/admin/migrate-kho`, non-admin trả 403 trước khi chạm DB. Nguồn `DATABASE_URL_KHO`, đích `DATABASE_URL_KHO_2` đọc từ biến môi trường Render; thiếu biến đích báo rõ June nhập thẳng Render. Nguồn = đích thì dừng.
  - `inventory`: kiểm kê 18 bảng Kho (số dòng + dung lượng nguồn, số dòng đích) + tổng tồn POS/phiếu.
  - `copy`: dừng nếu bất kỳ bảng đích đã có dữ liệu; tạo cấu trúc bằng DDL Kho/phiếu cân sẵn có của app (khóa chính/khóa ngoại/index), bổ sung cột thiếu theo nguồn, sao chép theo lô 500 dòng, đặt lại sequence `id`. Một lượt chạy tại một thời điểm.
  - `verify`: đối chiếu số dòng + checksum từng bảng và tổng tồn (`pos_stock_snapshot.stock_qty/sellable_qty`, `kho_slip_lines.qty`); lệch thì báo chưa cắt chuyển.
  - Chỉ trả số liệu, không trả chuỗi kết nối/host. Ghi audit Admin từng lượt.
- `src/app/data/0407-do-truyen-neon-100mb.js`: khối “Neon Kho mới” trong Cài đặt Admin → Kết nối & đồng bộ với 3 nút Kiểm kê Neon Kho mới / Sao chép sang Neon Kho mới (hỏi xác nhận) / Đối chiếu sau sao chép; hiện số dòng từng bảng và kết quả khớp/lệch.

## Kiểm chứng local
- `npm run check` đạt 525 file/13 bộ phận; `npm run build` 200 lượt màn, 77 CSS + 447 JS.
- Harness mock PC 1280 + Mobile 390 (`~/workspace/kiem-tra-vitot-vn-v2.221226.7/report.json`, ảnh `pc1280-migrate-kho.png`/`mobile390-migrate-kho.png`): đủ 3 nút, bấm inventory/copy/verify gửi đúng mode, kết quả khớp toàn bộ hiện số dòng 18 bảng, không tràn ngang, 0 lỗi JS. Non-admin không thấy nút; gọi API bị 403 (mock đúng khuôn backend, guard backend kiểm chứng bằng code: `isAdmin` trước `migrateKhoRun`).
- Không POST dữ liệu thật, không chạm Neon thật trong harness.

## Bước June / cắt chuyển
1. Trên Render nhà chính thêm biến `DATABASE_URL_KHO_2` = chuỗi kết nối Neon `vitot-kho-2` (nhập thẳng Render, không gửi qua chat), deploy bản này.
2. Cài đặt Admin → Kết nối & đồng bộ → Kiểm kê Neon Kho mới: đích phải 0 dòng.
3. Bấm Sao chép sang Neon Kho mới, rồi Đối chiếu sau sao chép: phải “Khớp toàn bộ”. Lưu ý sao chép trong giờ vận hành là bản chụp tại thời điểm chạy; ghi mới sau đó vẫn vào Neon cũ.
4. Cắt chuyển ngoài khung 21:00–08:00: sao chép/đối chiếu lại nếu cần bản mới nhất (đích đã có dữ liệu sẽ bị chặn — cần June chốt xóa đích để chép lại hoặc cắt ngay sau lượt chép cuối), đổi `DATABASE_URL_KHO` trên Render sang Neon mới, kiểm tra healthz + trang chủ/tồn/lịch sử/cân, theo dõi panel truyền. Rollback: đổi biến về Neon cũ, giữ nguồn nguyên vẹn.

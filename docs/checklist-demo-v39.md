# Checklist v1.201226.38 — sửa legacyReady=false / đăng nhập PIN

- Nguyên nhân gốc v37 live: repo `vitot.vn` thiếu `backend/app-cu/server.js`
  (kiểm tra GitHub 20/12/2026: path không tồn tại) nên tiến trình backend
  nội bộ không spawn được, `legacyReady=false`, PIN thật không vào được.
  Env trên địa chỉ chính có đặt đủ cũng không thay được file backend.
- Parent khi đẩy v38 BẮT BUỘC gồm `backend/app-cu/server.js` +
  `backend/app-cu/package.json` trong danh sách file (trước đây chỉ đẩy
  `src/ docs/ tools/` + file gốc nên backend bị bỏ sót).
- Server chẩn đoán env chỉ theo tên + có/không (`legacyEnv` ở `/healthz`),
  không log/trả giá trị secret. `legacyError` mã ngắn:
  `BACKEND_FILE_MISSING`, `BACKEND_MODULE_NOT_FOUND`,
  `BACKEND_PORT_IN_USE`, `BACKEND_DATABASE_ERROR`, `BACKEND_EXITED`,
  `BACKEND_NOT_LISTENING`, `BACKEND_PROBE_TIMEOUT`.
- Thiếu file backend: log đích danh, không spawn vòng lặp.
- Probe backend mỗi 5 giây khi chưa ready; login vẫn chờ tối đa ~20 giây.
- `tools/check-source.mjs` chặn build/check nếu thiếu backend nội bộ.
- Sau deploy: `/healthz` phải `version v1.201226.38`,
  `legacyMode internal`, `legacyReady true`, `legacyError ""`.
  June nghiệm thu PIN thật trên vitot.onrender.com.

## v39 Neon dữ liệu thật
- API db.sale/kho/ship/nhanvien trả rows + rowsByTable an toàn, không chỉ đếm bảng.
- Client ánh xạ sale_reports, kho_slips/lines, pos_stock_snapshot, weigh, ship orders/claims vào ô demo.
- Không đệm kết quả rỗng 15 phút phía client.

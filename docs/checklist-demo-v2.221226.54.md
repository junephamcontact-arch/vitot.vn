# Checklist v2.221226.54 — Chụp ảnh dự phòng phiếu cân Kho/Sale

June 23/12/2026, chưa push.

## Phạm vi

- Kho: thẻ phiếu chờ cân thêm nút **Chụp ảnh dự phòng** ngay cạnh **Cân + chụp ảnh** (grid 2 cột sẵn có, bo 10px), gắn đúng dòng chờ cân đầu tiên của phiếu; đã có ảnh dự phòng thì thêm **Xem ảnh dự phòng**.
- Sale: phiếu của mình, dòng chờ cân có **Chụp ảnh dự phòng** (+ **Xem ảnh dự phòng** khi đã có) cạnh Hủy lấy. Phiếu Sale khác chỉ xem như cũ.
- Bấm nút mở camera sau chụp thường (Chụp ảnh / Đóng); máy không mở được camera trong app thì rơi về camera hệ thống (`capture=environment`).
- Ảnh nén + lưu Google Drive thư mục Ảnh cân như ảnh cân chính, rồi gắn đúng phiếu/dòng qua `POST /api/legacy/weigh/line/backup-photo`.
- **Không quét kg, không gọi Gemini, không ghi kg giả**: dòng vẫn Chờ cân, kg/trạng thái không đổi; luồng Cân + chụp ảnh quét kg tự động giữ nguyên.
- Ảnh dự phòng lưu cột riêng `backup_photo_*` trên `weigh_lines` (Neon Kho), không đè ảnh cân chính; thẻ hiện ảnh + người/giờ chụp, khung Xem ảnh gồm cả ảnh dự phòng gắn nhãn.
- Quyền máy chủ: Kho/Admin mọi phiếu, Sale chỉ phiếu của mình; phiếu đã xóa/hủy, dòng đã hủy bị chặn; gửi trùng fileId không nhân đôi.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.54/harness.mjs`: **25 PASS, 0 FAIL** (vị trí nút Kho/Sale, camera/fallback, Drive + gắn đúng lineId chạy thật với DOM giả, không read-scale/Gemini, không ghi kg, cột backup riêng, quyền, idempotent, grid mobile/PC, version).
- `npm run check`: đạt 541 file, registry 13 bộ phận.
- `npm run build`: đạt 13 bộ phận, 200 lượt màn, 85 CSS + 456 JS; bundle có nút/endpoint dự phòng.
- Chưa push/deploy, chưa nghiệm thu máy thật PC/Mobile, chưa chụp Drive/Neon thật.

## June nghiệm thu sau khi bản lên

1. Kho Mobile + PC: phiếu chờ cân thấy Chụp ảnh dự phòng cạnh Cân ngay; bấm mở camera, chụp xong toast đã lưu, thẻ hiện ảnh dự phòng, phiếu vẫn Chờ cân, không có kg.
2. Sale chủ phiếu: thấy nút trên dòng chờ của mình, chụp/lưu được; phiếu Sale khác không có nút.
3. Cân + chụp ảnh quét kg tự động vẫn chạy như cũ; cân xong ảnh cân chính hiện riêng, ảnh dự phòng vẫn xem được trong Xem ảnh.
4. Tắt quyền camera: bấm nút rơi về camera hệ thống, chụp vẫn lưu/gắn đúng phiếu.

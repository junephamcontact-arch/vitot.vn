# Checklist v2.221226.61 — Vận đơn hiện đủ tên Ship để gán/đẩy hố chờ

June báo 23/12/2026: Vận đơn không hiển thị tên Ship để gán. Sửa local, chưa push.

## Nguyên nhân gốc

- `SHIP5` bị làm trống lúc khởi động (0385) và chỉ được nạp lại từ `hr.people` (0394).
- Vận đơn theo chốt bộ phận nào Neon đó chỉ nạp `db.ship` + lịch/chấm công/thông báo của mình, không nạp `hr.people` → `SHIP5` trống → dropdown Gán ship/Đổi ship/Gán ship hàng loạt không có tên nào để chọn. Admin nạp `hr.people` nên không dính.

## Đã sửa

- Máy chủ thêm `GET /api/legacy/vandon/ships` (chỉ Admin/Vận đơn có quyền điều phối): trả 5 Ship nhà đang hoạt động từ RAM nhân sự kèm `hasPosKey` đúng/sai, không giá trị key, không truy vấn Neon/POS, payload vài trăm byte.
- Vận đơn bấm Gán ship/Đổi ship/Gán ship hàng loạt: app nạp danh sách Ship trước rồi mới mở hộp, hiện đủ Sơn/Chiến/Dần/Bảo/Hoàng ngay lần đầu; đệm 60 giây, không polling.
- Ship chưa có Key POS dùng được ghi rõ "— Chưa có Key POS" ngay trên lựa chọn nhưng **vẫn chọn và đẩy hố chờ được** như v60 (key chỉ xét lúc Ship chụp ảnh). Đẩy xong app cảnh báo rõ Ship chưa có Key POS, chụp ảnh sẽ chưa ghi POS được, liên hệ quản lí nhập lại key.
- Luồng cũ giữ nguyên: Ship tự giữ/quét/chụp/hủy/xác nhận, hố chờ v60 chụp xong mới ghi key.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.61/harness.mjs`: 18 PASS, 0 FAIL (gốc lỗi, endpoint/quyền/boolean key, GET không body, chặn mở hộp nạp trước, nhãn chưa key, cảnh báo sau đẩy, PC/mobile đủ 5 Ship + Sơn/Dần không nhãn + Chiến/Bảo/Hoàng có nhãn Chưa có Key POS + select bấm được + giữ lựa chọn Bảo, version).
- `npm run check`: 541 file/13 bộ phận. `npm run build`: 200 lượt màn, 85 CSS + 456 JS.
- Chưa push/deploy, chưa nghiệm thu máy thật.

## June nghiệm thu sau khi bản lên

1. Vận đơn bấm Gán ship 1 đơn: dropdown hiện đủ Sơn/Chiến/Dần/Bảo/Hoàng; Chiến/Bảo/Hoàng ghi "Chưa có Key POS" (tới khi nhập lại key đạt).
2. Chọn Bảo đẩy hố chờ: đẩy được, app cảnh báo Bảo chưa có Key POS; Bảo thấy đơn ở Đơn của tôi nút Chụp ảnh, Ship khác không thấy ở 2 tab chung.
3. Gán ship hàng loạt: dropdown đủ 5 tên như trên, chọn Sơn/Dần đẩy bình thường.

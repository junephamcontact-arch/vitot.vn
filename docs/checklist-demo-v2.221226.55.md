# Checklist v2.221226.55 — Ảnh dự phòng phiếu cân: mã cân điền tay

June đính chính 23/12/2026, chưa push. Giữ nguyên v54.

## Phạm vi

- Ấn **Chụp ảnh dự phòng** (Kho cạnh Cân + chụp ảnh; Sale chủ phiếu trên dòng chờ) hiện ô **Mã cân (điền bằng tay)** trước, chưa mở camera.
- **Không tự sinh mã**: để trống hoặc chỉ ký hiệu thì báo “Điền mã cân bằng tay trước khi chụp.”, không chụp/lưu được. Máy chủ cũng chặn mã trống.
- Điền mã → **Tiếp tục chụp** mới mở camera trong app; máy không mở được camera trong app thì rơi về camera hệ thống như v54.
- Mã ghi rõ lên ảnh: dải đáy ảnh nền tối, viền xanh, chữ trắng đậm **MÃ CÂN: <mã>**, tự co chữ vừa khung. Cả ảnh camera trong app và camera hệ thống đều ghi mã.
- Tên file Drive chứa mã: `ANH-CAN_<mã phiếu>_MA-CAN-<mã cân bỏ dấu>_<ngày-giờ>_<mã ngắn>.jpg` trong thư mục Ảnh cân.
- Mã lưu đúng phiếu/dòng ở cột riêng `backup_photo_code` trên `weigh_lines` (Neon Kho), hiện trên thẻ phiếu và nhãn Xem ảnh dự phòng.
- **Không quét kg, không gọi Gemini, không kg giả**: dòng vẫn Chờ cân, kg/trạng thái không đổi; luồng Cân + chụp ảnh quét kg tự động giữ nguyên.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.55/harness.mjs`: **28 PASS, 0 FAIL** (giữ v54, form mã tay mobile, trống mã chặn, điền mã mới mở camera, vẽ mã lên ảnh, tên file Drive chứa mã, API đúng lineId + mã nguyên văn, cột riêng, quyền/idempotent, không Gemini/kg giả, version).
- `npm run check`: đạt 541 file, registry 13 bộ phận.
- `npm run build`: đạt 13 bộ phận, 200 lượt màn, 85 CSS + 456 JS; bundle có ô Mã cân điền tay.
- Chưa push/deploy, chưa nghiệm thu máy thật PC/Mobile, chưa chụp Drive/Neon thật.

## June nghiệm thu sau khi bản lên

1. Kho Mobile: bấm Chụp ảnh dự phòng → hiện ô Mã cân; để trống bấm Tiếp tục chụp bị báo điền tay, không mở camera.
2. Điền mã cân → chụp → ảnh hiện dải **MÃ CÂN: <mã>** rõ ở đáy, thẻ phiếu hiện mã, phiếu vẫn Chờ cân, không có kg.
3. Mở Google Drive thư mục Ảnh cân: tên file chứa mã phiếu + `MA-CAN-<mã>`.
4. Sale chủ phiếu chụp được như Kho; phiếu Sale khác không có nút. Cân + chụp ảnh quét kg vẫn chạy như cũ.

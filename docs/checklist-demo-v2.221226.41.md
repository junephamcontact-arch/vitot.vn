# Checklist v2.221226.41 — Tối ưu 4 Neon, retention, thao tác ngay

## Bối cảnh

- June chốt tối ưu 4 Neon ưu tiên Kho/Ship liên tục, sau v40.
- Panel mốc trước (19:06 22/12/2026): Kho-2 215,6MB,
  Nhân viên 83,6MB, Sale 167,2MB, Ship 356,8MB. v39/v40 đã
  cắt đồng bộ nền, delta, đệm, vân tay claim/dataset.

## Lưu trữ (retention)

- Nhật ký quan trọng (xóa/hủy/duyệt/chốt/tiền/COD/lương/PIN/
  quyền/kết nối/Neon/POS/gộp/bảo mật/khóa/kỷ luật/đối soát/
  nhập-xuất-trừ kho) giữ 90 ngày; nhật ký thường và lịch sử
  đăng nhập giữ 30 ngày (thay 365/183 ngày cũ).
- Thông báo đã đọc xóa khi sang ngày mới Asia/Bangkok;
  chưa đọc giữ nguyên (bản cũ xóa cả chưa đọc).
- Phiên hết hạn xóa; phiên không hạn legacy giữ.
- File HCNS trên Drive: Neon chỉ giữ liên kết/fileId, giá trị
  settings khóa hồ sơ/file chứa base64 bị gỡ nội dung, giữ
  liên kết Drive nếu có.
- Dọn nền chỉ khung 08:00–21:00, lô tối đa 100 dòng/lượt,
  tối đa 5 lô/bảng/tick 5 phút, single-flight; tồn đọng dọn
  tiếp tick sau. Ngày không đọc được thì giữ, không xóa mù,
  không xóa ngoài hạn. Nhật ký số dòng đã dọn từng loại.

## Kho/Ship thao tác ngay, chỉ chạm Neon khi đổi thật

- Summary Kho đệm 5 giây + single-flight dùng chung mọi
  màn/máy; cân (weighTouch), ngưỡng, đề xuất ghi thật vô
  hiệu đệm ngay nên số sau thao tác tươi tức thì.
- Ship claims đọc thường giãn vân tay 2,5 giây → 10 giây;
  giữ/hủy/xác nhận ghi POS trực tiếp, RAM cập nhật ngay,
  không qua nhịp nền nào bị giãn.

## Sale/Nhân viên cắt nạp lặp

- Audit đệm 15 giây theo bộ lọc + single-flight, tối đa
  24 bộ lọc; xuất toàn bộ (full) không đệm.
- Settings vân tay rẻ trước (số khóa/mốc sửa/tổng độ dài),
  không đổi thì bỏ nạp toàn bộ bảng settings.
- Đánh dấu thông báo đã đọc chỉ kéo tin chưa đọc + đếm
  tổng, không quét tin đã đọc/nội dung; delta thông báo
  giới hạn 500 dòng/lượt.

## Kiểm chứng

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.41/
  harness.mjs` ALL PASS 22: biên 90/30 ngày, thông báo
  đọc/chưa đọc, phiên hết hạn/legacy, lô 100×5, khung
  08:00–21:00, summary đệm/vô hiệu, HCNS link-only.
- `npm run check` + `npm run build`: xem báo cáo bản.
- Chưa push, chưa nghiệm thu máy thật/Neon thật.

## Panel trước/sau (June/Admin)

Trước khi bản lên: Cài đặt → Kết nối & đồng bộ → Cập nhật
số đo, ghi MB/truy vấn/lỗi/top từng Neon + giờ đo. Sau bản
lên 1 giờ vận hành thường và cuối ngày 21:00 đo lại cùng
cách, so nhịp MB/giờ với mốc 100MB/ngày (~7,7MB/giờ khung
08:00–21:00), ưu tiên Kho/Ship. Nghiệm thu máy thật: Ship
giữ/hủy/xác nhận ngay, Kho cân/chuông/thẻ số cập nhật ngay
sau thao tác, Sale lưu báo cáo hiện ngay, chuông thông báo
đúng, Admin audit/settings mở không chờ nạp lại.

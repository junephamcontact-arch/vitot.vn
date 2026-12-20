# Checklist v1.201226.96 (local, chưa đẩy)

## Ship chụp ảnh lưu Drive lâu (June 10:00 20/12/2026)
- Nguyên nhân: nén cũ cạnh 1600px JPEG 0.82 bằng toDataURL đồng bộ
  (chặn giao diện), gửi JSON base64 phình thêm ~33%, trần tới 2,4MB.
- v96 nén bất đồng bộ canvas.toBlob + createImageBitmap: WebP ưu
  tiên, JPEG dự phòng; bill/cân/kho cạnh dài 1280px, giảm chất
  lượng/kích thước tới mục tiêu <=450KB; chương trình 1600px
  <=800KB. Ảnh vẫn đủ đọc bill/số cân.
- Gửi Blob nhị phân trực tiếp qua cầu legacy tới backend, bỏ
  base64; backend vẫn nhận JSON dataUrl của client cũ.
- Thẻ ảnh hiện ngay bản vừa chụp, xem được ngay; tối đa 3 ảnh
  tải song song nền, ảnh tiếp theo xếp hàng.
- Lỗi mạng/429/5xx tự gửi lại tối đa 3 lần (1,2s rồi 3,5s),
  dùng lại Blob đã nén, không nén lại; lỗi cuối hiện Thử lại.
- Không chặn lưu phiếu/thao tác Ship trong lúc ảnh tải nền.
- Trạng thái hiện dung lượng KB đã nén để Ship thấy ảnh nhẹ.

## Kiểm thử local
- npm run check, npm run build.
- Chưa đẩy GitHub/deploy; June nghiệm thu máy thật chụp bill
  4G: ảnh hiện ngay, dung lượng KB, thời gian Đã lưu Drive.

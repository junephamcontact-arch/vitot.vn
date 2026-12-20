# CHECKLIST v2.201226.37 — LỊCH MOBILE + GỢI Ý SẢN PHẨM (LOCAL, CHƯA ĐẨY)

Ngày: 20/12/2026. June chưa nghiệm thu máy thật.
Giữ nguyên sửa v2.201226.36 trong source local. Không đẩy GitHub,
không deploy theo lệnh June.

## Lỗi June báo
- Lịch mobile thẻ chồng, bảng trống/lệch.
- Tạo phiếu cân mobile gợi ý sản phẩm hẹp, chữ dọc, chồng form,
  tồn/ĐVT lệch; sửa mọi ô tìm sản phẩm 360-430 chọn được.

## Nguyên nhân gốc lịch
- Bản render cuối mất wrapper `.ws-schedule`, CSS lịch không áp.
- Bảng tuần 800px cuộn ngang trong màn 360px, cột tên dính
  156px che dữ liệu; lớp bảng chung còn gắn `dt-table` biến
  hàng thành thẻ dọc và giữ chiều cao hàng 52px nên thẻ chồng.
- `COMMON_ORDER` thiếu Kế toán tổng hợp; Giám đốc/HCNS bị thay
  bằng dòng tổng hợp nên mất người thật.
- Nhân viên thường không được nạp roster tối thiểu và lịch đăng
  kí bộ phận khác nên bảng tuần trống/suy ca.
- Lớp bỏ chữ phụ xóa mọi `.cfg-text` trong panel-head, làm mất
  tiêu đề lịch, pill người/bộ phận/hình thức và nút Tháng này.
- Mã ca mẫu 14-19/12 còn hiện khi chưa có dữ liệu thật; màn
  lịch HCNS/Sale/Kho cũ còn cứng ngày/suy ca; nút Tháng này
  cứng 12/2026; Parttime bị suy Nghỉ ngày thường.

## Đã sửa lịch
- Một lịch Chung cho mọi bộ phận, gồm HCNS/Sale/Kho/Admin/
  Giám đốc; Partner/Ship không có lịch.
- Server cấp roster lịch tối thiểu (tên, bộ phận, vai trò,
  hình thức, giờ) và lịch đăng kí mọi bộ phận; cắt SĐT, ngày
  sinh, địa chỉ, Gmail, lương, PIN, key cho nhân viên thường.
  Chấm công vẫn chỉ chính mình/bộ phận mình theo quyền.
- Đủ Kế toán tổng hợp, người HCNS/Giám đốc thật, không ca mẫu.
- Mobile 360-430: đầu panel xuống dòng đúng; lịch tháng 7 cột
  đều, giờ từng đoạn một dòng, PT/Chưa giờ gọn, dấu đã kí gọn;
  bảng tuần thành thẻ từng người, tên trên, 7 ô T2-CN dưới,
  không cuộn ngang 800px, không chồng thẻ.
- Bảng đội/chờ duyệt dạng thẻ nhãn trái, giá trị phải.

## Nguyên nhân gốc gợi ý sản phẩm
- Menu bị khóa `width:100%` theo cột sản phẩm hẹp của phiếu
  cân 2 cột (360px chỉ rộng 158px), option xếp ngang
  tên + mã + tồn nên tên bóp thành chữ dọc, option cao 711px,
  bấm không chọn được.
- Tìm Neon trả về muộn còn vẽ lại menu sau khi đã chọn.

## Đã sửa gợi ý sản phẩm
- Mọi ô dùng chung combo (phiếu cân, Kho nhập nhiều dòng,
  modal sản phẩm/search-select, Chương trình Sale): menu neo
  theo khung nhìn, rộng màn hình trừ lề 12px mỗi bên, tối đa
  430px, mở lên/xuống theo chỗ trống, theo bàn phím/cuộn/xoay.
- Option mobile: tên đầy đủ hàng trên, mã trái và tồn/ĐVT phải
  hàng dưới thẳng cột; không chữ dọc, không tràn ngang.
- Phiếu cân mobile: Sản phẩm đủ rộng, Ghi chú cho Kho xuống
  dưới. Chọn xong menu đóng, lượt tìm cũ không bật lại.
- Giữ tìm sản phẩm cân từ Neon, không gọi POS.

## Kiểm chứng local (dữ liệu TEST, không đụng dữ liệu thật)
- Lịch: 12 bộ phận có lịch × 360/390/430px = 36 lượt; 0 tràn
  ngang, 0 chồng ô tháng, đủ Kế toán tổng hợp + HCNS thật,
  bảng tuần thẻ grid đúng, tiêu đề panel hiện đủ, 0 lỗi JS.
- Sản phẩm: phiếu cân, Kho nhập, Chương trình Sale ×
  360/390/430px = 9 lượt; menu rộng 336/366/406px, chọn được,
  đúng mã TOM-HUM-BONG-LON, ĐVT kg, tồn 12,5 kg, menu đóng
  sau chọn, 0 tràn ngang.
- PC 1440px: lịch Admin và 3 ô sản phẩm không tràn, chọn đúng.
- `npm run check`: đạt 509 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 72 CSS + 438 JS, dist v37.
- Harness/report/ảnh:
  `~/workspace/kiem-tra-vitot-vn-v2.201226.37/`.

## Chưa làm / chờ June
- Chưa đẩy GitHub/deploy; live vẫn v2.201226.35, v36+v37 local.
- June nghiệm thu máy thật lịch từng bộ phận và chọn sản phẩm
  phiếu cân/Kho/Chương trình Sale ở 360-430px sau khi duyệt đẩy.

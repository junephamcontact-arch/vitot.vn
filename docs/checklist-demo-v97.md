# Checklist v1.201226.97 (local, chưa đẩy)

## Giám sát Ship hôm nay toàn 0, trùng Ahamove (June 10:02 20/12/2026)
- Nguyên nhân: bảng cũ tính từ state.orders demo đã bị làm trống
  (0385); hồ POS 8/9 (0415) chỉ có đơn đang giữ, không có
  claim/kết quả/COD trong ngày nên mọi cột về 0. SHIP5 nạp từ
  nhân sự đã gồm tài khoản Ahamove, bảng cộng thêm "Ahamove"
  nữa thành 2 dòng.
- v97 lớp 0423: số thật từ sổ ship_order_history qua
  /api/legacy/vandon/overview (claim, Đã nhận/Hủy/Hoàn/Hoàn 1
  phần/Đã gửi hàng/Hủy giữ/Đang giữ, COD thành công, phí book)
  theo ngày Asia/Bangkok, gộp /api/legacy/ship-stats (kết quả
  POS đã đồng bộ + đối tác Ahamove) bằng max từng chỉ số để
  không đếm trùng; Đang giữ bù từ hồ POS đang hiện.
- Đúng 6 dòng: 5 ship nhà + 1 Ahamove gộp; ô chọn ship hết
  trùng Ahamove. Chi tiết ô số lấy từ /ship-history cùng kỳ.
- Mở màn giám sát nạp ngay, đang mở làm tươi 20 giây/lần;
  kỳ Hôm qua/7 ngày/Tháng này nạp đúng khoảng ngày (backend
  hiện kẹp tối đa 5 ngày theo luật đối soát v191).

## Kiểm thử local
- Mock: Chiến claim 5, Đã nhận 3 (POS thắng sổ app 2), COD
  2.100.000đ, Đang giữ 2; Ahamove đúng 1 dòng gộp Đã nhận 4,
  COD 980.000đ; chi tiết Đang giữ ra đúng đơn. PASS.
- npm run check đạt 487 file; npm run build đạt 200 lượt màn.
- Chưa đẩy GitHub/deploy; June nghiệm thu máy thật số hôm nay
  từng ship + Ahamove một dòng.

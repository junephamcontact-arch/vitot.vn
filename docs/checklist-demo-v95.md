# Checklist v1.201226.95 (local, chưa đẩy)

## Nguyên nhân hồ Ship trống (June hỏi 09:51 20/12/2026)
- POS VITOT FOOD 09:52 20/12/2026: 0 đơn Đang đóng hàng (8), 9 đơn
  Chờ chuyển hàng (9): 252082, 252081, 252078, 252059, 252045,
  251981, 251965, 251941, 251666. POS không hết đơn.
- Gọi POS đúng danh sách fields của v73 vẫn trả đủ 9 đơn: fields
  không phải nguyên nhân.
- Regression hai lớp: v66 Admin ở nguyên giao diện Admin
  (state.dept=admin, màn don-ship-admin); v74 client hồ Ship chỉ
  nạp khi state.dept=ship và backend chặn Admin/non-Ship 403.
  Vận đơn (dept vandon) bị chặn tương tự. Boot retry/SSE/click
  v94 vẫn qua cùng điều kiện nên không cứu được Admin/Vận đơn.
- Trước v74 màn Ship đọc Neon/workflow nên June từng thấy đơn;
  hồ POS thật chỉ mở cho tài khoản Ship từ v74.

## Sửa gốc v95
- Backend GET /api/ship-pos/orders: Ship xem đơn của mình (key
  riêng, thiếu thì key đồng bộ); Admin/Vận đơn đọc hồ chung
  VITOT FOOD bằng key đồng bộ, không giữ/kết quả thay Ship.
  Trả chẩn đoán an toàn: viewer, keySource, shopId, counts,
  connected, complete, stale (không trả key).
- Client nạp hồ theo người xem + màn Ship (Admin don-ship-admin,
  Vận đơn, Ship), giữ nguyên giao diện Admin cho June.
- Thẻ Admin/Vận đơn hiện Ship đang giữ thật (claimedBy), tab
  Đơn của tôi của Admin/Vận đơn là mọi đơn đang giữ; không nút
  Giữ đơn/Chụp ảnh/kết quả thay Ship, X gỡ hộ giữ theo quyền.
- Lỗi nạp hồ hiện thông báo ngắn 1 lần/phút + __vtShipPoolDiag,
  giữ thẻ cũ, không trống im lặng.
- Unclaim: Quản trị vai trò Admin gỡ hộ được như Admin.

## Dọn code chồng chéo (giữ hành vi)
- Lịch: một hàm vitotApplyScheduleEdit dùng chung cho bảng Sale
  (0417) và Admin bấm ô (0419), bỏ hai bản logic sao chép;
  form schedule-edit định nghĩa duy nhất ở 0422, bỏ bản ghi đè
  ở 0417.
- Settings: bỏ nhánh settings-save bao-mat cũ trong 0394 đã bị
  0416 thay thế (ghi bền duy nhất qua 0416).
- Backend: isAdminLikeU dùng chung, bỏ kiểm tra Quản trị-Admin
  sao chép ở promo/drive/unclaim.
- Chưa gỡ các file demo trùng theo bộ phận (0137/0221, 0140/0224
  đều đang được nạp, file sau ghi đè file trước): gỡ hàng loạt
  rủi ro lệch giao diện, cần đợt riêng đối chiếu PC/Mobile.

## Kiểm thử local
- Mock client: Admin quantri/Admin ở don-ship-admin nạp 10 thẻ
  (9 chờ + 1 đang giữ của Đỗ Văn Chiến), mine hiện đúng người
  giữ, keySource=sync; Vận đơn nạp được; Ship Sơn mine=0 với
  đơn Chiến giữ; Sale bị chặn, 0 lượt gọi.
- Mock lịch: vitotApplyScheduleEdit Sáng điền 08:30–12:00, mã S.
- npm run check đạt (486 file), npm run build đạt.
- Chưa đẩy GitHub/deploy; live vẫn v94. June nghiệm thu sau khi
  được đẩy: Admin Đơn Ship thấy 9 đơn chờ, Vận đơn thấy hồ,
  5 Ship thấy hồ + giữ đơn, Kiểm tra 5 Ship cho key riêng.

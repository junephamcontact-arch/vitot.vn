# Checklist v2.221226.42 — Chặn nháy toàn app

## Bối cảnh

- June báo giao diện vẫn nháy rất nhiều sau v41, PC + Mobile.
- Không đổi diện mạo đã khóa, không đổi nghiệp vụ/dữ liệu.

## Nguyên nhân gốc đã chứng minh từ code

- Panel phụ lớp sau chèn vào `#content` (Độ trễ Ship
  `vtShipLag23`, hàng chờ Vận đơn `vtVandonOutcomeQueue48`,
  thông báo chưa Key `vtShipNoKeyNotice`, thanh Kho mobile
  `data-vt452-mbar`) bị morph gỡ ở mỗi lượt vẽ nền cùng màn,
  observer/interval chèn lại sau 40ms–15s: ẩn/hiện liên tục.
- Breadcrumb/nút thu gọn accordion nằm đầu khối: morph khớp
  vị trí đẩy nội dung thật lên trước chúng, thứ tự đảo mỗi
  lượt vẽ.
- Panel đã bọc accordion (`head + .acc-body`) so với HTML
  nguồn (`head + dòng`) lệch một nấc khớp: thân bị gỡ/bọc
  lại, `setupAccordions` bọc thêm lớp/nút mỗi lượt vẽ nền.
- Badge sidebar/tabbar đổi một số là thay toàn bộ
  `innerHTML` sidebar + tabbar, mất nút/cuộn sidebar.
- Vẽ nền cùng màn vẫn đóng băng chiều cao, `scrollTo` +
  neo lại + rAF + hẹn 160ms mỗi lượt delta dù chỉ một thẻ
  đổi chữ.
- Vẽ nền chạy giữa lúc đang cuộn/camera quét-cân mở/tab ẩn.

## Đã sửa một đợt

- Morph giữ nguyên nút `data-vt-preserve`/breadcrumb/nút thu
  gọn/panel phụ đích danh: không khớp trộm, không gỡ, con
  trỏ khớp bỏ qua chúng nên thứ tự không đảo. Chỉ chuyển
  màn mới dọn, lớp phụ chèn lại đúng màn của nó. Bốn điểm
  chèn panel phụ đánh dấu `data-vt-preserve`.
- Panel accordion: morph head với head, thân nguồn vào đúng
  `.acc-body` cũ; `setupAccordions` idempotent, đã bọc chỉ
  đồng bộ mở/đóng.
- Sidebar/tabbar morph theo khóa `data-go`/`data-nav-toggle`:
  badge đổi chỉ sửa đúng nút, giữ cuộn sidebar.
- Vẽ nền cùng màn: bỏ đóng băng chiều cao, khôi phục nhẹ —
  chỉ neo khi cuộn lệch thật, chỉ trả focus khi focus đã
  mất; lọc/nháp/focus/cuộn giữ nguyên vì DOM không thay nút.
- Lớp chặn nháy: gộp vẽ nền 250ms, hoãn khi đang cuộn
  (350ms), camera mở, modal mở, đang gõ, tab ẩn; xả một
  lượt khi yên/đóng/hiện lại. Thao tác người dùng/chuyển
  màn vẽ ngay như cũ.
- Dữ liệu không đổi: HTML giống hệt vẫn 0 render ở lõi;
  morph cùng dữ liệu 0 mutation (harness).
- Cập nhật version giữ nguyên cơ chế im lặng v98: không
  overlay/banner/toast, kích hoạt ở điểm chuyển tự nhiên,
  khôi phục route/cuộn/nháp/focus. Tải lỗi giữ dữ liệu cũ,
  trạng thái Đang tải chỉ khi chưa có dữ liệu (0451 đã
  guard `!rows`, giữ nguyên).

## Kiểm chứng

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.42/
  harness.mjs` ALL PASS 14, trích hàm morph thật từ lõi
  0086: Kho delta không đổi 0 changed/added/removed, đổi
  1 thẻ các thẻ khác giữ nguyên nút; Ship panel độ trễ giữ
  nguyên; Sale breadcrumb giữ vị trí đầu; Admin accordion
  giữ `.acc-body` + nút thu gọn, số mới vào thân cũ;
  sidebar badge đổi giữ nguyên nút menu.
- `npm run check` + `npm run build`: xem báo cáo bản.
- Chưa push, chưa nghiệm thu máy thật.

## Nghiệm thu June (PC + Mobile)

1. Mở Kho trang chủ/sổ Kho, đứng yên 1 phút: màn không
   nháy, thẻ số chỉ đổi khi dữ liệu đổi thật.
2. Ship hồ đơn + Giám sát Ship (Admin): panel Độ trễ/hàng
   chờ Vận đơn không ẩn/hiện, giữ/hủy/xác nhận phản hồi
   ngay, cuộn giữa danh sách không nhảy về đầu.
3. Sale báo cáo đang gõ dở + Admin tổng quan: delta nền
   không giật màn, nháp/focus/lọc giữ nguyên.
4. Cuộn nhanh Mobile rồi dừng: nội dung cập nhật một lượt
   sau khi dừng, không nhảy trong lúc cuộn.
5. Mở camera quét/cân: màn sau camera không vẽ lại; đóng
   camera số liệu mới hiện một lượt.
6. Badge chuông/phiếu cân đổi: sidebar/tab dưới không
   nháy cả khối, vị trí cuộn sidebar giữ nguyên.

# Checklist v2.221226.8 — sidebar cha/con chuẩn June duyệt

## Phạm vi
- June duyệt dựng sidebar preview vào app thật ngày 22/12/2026, giữ nguyên tên và chức năng hiện tại.
- Chỉ đổi trình bày sidebar dùng chung 13 bộ phận. Giữ nguyên 100% tên mục, route (`data-go`), chức năng, phân quyền, dữ liệu/API. Chưa push/deploy trong nhiệm vụ này, chưa June nghiệm thu máy thật.

## Đã dựng
- `src/styles/layout/0079-sidebar-cha-con.css` (mới, nạp cuối trong `tools/build-static.mjs`):
  - Cấp con (`.nav-item.in-group`) bỏ icon, chữ thụt lề 44px thẳng hàng chữ cấp cha, cả sidebar PC và drawer Mobile.
  - Nhóm chứa mục đang chọn (`.has-active`) nổi bật; mũi tên cấp cha xoay theo `aria-expanded`.
  - Tablet rail (`.shell.rail`): ẩn cấp con, chỉ icon cấp cha; chế độ Sửa chữ (`cfg-editing`) vẫn hiện đủ để chỉnh.
- `src/app/data/0453-sidebar-cha-con.js` (mới, nạp cuối): bọc `renderNav` dùng chung — gỡ icon cấp con và đánh dấu nhóm chứa mục đang chọn sau mỗi lần vẽ; bấm cấp cha ở sidebar PC đóng các nhóm khác cùng bộ phận (một nhóm mở, cùng chuẩn lớp 0378); drawer Mobile đồng bộ gỡ icon cấp con qua MutationObserver. Không đổi renderer gốc, tên mục hay route.
- `src/common/cay-luong-kin/0375-man-gom-chuc-nang-theo-cay.js`: sửa lỗi gốc drawer Mobile `ReferenceError: d is not defined` trong `fillDrawer` (`d.name` → `DEPTS[state.dept].name/user`) — trước đây bấm menu Mobile drawer không mở được.
- Mobile giữ nguyên Bottom Navigation hiện tại; Tablet giữ rail + nút mở sidebar phủ như cũ.
- Tăng version v2.221226.8: `package.json`, `src/config/app-config.js`, `README.md`, `index.html`, `docs/cau-truc-man-route-quyen.md`.

## Kiểm chứng local
- `npm run check` đạt 525 file/13 bộ phận; `npm run build` 200 lượt màn, 78 CSS + 448 JS.
- Harness mock (`~/workspace/kiem-tra-vitot-vn-v2.221226.8/report.json`, ảnh `pc1440-sidebar-kho.png`, `pc1440-sidebar-admin.png`, `tablet768-sidebar-kho.png`, `mobile390-drawer-kho.png`):
  - PC 1440 cả 13 bộ phận: cấp cha đủ icon + mũi tên, cấp con 0 icon, mở nhóm khác thì chỉ một nhóm mở, bấm cấp con đi đúng route cũ và mục con thành active, 0 chữ bị cắt, 0 tràn ngang, 0 lỗi JS.
  - Tablet 768 Kho/Sale/Ship: rail bật, cấp con ẩn (0 hiện), chỉ icon cấp cha, 0 tràn, 0 lỗi JS.
  - Mobile 390 Kho/Ship: sidebar ẩn, Bottom Navigation hiện đủ 5 mục, drawer mở được sau sửa lỗi `d`, cấp con trong drawer 0 icon, 0 tràn, 0 lỗi JS.
- Không POST dữ liệu thật trong harness.

## Lưu ý
- Drawer Mobile trong headless khi trang đang cuộn bị lệch theo biến visual-viewport cũ (`--vt-vv-top`), không do bản này; June nghiệm thu drawer trên điện thoại thật sau deploy.
- Nhóm chứa màn hiện tại có thể đang đóng và đầu nhóm hiện trạng thái chọn (hành vi cũ giữ nguyên); bấm cấp cha khác mở đúng một nhóm.

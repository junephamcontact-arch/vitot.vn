# CHUẨN THANH TAB CHÍNH CỐ ĐỊNH — DONE

> June chốt **Done 01/01/2027 16:57** ("M làm như này mới chuẩn") tại mốc live **v6.010127.50**, commit `c8e9cc4e83bc36bfb65e07c7705c72125997bf6d`. Đóng gói + khóa: không tự sửa giao diện/logic thanh tab; chỉ mở lại khi June yêu cầu riêng hoặc lỗi hỏng chặn vận hành.

## Chuẩn đã nghiệm thu

- Thanh tab chính **cố định thật ngay dưới topbar** PC/Mobile: nằm ở slot riêng `.vt-fixed-tabbar-slot` trong `.main`, **ngoài `#content` (vùng cuộn)** — không dùng `sticky` trong vùng cuộn (gốc lỗi ấn chức năng thanh chạy xuống, June báo 16:49 01/01/2027).
- Cuộn trang, render lại, delta, chuyển tab/chức năng (vd Chương trình Sale: Danh sách ↔ Tạo chương trình) thanh **đứng yên**, không nháy một nhịp trong vùng cuộn (gắn slot bằng microtask).
- Bố cục một hàng: **tab trái** (active nền trắng, chữ xanh Vitot), **ngày/lọc lịch sát lề phải** cùng hàng; nút thao tác cạnh lịch phía trái lịch (vd Điền báo cáo hằng ngày).
- Lịch dùng thiết kế chuẩn đã lưu (2 tháng PC/1 tháng Mobile, preset, Mặc định/Đóng/Áp dụng — gói CHUAN-LOC-LICH-2026-12-31.md); lịch dồn cuối ô phải (`order:99`).
- Nút/tab/ô ngày theo chuẩn nút chung: PC chip 32px, Mobile 36px, bo 10px (gói CHUAN-UI-NUT-TOAST-2026-12-31.md). Ô tìm kiếm cao bằng nút cùng hàng.
- Tiêu đề màn chỉ một lần trên topbar, không lặp trong nội dung.
- Màn không có tab chính: slot tự gỡ, không để khoảng trống. Modal không bị lấy thanh tab.
- **Không chạm luồng khóa Ship/Vận đơn/Thu ngân**; không đổi backend/dữ liệu/quyền/vận hành.

## File thuộc gói (khóa)

| File | Vai trò |
|---|---|
| `src/app/data/0491-bo-bao-cao-sale-admin-tab-chinh-co-dinh.js` | Đưa thanh tab chính ra slot cố định, dời ngày/lịch cạnh phải, gỡ slot màn không tab, bỏ Báo cáo Sale khỏi Admin/Giám đốc |
| `src/styles/layout/0105-tab-chinh-co-dinh-ngay-phai.css` | Slot cố định dưới topbar, thanh/tab/ô phải, responsive Mobile |
| `src/styles/layout/0104-chuan-tab-chinh-tim-kiem-bang-nut.css` | Tab cấp hai segmented, ô tìm kiếm bằng chiều cao nút |
| `src/app/data/0484-chuan-loc-lich-toan-app.js` + `src/styles/layout/0100-chuan-loc-lich-toan-app.css` | Lịch chuẩn dời vào ô phải thanh tab |
| `tools/check-source.mjs` (mục v6.010127.50) | Test chống tái phát: slot, sticky thanh phụ, ngày phải |

Thanh tab được nhận diện: `.vt473-bar, .vt471-bar, .vt-weigh-filter, .vt-conn-tabs, .vt-promo-tabs, .vt-k5-tabs` (thanh đầu tiên là thanh chính cố định; thanh phụ còn lại giữ sticky trong nội dung).

## Lean khi đóng gói (01/01/2027, không đổi giao diện)

- CSS 0105: gỡ rule trùng `display:flex` phiếu cân/chương trình (đã có ở rule gốc), gỡ `top:0` Mobile trùng, gộp hai rule `.vt-df-wrap` thành một.
- JS 0491: gộp đoạn tính khóa màn trùng hai nơi thành `screenKey()`.
- Thêm đầu file ghi DONE/khóa. Build/check đạt sau lean; lean nằm ở source local, gộp vào lượt deploy kế tiếp (không deploy riêng một bản chỉ vì dọn code — tiết kiệm bandwidth), giao diện live v50 giữ nguyên.

## Checklist nghiệm thu lại khi mở khóa

1. Chương trình Sale PC/Mobile: cuộn xuống, bấm Tạo chương trình → Danh sách, thanh đứng yên dưới topbar.
2. Marketing: lịch Ngày báo cáo sát phải, mở lịch chuẩn, nút Điền báo cáo cạnh lịch.
3. Kết nối & đồng bộ, Phiếu cân, Đơn từ: tab trái/ngày phải một hàng, Mobile không tràn.
4. Màn không tab + Ship/Vận đơn/Thu ngân: không slot thừa, luồng khóa nguyên trạng.
5. `npm run build` + `npm run check` đạt trước deploy; mỗi deploy tăng version.

- Cập nhật v6.010127.53 (June 18:19 01/01/2027): mọi màn chức năng chính một thanh tab cố định cùng hàng như mẫu KPI; chip lọc cấp màn (Hồ sơ nhân sự: chip bộ phận) + nút chức năng page-head (Thêm nhân sự/Thêm bộ phận...) + ngày/lịch nằm cùng thanh 30px bo 5px, tab/chip trái cuộn ngang, nút/ngày phải, nội dung thay đổi bên dưới, không lệch dòng PC/Mobile. Ship/Vận đơn/Thu ngân khóa giữ nguyên.
- Cập nhật v6.010127.54 (June 18:32 01/01/2027): rà toàn app theo mẫu KPI — thanh tab một hàng ngang cố định, tab trái cuộn ngang, tìm kiếm/nút chức năng/lịch phải cùng hàng 30px bo 5px, nội dung gọn bên dưới. Sửa gốc Tra cứu tồn/Phiếu cân tab căn giữa xếp dọc (.vt-weigh-filter column cũ), Kiểm kho tìm kiếm cấp màn lên ô phải thanh cố định. Không đổi vận hành.
- Cập nhật v6.010127.60 (June 20:23 01/01/2027): Chương trình Sale mất nút, thanh cố định một lúc sau mới hiện. Gốc: thanh rút khỏi `#content` vào slot, đệm DOM màn hình chỉ giữ nội dung; quay lại màn mà HTML giống hệt thì lõi bỏ qua vẽ lại nên thanh không được sinh lại, chờ dữ liệu về render mới hiện. Sửa gốc trong 0491: registry khung thanh theo `dept:screen` (LRU 24, đăng xuất xóa sạch), gắn đồng bộ ngay khi bấm chuyển màn và trước render nội dung — khung giao diện hiện ngay, dữ liệu thay vào nội dung bên dưới sau; khôi phục thanh trong cùng lượt render khi lõi bỏ qua vẽ HTML giống hệt (`__vtLastRenderSkipped`); render tươi thật sự không còn thanh thì gỡ registry, không hồi sinh nút cũ. Áp dụng mọi màn có thanh chính (tab/chip lọc/nút chức năng/tìm kiếm/lịch trong thanh), không chạm Ship/Vận đơn/Thu ngân khóa, không đổi backend/dữ liệu/quyền.

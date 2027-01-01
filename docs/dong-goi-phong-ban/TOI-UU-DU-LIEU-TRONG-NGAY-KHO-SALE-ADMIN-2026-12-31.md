# ĐÓNG GÓI — TỐI ƯU DỮ LIỆU TRONG NGÀY KHO/SALE/ADMIN

> Mốc đóng băng: **v6.311226.4**, 31/12/2026. June chốt: ghi Neon ngay mốc quan trọng, hiển thị bằng gương RAM/delta, dữ liệu phụ đẩy dần, mã chống trùng, vân tay đối soát. **Không đụng luồng này khi June chưa duyệt riêng.**

## Nguyên tắc dữ liệu

- Neon Kho là nguồn bền vững. Không giữ dữ liệu vận hành chỉ trong RAM 2 giờ.
- Ghi Neon ngay: tạo phiếu cân, cân xong, hủy, gọi lại cân, hết hàng/đã đặt hàng, gắn mã POS, xác nhận mua/phiếu xuất, hoàn kho, tạo phiếu nhập/xuất/kiểm/chế biến/đối soát.
- RAM máy chủ chỉ là gương hiển thị dùng chung Kho/Sale/Admin/Giám đốc/Kế toán. Màn hình nhận delta phiếu vừa đổi, không đọc lại toàn bộ danh sách.
- Cập nhật June 01/01/2027 (v6.010127.26): phiếu cân **chỉ hiển thị hôm nay**; phiếu qua ngày tự hủy dòng chưa hoàn tất, dòng đã mua/xuất giữ nguyên, lịch sử Neon không xóa.
- Ảnh cân nằm Google Drive; Neon chỉ giữ mã/link ảnh.
- Dữ liệu phụ/thống kê không chặn thao tác vận hành; không tăng polling để đo.

## Chống trùng và chống lệch

- Tạo phiếu cân có `client_op_id` bền vững theo Sale, chỉ mục duy nhất trên Neon; gửi lại sau mất mạng trả đúng phiếu cũ, không tạo phiếu/loa/thông báo trùng. Tạo phiếu + dòng ghi trong một transaction.
- Cân/hủy/xác nhận mua/hoàn kho chốt trạng thái nguyên tử trên Neon; bấm trùng không xuất/hoàn hai lần. Cùng mã POS được dùng ở phiếu cân khác theo chốt June 30/12/2026.
- Thay đổi qua app ghi mã phiếu bẩn; lượt đọc sau chỉ nạp lại đúng phiếu bẩn từ Neon rồi gộp gương RAM.
- Xác nhận mua và tạo phiếu Kho cập nhật tăng dần gương RAM; chỉ nạp lại toàn bộ sổ khi cập nhật tăng dần thất bại.
- Vân tay `weigh_requests/weigh_lines` mỗi 5 phút; lệch do ghi ngoài app/RAM lệch thì nạp lại đúng kỳ đang xem.

## Số đo mốc

- Panel June chụp 16:33 ngày 31/12/2026 trước tối ưu A+B+C: Neon Kho **148,4MB**, Phiếu cân **97,8MB**, Khởi động **26,8MB**, Kho **23,3MB**, 7.340 truy vấn, trung bình 21KB/truy vấn.
- Mục tiêu sau tối ưu ở cùng sản lượng: bucket Phiếu cân **10–25MB/ngày**. Số thật phải đọc panel sau vài giờ vận hành bản mới, tách `Phiếu cân · Danh sách`, `Phiếu cân · Xác nhận mua`, `Phiếu cân · Thống kê`, `Phiếu cân · Thao tác`; không kết luận đạt chỉ bằng harness.
- Harness mô phỏng payload danh sách: 18 phiếu hôm nay khoảng **5,6KB**, 100 phiếu khoảng **31,2KB**, 200 phiếu khoảng **62,6KB**; nạp lại 1 phiếu bẩn khoảng **0,3KB**. Đây là số mô phỏng cấu trúc rút gọn, dùng so sánh cơ chế, không thay panel Neon thật.

## File chủ

- `backend/modules/kho/weigh-mirror.js`
- `backend/modules/kho/handlers.js`
- `backend/app-cu/server.js` — gương RAM, vân tay, bucket đo, cập nhật tăng dần phiếu Kho
- `src/app/data/0404-phieu-can-neon-thong-bao-doc-ben.js`
- `src/app/data/0405-phieu-can-ba-tab-loc-thoi-gian.js`
- `src/app/data/0451-phong-kho-can-ton-lich-su.js`
- `src/app/data/0454-mot-nguon-so-kho.js`

## Checklist nghiệm thu

- [ ] Sale tạo phiếu, loa Kho báo ngay; gửi lại cùng nội dung sau mất mạng không trùng phiếu.
- [ ] Kho cân/hủy, Sale xác nhận mua/hủy: Admin/Kho/Sale thấy trạng thái trong khoảng 5 giây, không tải lại toàn bộ.
- [ ] Phiếu hôm trước chưa hoàn tất tự chuyển Hủy và không hiện; phiếu hôm nay đủ 4 tab.
- [ ] Tạo phiếu nhập/xuất/chế biến: danh sách/Kiểm soát kho/KPI khớp, Kế toán thấy Chờ xác nhận.
- [ ] Panel Neon sau vài giờ: bucket Phiếu cân tiến về 10–25MB/ngày ở cùng sản lượng.

## Đóng băng

Không đổi cơ chế gương RAM/write-through/idempotency/vân tay, không kéo lại 7 ngày mặc định, không nạp lại toàn bộ sổ Kho sau mỗi phiếu, không tăng polling khi June chưa duyệt riêng kèm ước tính đường truyền.

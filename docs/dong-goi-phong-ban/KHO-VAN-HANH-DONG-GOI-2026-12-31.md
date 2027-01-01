# ĐÓNG GÓI VẬN HÀNH KHO VITOT — 31/12/2026

> Mốc: **v6.311226.13**. Gói này là chuẩn vận hành Kho sau rà soát nhập/xuất/chế biến/kiểm/phiếu cân/Tạo đơn/Kế toán ID POS/đệm POS. Sửa luồng trong gói phải June duyệt riêng; xong cập nhật gói + version mốc tại mục lục.

## 3 nguyên tắc June chốt 31/12/2026

1. **Hệ thống vận hành độc lập, không AI can thiệp.** App tự chạy bằng logic/cấu hình đã chốt. Chỉ mở sẵn cổng chờ kết nối nền tảng được cấu hình (POS, Neon, Drive, Gemini đọc số cân dự phòng); cổng chưa cấu hình không chặn luồng chính ngoài điểm bắt buộc đã chốt, không tự gọi dịch vụ ngoài phạm vi.
2. **Luồng vận hành tốt thì lean code gọn gàng rồi đóng gói.** Một chức năng một chỗ, một nguồn dữ liệu, xóa đường cũ chồng chéo sau nghiệm thu; không refactor làm lệch giao diện/logic đã khóa.
3. **Tối ưu đường truyền/token, hiệu suất tối đa.** Delta/gương RAM/đệm dùng chung, kéo đúng cửa sổ, không polling dày, không nạp toàn bảng sau mỗi thao tác; yêu cầu tốn truyền báo June trước kèm MB/ngày từng Neon, số truy vấn, KB/truy vấn và đánh đổi độ tươi.

## Nguồn dữ liệu chuẩn

- **POS** là master sản phẩm + tồn. Đệm danh mục POS nền máy chủ bằng Key POS Admin, chỉ biến thể active có mã mẫu thật, đồng bộ đầu ngày/mỗi 4 giờ trong khung 08:00–21:00/Admin thủ công; POS lỗi giữ đệm cũ. Tìm sản phẩm Kho/Sale/Tạo đơn trong đệm: 0 gọi POS, 0 đọc Neon mỗi lượt gõ; bỏ giá Kho/Sale/Tạo đơn, thu ngân/POS tính tiền.
- **Neon Kho** giữ chứng từ: phiếu nhập/xuất/chế biến/kiểm/đối soát, phiếu cân, ID POS Kế toán xác nhận, lịch sử. Phiếu app là chứng từ đối soát, không cộng tồn app lần hai.
- **Drive** giữ ảnh cân/chương trình/lịch sử Tạo đơn; Neon chỉ giữ mã/link ảnh.
- Ghi Neon ngay mốc quan trọng; RAM chỉ là gương hiển thị. Không giữ dữ liệu vận hành chỉ trong RAM chờ đẩy sau.

## Luồng chuẩn

### Nhập / Xuất / Chế biến — Kế toán xác nhận ID POS
- Kho tạo phiếu Nhập/Xuất thường/Chế biến → **Chờ Kế toán xác nhận**.
- Kế toán/Kế toán tổng hợp/Kế toán nội bộ/Admin tự thực hiện trên POS rồi điền **ID phiếu POS** mới hoàn thành/khóa phiếu; thiếu/sai định dạng ID bị chặn, **trùng ID POS được phép** vì một phiếu POS gồm nhiều sản phẩm/phiếu app.
- Trả Kho sửa bắt buộc lý do → **Kho cần sửa**. Kho/Kế toán/Admin thấy ID, người xác nhận, thời gian. Phiếu đã đẩy POS bỏ xóa/hủy trực tiếp.
- Mục đích xuất cố định bắt buộc: **Sang chế biến / Xuất bán / Hủy hàng hỏng / Chuyển kho**; hiện trên thẻ/modal/lịch sử/Kiểm soát kho. Danh sách phiếu lọc **Tìm theo mục đích**.
- Phiếu chế biến chỉ lấy phiếu xuất **Sang chế biến** còn lượng dùng được.
- Phiếu xuất Sale từ phiếu cân: **POS tự trừ tồn**, không chờ Kế toán xác nhận, không KPI/nút ID/trả sửa.

### Kiểm kho
- Phiếu kiểm chờ Kế toán/Giám đốc/Admin duyệt; duyệt mới điều chỉnh theo chênh lệch, từ chối bắt buộc lý do. Chưa chốt kiểm mù ABC/ngưỡng lệch — không tự triển khai.

### Phiếu cân
- Tab **Chờ cân / Chờ xác nhận / Đã mua / Hủy**; loa chỉ Chờ cân; chỉ hiển thị **hôm nay**; phiếu qua ngày tự hủy dòng chưa hoàn tất (June 01/01/2027).
- Mỗi dòng khối riêng toàn chiều rộng, nút của dòng ngay dưới dòng đó. Cân thường camera quét kg bắt số đầu tiên tự chụp/lưu; chụp dự phòng mở camera luôn. Thẻ sản phẩm Sale không có nút Chụp ảnh; Kho giữ chụp cân/dự phòng.
- Sale Chờ cân chỉ Hủy cân; Chờ xác nhận Xác nhận mua/Hủy/Xem ảnh/Gọi lại cân. Xác nhận mua bắt buộc mã đơn POS; cùng mã POS dùng ở phiếu cân khác được, chống xuất hai lần cùng dòng.
- `backordered` = hết hàng/đặt chờ, chưa mua/chưa xuất, không tính Đã mua.
- Tạo phiếu có mã chống trùng theo Sale, ghi phiếu + dòng một transaction; gương RAM/delta, vân tay đối soát 5 phút.

### Kho Tạo đơn
- Chức năng riêng, tuyệt đối không động Phiếu cân: chọn sản phẩm đệm POS + chụp cân → POS tạo đơn chờ thu ngân, không giá, POS tự cấp mã; lịch sử Drive một file đúng mã POS. Lỗi Drive không tạo trùng POS.

### Kiểm soát kho Kế toán
- Mặc định **Chờ xác nhận + Nhập + Hôm nay**; KPI 5 thẻ, lọc trạng thái/loại/kỳ/kho/mục đích, tải thêm 20 phiếu/lượt. Admin Kho KPI/chi tiết cùng nguồn, delta làm tươi ≤5 giây khi màn mở.

## Đường truyền đã tối ưu

- Phiếu cân không kéo 7 ngày mặc định; xác nhận mua/tạo phiếu Kho cập nhật tăng dần RAM.
- v6.311226.13: trả nguyên liệu chế biến, duyệt kiểm, hủy phiếu, Kế toán xác nhận/trả sửa ID POS cũng vá đúng phiếu trong RAM (`khoRamPatch`/`khoSlipIncremental`), không `loadKho()` nạp lại toàn bộ sổ; patch lỗi mới nạp lại làm lưới an toàn.
- `loadKho` tối đa 4 tab song song, chừa client pool cho probe/ghi; pool idle 240 giây. Vân tay theo nhóm, nhóm không đổi không nạp lại.
- Mục tiêu bucket Phiếu cân 10–25MB/ngày ở cùng sản lượng; số thật đọc panel Neon sau vài giờ vận hành, không kết luận chỉ bằng harness.

## Cổng kết nối cấu hình sẵn

| Cổng | Vai trò | Khi lỗi/chưa cấu hình |
|---|---|---|
| POS Pancake | Sản phẩm/tồn, đơn Tạo đơn, trừ tồn đơn bán | Giữ đệm POS cũ; tìm kiếm vẫn chạy, tạo đơn báo lỗi rõ không tạo trùng |
| Neon Kho | Chứng từ bền vững | Ghi thất bại báo lỗi, không coi hoàn thành; RAM không thay Neon |
| Google Drive | Ảnh cân, lịch sử Tạo đơn | Giữ form/trạng thái chờ, không tạo trùng POS/phiếu |
| Gemini | Đọc số cân dự phòng khi camera quét không bắt LED | Báo Admin/chụp lại; không tự nhập tay kg ngoài dự phòng June chốt |
| Render primary | Chạy app, một nhà ghi/lịch nền | Timer wake 07:50; host dài hạn chưa chốt, không tự chi tiền |

Không PIN/Key/secret trong tài liệu/chat/Drive/GitHub; chỉ báo có/không.

## File chủ

- `backend/modules/kho/{handlers,domain,index,weigh-mirror}.js`
- `backend/app-cu/server.js` — gương RAM, `loadKho`, `khoSlipIncremental`, `khoRamPatch`, đệm POS, vân tay/bucket đo
- `src/app/data/0404/0405/0448/0450/0451/0461/0464/0477/0479*.js`
- Gói liên quan: [KHO-PHIEU-CAN.md](KHO-PHIEU-CAN.md), [KHO-NHAP-KE-TOAN-ID-POS.md](KHO-NHAP-KE-TOAN-ID-POS.md), [KIEM-SOAT-KHO-KE-TOAN.md](KIEM-SOAT-KHO-KE-TOAN.md), [DEM-POS-NEN-KHO-SALE-2026-12-29.md](DEM-POS-NEN-KHO-SALE-2026-12-29.md), [TOI-UU-DU-LIEU-TRONG-NGAY-KHO-SALE-ADMIN-2026-12-31.md](TOI-UU-DU-LIEU-TRONG-NGAY-KHO-SALE-ADMIN-2026-12-31.md)

## Checklist nghiệm thu máy thật

- [ ] Kho tìm sản phẩm đầu ca ra thẻ đúng mã mẫu/thuộc tính/tồn, không giá.
- [ ] Tạo Nhập/Xuất/Chế biến → Kế toán điền ID POS (kể cả trùng ID) khóa phiếu; trả sửa có lý do.
- [ ] Xuất mục đích cố định; chế biến chỉ lấy Sang chế biến còn lượng.
- [ ] Duyệt/từ chối kiểm kho; hủy phiếu kèm lý do; trạng thái cập nhật ngay không tải lại toàn bộ.
- [ ] Sale tạo phiếu cân loa báo ngay; Kho cân, Sale xác nhận mua mã POS, không xuất trùng.
- [ ] Kho Tạo đơn ra mã POS + file Drive đúng mã.
- [ ] Panel Neon sau vài giờ: bucket Phiếu cân tiến về 10–25MB/ngày, Neon Kho không vượt mốc cảnh báo do nạp toàn bộ.

## Chờ June chốt, chưa tự triển khai

- Hàng chờ ngoại lệ kiểm soát Kho/chứng từ đích/quét đóng gói/kiểm mù ABC/định mức yield/SLA báo đỏ.
- Ảnh bắt buộc xuất/nhập theo rủi ro; ma trận phân quyền Nhân viên/Quản lí/BLĐ.
- Host dài hạn không chi tiền; cơ chế tự khôi phục timer wake A/B; panel Neon/Render số thật.
- Tem PVC/máy in tem; tự in ĐÃ THU TIỀN Thu ngân riêng.

## Đóng băng

Không đổi giao diện/logic/dữ liệu Kho trong gói, không kéo lại 7 ngày mặc định, không nạp toàn bộ sổ sau mỗi thao tác, không tăng polling, không thêm phụ thuộc AI vào luồng chính khi June chưa duyệt riêng kèm ước tính đường truyền.

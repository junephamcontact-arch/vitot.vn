# Checklist v2.221226.48 — HRM đợt 1

Theo đặc tả HRM June gửi 23/12/2026, chưa push.

## Đã dựng

1. **Hồ sơ gốc:** một dòng `staff`, mã nhân viên `VT-####` duy nhất, mã chấm công duy nhất; liên hệ khẩn cấp, ngân hàng, ảnh/file, trạng thái Đã nghỉ giữ hồ sơ. Nhân viên đề xuất sửa, HCNS duyệt; HCNS/Admin sửa trực tiếp có nhật ký.
2. **Lịch/ca:** cấu hình ca STD/S/C/OFF/P/Đ, xếp lịch từng người/ngày chống trùng, khóa/mở khóa khoảng lịch, đồng bộ lịch hiện hành `sale_schedule` + `att_modes` để chấm công cũ không gián đoạn.
3. **Chấm công:** bất thường từ cờ hiện hành + chưa chấm vào/ra; giải trình thành đơn duyệt; duyệt ghi điều chỉnh công riêng, không sửa/xóa bản chấm gốc.
4. **Đơn từ:** nghỉ phép/không lương/ốm/thai sản/việc riêng/bù, đổi ca, tăng ca, đi muộn/về sớm, giải trình, sửa hồ sơ. Luồng quản lí bộ phận → HCNS, nghỉ từ 3 ngày thêm Giám đốc; không tự duyệt; từ chối bắt lý do; hủy đơn chờ duyệt.
5. **Duyệt cập nhật liên quan:** nghỉ cập nhật lịch + điều chỉnh công + trừ phép một lần; đổi ca cập nhật lịch hai người; tăng ca/muộn sớm/giải trình ghi công; sửa hồ sơ cập nhật hồ sơ gốc; thông báo người gửi.
6. **Phép:** HCNS cấp/điều chỉnh, sổ phép cấp/đã dùng/chờ duyệt/còn khả dụng; khóa chống trừ hai lần theo đơn.
7. **Thông báo/quy định:** đối tượng nhận, phiên bản, hiệu lực, xác nhận đọc.
8. **Nhật ký:** `hrm_audit` + sự kiện đơn + nhật ký thao tác chung, ghi người/vai trò/trước/sau/lý do; không xóa dữ liệu nghiệp vụ HRM.
9. **Cổng nhân viên:** tại Tài khoản, chỉ hồ sơ/lịch/đơn/phép/thông báo của chính mình; tạo đơn và đề xuất sửa hồ sơ.
10. **Dashboard HCNS:** giữ giao diện demo/sidebar/nút 10px, 5 số chính quân số/đang làm/đơn chờ/bất thường/thiếu hồ sơ.
11. **Phân quyền backend:** Admin hệ thống, Giám đốc, HCNS quản trị, HCNS nghiệp vụ, Kế toán, quản lí bộ phận, nhân viên. Kế toán không sửa hồ sơ gốc; quản lí chỉ bộ phận mình.
12. **TEST:** hồ sơ TEST Nguyễn Anh Thư tách `is_test`, không cấp PIN, không trộn số thật; chỉ Admin/HCNS quản trị mở phạm vi TEST.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.48/harness.mjs`: **30 PASS, 0 FAIL** (TC01–TC30).
- `npm run check` và `npm run build`: chạy trước khi báo, số file/màn ghi trong báo cáo bàn giao.
- Chưa push/deploy, chưa nghiệm thu Neon thật/máy thật.

## June/HCNS nghiệm thu sau khi bản lên

1. HCNS mở Trang chủ: 5 số HRM khớp quân số/đơn chờ/bất thường.
2. Nhân sự: mỗi người có mã VT duy nhất; nhân viên gửi đề xuất sửa SĐT, HCNS duyệt, hồ sơ gốc đổi.
3. HCNS cấp phép 12 ngày cho một người, nhân viên xin nghỉ phép 2 ngày: quản lí duyệt rồi HCNS duyệt, lịch thành P, phép còn giảm đúng 2, duyệt lại không trừ thêm.
4. Xin nghỉ 3 ngày: qua quản lí/HCNS vẫn chờ Giám đốc.
5. Đổi ca hai người, tăng ca, đi muộn/về sớm, giải trình chưa chấm: duyệt xong lịch/công điều chỉnh cập nhật, bản chấm gốc giữ nguyên.
6. Ban hành quy định toàn công ty: nhân viên xác nhận đọc, HCNS thấy trạng thái.
7. Tài khoản nhân viên thường không thấy hồ sơ/đơn người khác; quản lí không duyệt bộ phận khác; Kế toán không sửa hồ sơ gốc.
8. Tạo/kiểm tra TEST Nguyễn Anh Thư: số thật không đổi.

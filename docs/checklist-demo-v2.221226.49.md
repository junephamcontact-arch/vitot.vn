# Checklist v2.221226.49 — HRM đợt 2

Theo đặc tả HRM June gửi 23/12/2026, chưa push.

## Đã dựng

1. **Hợp đồng/hồ sơ pháp lý:** lập thử việc/xác định thời hạn/không xác định thời hạn/thời vụ, số hợp đồng, hạn, hết thử việc, file Drive, hồ sơ còn thiếu. Lập/sửa đổi loại luôn **chờ duyệt**, không tự chuyển chính thức; Giám đốc/HCNS quản trị/Admin duyệt mới hiệu lực, cập nhật hồ sơ gốc, bản cũ thành đã thay thế; không tự duyệt của mình, từ chối bắt lý do.
2. **Cảnh báo pháp lý:** hợp đồng sắp hết 45 ngày/đã hết hạn, thử việc còn 15 ngày/quá hạn chưa duyệt chính thức, chờ duyệt, thiếu file/hồ sơ, chưa có hợp đồng.
3. **Nghỉ việc bàn giao:** checklist 6 mục quản lí bộ phận/HCNS/Kế toán/IT/tài sản/Ban Giám đốc, đúng vai trò xác nhận từng mục; mục tài sản chặn khi còn tài sản chưa thu hồi; đủ 6/6 mới chuyển **Đã nghỉ giữ hồ sơ** + khóa phiên đăng nhập.
4. **Tài sản:** thêm/sửa mã duy nhất, cấp phát/thu hồi/hỏng/mất/bảo trì/thanh lí, hỏng/mất bắt ghi tình trạng, lịch sử từng lượt, giá trị cho Kế toán.
5. **BHXH:** số BHXH, tham gia/báo tăng/báo giảm/tạm dừng/đóng lại/điều chỉnh mức đóng, lịch sử tăng giảm; **tỷ lệ BHXH/BHYT/BHTN cấu hình trên giao diện** (Admin/HCNS quản trị, có hiệu lực/ghi chú quy định/phiên bản), không hard-code; chưa cấu hình thì báo cáo hiện "Chưa cấu hình", không tính tiền.
6. **Báo cáo:** HCNS (hồ sơ/hợp đồng/cảnh báo), vận hành (đơn/lịch/bất thường), Kế toán (BHXH + lịch sử/tài sản/bàn giao); lọc bộ phận/từ–đến ngày/trạng thái, xuất CSV có BOM mở Excel; quyền theo vai trò, quản lí chỉ bộ phận mình; **ghi nhật ký xuất** người/thời gian/bộ lọc/số dòng.
7. **Cảnh báo dashboard HCNS:** 8 số đợt 2 + danh sách khẩn/cần xử lí gồm hợp đồng, thử việc, thiếu hồ sơ, bàn giao, tài sản hỏng/mất/chưa thu hồi, chưa đóng BHXH, chưa cấu hình tỷ lệ.
8. **Cổng nhân viên:** hợp đồng/tài sản/BHXH/bàn giao của chính mình tại Tài khoản.
9. **Giữ nguyên:** giao diện demo/sidebar/nút 10px, chấm công/lịch hiện hành không đụng, TEST tách thật mọi bảng mới, nhật ký HRM mọi thao tác.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.49/harness.mjs`: **28 PASS, 0 FAIL**.
- `npm run check` và `npm run build`: chạy trước khi báo, số file/màn ghi trong báo cáo bàn giao.
- Chưa push/deploy, chưa nghiệm thu Neon thật/máy thật.

## June/HCNS nghiệm thu sau khi bản lên

1. HCNS lập hợp đồng thử việc hết hạn trong 10 ngày: dashboard cảnh báo thử việc; chưa duyệt thì chưa thành chính thức.
2. Giám đốc/HCNS quản trị duyệt hợp đồng chính thức: hồ sơ gốc đổi loại/hạn hợp đồng.
3. Tạo bàn giao nghỉ việc: từng vai trò xác nhận đúng mục của mình; còn tài sản chưa thu hồi thì mục tài sản bị chặn; đủ 6/6 người chuyển Đã nghỉ, không đăng nhập được, hồ sơ còn.
4. Thêm tài sản, cấp phát, thu hồi, ghi hỏng/mất có lý do: lịch sử đủ từng lượt.
5. Cấu hình tỷ lệ BHXH theo quy định hiện hành, ghi tham gia/báo tăng/báo giảm: tiền NLĐ/công ty tính đúng tỷ lệ đã cấu hình.
6. Xuất 3 báo cáo CSV lọc bộ phận/ngày: file mở Excel đúng tiếng Việt, nhật ký xuất có người/thời gian/số dòng; nhân viên thường không xuất được.

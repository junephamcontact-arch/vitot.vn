# Checklist v2.221226.50 — HRM đợt 3: lương/thưởng/chuyên cần

Theo đặc tả HRM June gửi 23/12/2026, chưa push.

## Đã dựng

1. **Luồng kỳ lương tách người:** mở kỳ → quản lí xác nhận vận hành bộ phận mình → **HCNS chốt công** (đọc chấm công gốc + lịch P/Đ + điều chỉnh đã duyệt, ghi bảng công lương riêng, không sửa bản chấm gốc; điều chỉnh tay trước chốt bắt lý do, mở lại chốt công Admin/HCNS quản trị bắt lý do) → **Kế toán tính lương** → **Kế toán đối chiếu** (cộng dòng so tổng, bắt trùng dòng/thiếu lương cơ bản/thực lĩnh âm/cảnh báo) → trình duyệt → **Giám đốc/Admin duyệt lương** (người tính/trình không tự duyệt, từ chối bắt lý do) → **thanh toán tách duyệt** (người duyệt không thanh toán, HCNS không mặc nhiên thanh toán, ghi chứng từ) → **khóa kỳ** (chặn mọi sửa, mở khóa chỉ Admin/Giám đốc bắt lý do). Mọi bước ghi nhật ký kỳ + nhật ký HRM.
2. **Tính lương:** lương cơ bản theo ngày công/phép có lương trên ngày công chuẩn cấu hình, phụ cấp cấu trúc + phụ cấp kỳ, thưởng, thưởng chuyên cần theo cấu hình (công tối thiểu/muộn tối đa), tăng ca theo hệ số cấu hình, khấu trừ/tạm ứng/phạt, trừ BHXH người lao động theo tỷ lệ BHXH đã cấu hình đợt 2, chi phí nhân sự gồm BHXH công ty.
3. **Cấu trúc lương:** HCNS lập lương cơ bản/phụ cấp từng người **chờ duyệt**, Giám đốc/HCNS quản trị/Admin duyệt mới áp dụng, không tự duyệt của mình/bản mình lập, bản cũ thành đã thay thế. Kế toán không sửa cấu trúc gốc.
4. **Công thức cấu hình có phiên bản:** ngày công chuẩn, giờ chuẩn, hệ số tăng ca, thưởng chuyên cần, trừ muộn, làm tròn, hiệu lực/ghi chú; Admin/HCNS quản trị lưu phiên bản mới, khôi phục bản cũ thành phiên bản mới; **không hard-code tỷ lệ/phụ cấp/chuyên cần chưa chốt** — chưa cấu hình ngày công chuẩn thì chặn tính, khoản chưa cấu hình bằng 0 kèm cảnh báo; kỳ đã tính giữ ảnh chụp công thức + số phiên bản.
5. **Phân quyền lương chi tiết riêng:** Admin/Giám đốc mặc định; HCNS/Kế toán chỉ khi được Admin/Giám đốc cấp quyền riêng (cấp/thu hồi tại màn Lương, ghi nhật ký); **quản lí bộ phận không bao giờ xem lương chi tiết** — chỉ thấy công bộ phận mình, payload không gửi số tiền; HCNS chưa có quyền chỉ thấy công, không thấy tiền.
6. **Phiếu lương cổng nhân viên:** kỳ duyệt xong nhân viên thấy phiếu của mình tại Tài khoản (công, lương, phụ cấp, thưởng, chuyên cần, tăng ca, khấu trừ, thực lĩnh), gửi **thắc mắc lương** trên phiếu; HCNS/Kế toán trả lời/đóng, nhân viên nhận thông báo.
7. **Chi phí nhân sự báo cáo:** bảng chi phí theo bộ phận kỳ gần nhất tại màn Lương (quyền chi tiết), xuất CSV **Báo cáo chi phí nhân sự / lương** lọc bộ phận/từ–đến ngày/trạng thái kỳ, kèm tổng theo kỳ/bộ phận, ghi nhật ký xuất.
8. **Giữ nguyên:** giao diện demo màn Lương/Tài khoản, sidebar, nút 10px; chấm công hiện hành không đụng; TEST tách thật mọi bảng lương + công thức TEST riêng, công TEST nhập tay trước chốt.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.50/harness.mjs`: **20 PASS, 0 FAIL** (TC01–TC14 yêu cầu + cấu trúc lương/quản lí xác nhận/giao diện/chấm công/TEST/version).
- `npm run check`: đạt 537 file, registry 13 bộ phận.
- `npm run build`: đạt 13 bộ phận, 200 lượt màn, 83 CSS + 453 JS.
- Chưa push/deploy, chưa nghiệm thu Neon thật/máy thật.

## June/HCNS/Kế toán nghiệm thu sau khi bản lên

1. Admin/Giám đốc cấp quyền lương chi tiết cho Kế toán tại màn Lương; tài khoản quản lí bộ phận mở màn Lương chỉ thấy công, không thấy tiền.
2. Admin/HCNS quản trị cấu hình công thức (ngày công chuẩn, hệ số tăng ca, chuyên cần nếu đã chốt; chưa chốt để trống).
3. HCNS lập cấu trúc lương 1 người, Giám đốc/HCNS quản trị duyệt; chưa duyệt thì tính lương cảnh báo chưa có lương cơ bản.
4. Mở kỳ lương, quản lí xác nhận vận hành, HCNS chốt công, Kế toán tính → đối chiếu → trình duyệt.
5. Giám đốc duyệt lương (người tính không tự duyệt được), Kế toán khác người duyệt thanh toán, khóa kỳ; sửa khoản kỳ sau khóa bị chặn.
6. Nhân viên vào Tài khoản xem phiếu lương, gửi thắc mắc; HCNS/Kế toán trả lời.
7. Xuất báo cáo chi phí nhân sự CSV lọc bộ phận/kỳ, kiểm tra nhật ký xuất.

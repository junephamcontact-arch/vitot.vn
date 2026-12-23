# Checklist v2.221226.51 — HRM đợt 4: tuyển dụng/đào tạo/KPI/khen thưởng-kỷ luật/phúc lợi/tài sản nâng cao

Theo đặc tả HRM June gửi 23/12/2026, chưa push.

## Đã dựng

1. **Tuyển dụng:** quản lí đúng bộ phận/HCNS đề xuất **nhu cầu** (vị trí/bộ phận/số lượng/hạn cần người/lý do) → **Giám đốc/HCNS quản trị/Admin duyệt**, người đề xuất không tự duyệt, từ chối bắt lý do → nhu cầu đã duyệt mới thêm **ứng viên** (nguồn/CV giai đoạn: Mới → Sàng lọc → Phỏng vấn → Đề nghị nhận việc → Đã tiếp nhận; loại/rút bắt lý do, không nhảy giai đoạn) → **phỏng vấn** nhiều vòng (lịch/người phỏng vấn/đạt-không đạt/điểm) → **tiếp nhận thành hồ sơ** chỉ HCNS/Admin khi ứng viên ở Đề nghị nhận việc hoặc đã phỏng vấn đạt: tạo đúng **một hồ sơ gốc staff + mã nhân viên duy nhất** (VT-/TEST-), chống trùng tên/số điện thoại, chưa cấp PIN tại bước này, đủ số lượng tự đóng tuyển.
2. **Đào tạo:** **kế hoạch** lập → trình duyệt → Giám đốc/HCNS quản trị/Admin duyệt (người lập không tự duyệt, trả lại bắt lý do) → **lớp** chỉ mở từ kế hoạch đã duyệt (giảng viên/địa điểm/sĩ số/**điểm đạt cấu hình, chưa chốt để trống không tự điền**) → đăng ký học (nhân viên tự đăng ký, quản lí hộ đúng bộ phận, chặn đủ sĩ số) → **điểm danh** có mặt/vắng/vắng có phép + **kết quả** điểm/đạt-chưa đạt theo điểm đạt của lớp.
3. **KPI:** **mục tiêu + chỉ tiêu** (tên/mục tiêu/đơn vị/trọng số/chiều cao-thấp tốt) theo kỳ từng nhân viên → trình duyệt → quản lí đúng bộ phận/HCNS/Giám đốc duyệt (nhân viên không tự duyệt của mình, đã duyệt không sửa chỉ tiêu) → nhập **kết quả thực tế**, điểm tính trung bình trọng số % đạt (chỉ tiêu chưa có kết quả không tính, không tự điền) → **tự đánh giá → quản lí đánh giá → HCNS quản trị/Giám đốc/Admin chốt**, nhân viên nhận thông báo điểm chốt.
4. **Khen thưởng/kỷ luật:** quản lí đúng bộ phận/HCNS lập **hồ sơ chờ duyệt** (không tự lập cho mình, lý do bắt buộc, số tiền nếu có) → Giám đốc/HCNS quản trị/Admin duyệt/từ chối bắt lý do, người lập không tự duyệt; duyệt xong thông báo nhân viên; số tiền chỉ HCNS/Giám đốc/Admin và chính nhân viên thấy.
5. **Phúc lợi:** HCNS **cấu hình** (mô tả/điều kiện/giá trị/suất/thời gian đăng ký, bật-ngừng) → nhân viên **đăng ký** của mình (chặn ngoài thời gian, đủ suất, đăng ký trùng đang chờ/đã duyệt) → HCNS/Admin/Giám đốc **duyệt/từ chối bắt lý do** (không tự duyệt của mình), nhân viên hủy đăng ký đang chờ, nhận thông báo kết quả.
6. **Tài sản nâng cao:** bổ sung vị trí/hết bảo hành/bảo trì tiếp theo/kiểm kê gần nhất trên tài sản đợt 2; **lên lịch bảo trì/sửa/kiểm tra** → hoàn thành ghi ngày/chi phí/hẹn lần sau; **kiểm kê** ok/hỏng/mất/lệch (không ok bắt ghi chú, hỏng → trạng thái hỏng, mất → trạng thái mất, ghi sự kiện tài sản); cảnh báo quá hạn/sắp bảo trì, sắp hết bảo hành, kiểm kê có vấn đề.
7. **Cổng nhân viên + dashboard/cảnh báo:** Tài khoản hiện đào tạo/KPI/khen thưởng-kỷ luật/phúc lợi/tài sản **của mình** + đăng ký phúc lợi; dashboard HCNS 8 số đợt 4 + cảnh báo nhu cầu chờ/quá hạn, phỏng vấn hôm nay/chưa ghi kết quả, lớp sắp mở, KPI chờ/quá hạn đánh giá, hồ sơ chờ duyệt, phúc lợi sắp đóng/chờ duyệt, bảo trì/bảo hành/kiểm kê.
8. **Phân quyền + giữ nguyên:** backend kiểm quyền mọi thao tác (quản lí chỉ bộ phận mình, nhân viên chỉ của mình, duyệt tách người lập); giao diện demo màn HCNS/Nhân sự/Tài khoản, sidebar, nút 10px; **chấm công hiện hành không đụng**; TEST tách thật `is_test` mọi bảng đợt 4, tiếp nhận TEST tạo hồ sơ TEST riêng; mọi thao tác ghi nhật ký HRM.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.51/harness.mjs`: **20 PASS, 0 FAIL** (TC01–TC20 bảng/luồng duyệt/giai đoạn ứng viên/tiếp nhận/đào tạo/KPI trọng số/khen-kỷ/phúc lợi/bảo trì-kiểm kê/cổng nhân viên/cảnh báo/giao diện/chấm công/TEST/nhật ký/version).
- `npm run check`: đạt 539 file, registry 13 bộ phận.
- `npm run build`: đạt 13 bộ phận, 200 lượt màn, 85 CSS + 454 JS.
- Chưa push/deploy, chưa nghiệm thu Neon thật/máy thật.

## June/HCNS nghiệm thu sau khi bản lên

1. Quản lí đề xuất nhu cầu tuyển 1 vị trí, Giám đốc/HCNS quản trị duyệt (người đề xuất tự duyệt phải bị chặn).
2. Thêm ứng viên, xếp phỏng vấn, ghi đạt, chuyển Đề nghị nhận việc, HCNS tiếp nhận → kiểm tra hồ sơ gốc + mã nhân viên mới, chưa có PIN; tiếp nhận lại ứng viên cũ/trùng tên phải bị chặn.
3. Lập kế hoạch đào tạo trình duyệt, duyệt xong mở lớp đặt điểm đạt, đăng ký học viên, điểm danh + nhập điểm kiểm tra đạt/chưa đạt.
4. Giao KPI 2 chỉ tiêu có trọng số, duyệt, nhập kết quả, tự đánh giá, quản lí đánh giá, chốt điểm đối chiếu tính tay.
5. Lập hồ sơ khen thưởng và kỷ luật, duyệt/từ chối; nhân viên xem của mình tại Tài khoản.
6. Cấu hình phúc lợi có suất/thời gian, nhân viên đăng ký, HCNS duyệt; đăng ký trùng/ngoài thời gian phải bị chặn.
7. Tài sản: lên lịch bảo trì quá hạn xem cảnh báo, hoàn thành bảo trì, kiểm kê hỏng/mất kiểm tra trạng thái tài sản đổi đúng.
8. Tài khoản nhân viên thường mở HCNS/Nhân sự/Tài khoản chỉ thấy dữ liệu của mình; quản lí chỉ thấy bộ phận mình.

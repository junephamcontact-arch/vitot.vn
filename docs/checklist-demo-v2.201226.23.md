# Checklist v2.201226.23 (local, chưa đẩy)

June 20/12/2026: rà chặt CRUD Neon toàn app; Ship xác nhận đơn vẫn còn gây rối — chỉ cần ghi nhận đơn Ship xác nhận để đối soát COD/phí ship; bỏ thanh kéo cuộn hiển thị toàn app, vẫn cuộn được.

## Nguyên nhân gốc (3 audit đọc code v22)
- Ship: điều kiện hiển thị là claim + trạng thái POS, kết quả nằm sổ khác; chỉ POS 16 mới nhả claim; đệm hồ 20s không xóa khi xác nhận; claim không kiểm tra đã có kết quả; lưu claim thay toàn bảng từ RAM cũ hồi sinh claim; reconcile dựng lại claim từ dòng mở trùng; client chỉ loại status 16, lastGood cũ sống lại khi lỗi mạng.
- CRUD Neon: 4 nguồn sự thật song song (bảng Neon, Sheet cầu tạm, hộp workflow ghi đè 1 dòng, gương RAM); báo ok trước khi ghi bền + lỗi ghi bị nuốt; retry mù mutation 3 tầng ghi đôi; cache dữ liệu 15 phút không xóa sau ghi; snapshot dùng chung client ghi đè dữ liệu Neon; toast thành công trước máy chủ ở một số form (còn tồn, xem caveat).

## Đã sửa v23
- Ship: sổ kết quả là nguồn sự thật. Đơn đã có kết quả bị loại khỏi Đơn của tôi + hồ 8/9, claim ma bị xóa đúng dòng, không nhận lại được (409 ORDER_ALREADY_DONE) kể cả POS còn 8/9. POS sang trạng thái kết thúc 3/5/6/7/15/16 là rời Đơn của tôi ngay + ghi sổ kết thúc đối soát, không chờ ĐÃ THU TIỀN. Xóa claim đúng 1 dòng ở confirm/outcome/tự dọn, không thay toàn bảng. Reconcile không dựng lại claim cho đơn đã có kết quả. Đệm hồ xóa thẻ đơn vừa xác nhận. Client: tombstone mã đã xác nhận trong phiên, delta trạng thái kết thúc xóa thẻ ngay, lỗi mạng không sống lại thẻ đã xác nhận.
- CRUD: không retry mù mutation (proxy lớp ngoài, neonQuery HTTP→pg, dbQuery backend) — chỉ câu đọc/GET mới thử lại; câu ghi mất đáp báo chưa rõ kết quả, không ghi đôi. Workflow ghi bền xong mới báo thành công (8 đường), lỗi ghi bền tự ghi lại sau 5 giây, không nuốt. Ghi qua backend xong xóa đệm dữ liệu 15 phút ngay. CRUD Neon generic: lỗi nhật ký sau khi dòng đã ghi không biến thành lỗi thao tác. Snapshot dùng chung gỡ khóa Neon-backed (báo cáo Sale, chấm công, OT, chương trình Sale, thông báo, ảnh bill Ship, nhân sự...) — Neon là nguồn duy nhất, snapshot cũ không áp đè nữa.
- Giao diện: ẩn thanh cuộn hiển thị toàn app (CSS 0071), vẫn cuộn chuột/cảm ứng/bàn phím.

## Kiểm chứng local
- node --check: server.js, backend/app-cu/server.js, 0394/0415/0426 đạt.
- npm run check + npm run build + healthz local v2.201226.23 (xem báo cáo phiên APP).

## Caveat / chưa làm trong v23
- Chưa đẩy GitHub/deploy theo lệnh; June chưa nghiệm thu máy thật.
- Toast thành công trước máy chủ ở form "act" (OT, sửa báo cáo, phiếu Kho đơn lẻ...) và nút demo snapshot-only (chế biến, KPI plan, hợp đồng/lương HCNS...) chưa nối thật/khóa nút — cần đợt riêng theo đặc tả, không vá lẻ.
- Hàng chờ client bền khi điện thoại Ship mất mạng thật chưa có; COD thực thu Hoàn 1 phần chưa có cột riêng (còn trong lý do); phí ship Hoàn/Hủy tính thế nào chờ June chốt.
- Hai service vitot + vitot-vn cùng chạy vẫn là rủi ro ghi đè hộp workflow; cần ngừng vitot-vn theo lệnh một địa chỉ (June duyệt thao tác cụ thể).

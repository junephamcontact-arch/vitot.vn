# Checklist v2.221226.47 — Nhân viên nghỉ chuyển Đã nghỉ, giữ hồ sơ

June chốt 23/12/2026, chưa push.

## Đã sửa

1. **Hồ sơ giữ nguyên:** thao tác xóa nhân sự nay chuyển trạng thái **Đã nghỉ** trong Neon Nhân viên + workflow, không xóa bản ghi staff. Hồ sơ nghiệp vụ, lịch sử công, lương, nhật ký giữ để Admin/HCNS tra cứu (danh sách hồ sơ vẫn hiện người Đã nghỉ).
2. **Chỉ xóa tài khoản đăng nhập:** PIN bị xóa trắng, phiên đăng nhập, thiết bị, PIN tạm, cờ bắt đổi PIN, mục thiết bị chờ/chặn bị gỡ.
3. **Đã nghỉ không vận hành hiện hành:** không đăng nhập được (phiên/PIN mất + mọi danh sách hiện hành lọc active), không hiện trong lịch/chấm công hiện hành và danh sách bộ phận hiện hành.
4. **Hộp xác nhận nêu rõ:** "Chuyển Đã nghỉ", giữ hồ sơ/lịch sử công/lương/nhật ký, chỉ xóa tài khoản đăng nhập, không hiện lịch/chấm công hiện hành; ô Lý do nghỉ, nút Chuyển Đã nghỉ.

## Kiểm chứng local

- Harness `workspace/kiem-tra-vitot-vn-v2.221226.47/harness.mjs`: **16 PASS, 0 FAIL**.
- `npm run check` đạt 528 file/13 bộ phận; `npm run build` đạt 200 lượt màn.
- Chưa push/deploy, chưa nghiệm thu máy thật/Neon thật.

## June nghiệm thu sau khi bản lên

1. Admin/HCNS chuyển một nhân viên Đã nghỉ: hồ sơ vẫn tra cứu được, trạng thái Đã nghỉ.
2. Nhân viên đó đăng nhập PIN cũ: không vào được.
3. Lịch/chấm công hiện hành và danh sách bộ phận không còn tên người Đã nghỉ; lịch sử công/lương cũ vẫn xem được.

# Checklist v2.221226.10 — Bỏ công tắc bật/tắt đăng kí lịch

June chốt 22/12/2026: mặc định không cần đưa công tắc đăng kí lịch vào cài đặt.

## Đã sửa
- Client `0397-dang-ki-lich-admin-bat-tat.js`: gỡ banner/công tắc khỏi mọi màn (`schedBannerHTML` rỗng, DOM sót bị gỡ), bỏ poll hỏi chính sách khóa/mở, `state.schedOpen` luôn `true`, nút/form đăng kí lịch không bị mờ/khóa, bấm công tắc sót từ bản cũ không khóa được nữa.
- Client `0394`: `scheduleBlocked` từ máy chủ cũ không khóa client nữa.
- Máy chủ `server.js`: `schedulePolicy` luôn `open:true` bất kể giá trị khóa cũ đã lưu; POST `/api/schedule-policy` từ client cũ gửi khóa cũng chỉ ghi nhận mở và đồng bộ backend cũ thành mở.
- Backend cũ: `scheduleWindowState` luôn mở bất kể `schedule_window` khóa cũ; endpoint đồng bộ nội bộ và `schedule-window` ép mở. Ngày đã qua vẫn khóa sửa như cũ.
- Không thêm cài đặt thay thế, không đổi dữ liệu/lịch đã đăng kí.

## Kiểm chứng
- Harness PC 1440 + Mobile 390 màn lịch Admin/nhân viên: không còn banner/công tắc, nút đăng kí lịch bật, không tràn, 0 lỗi JS.
- Chưa June nghiệm thu máy thật.

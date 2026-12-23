# Checklist v2.221226.85 — Một service hồ, claim một nguồn, khóa một nhà

- Vận đơn/Ship cùng `shipPoolAssemble85`: POS trạng thái duy nhất, overlay snapshot một luật, POS 2 rời hồ 8/9 Vận đơn nhưng Ship giữ mine, POS 6/7 rời mọi luồng + dọn claim một lần, đọc bù mã thiếu tối đa 60.
- Claim một nguồn `ship_claims`/gương RAM ở endpoint hồ; bỏ reconcile toàn sổ khỏi hai endpoint, Vận đơn chốt claim tươi cuối lượt. Không tự bịa quyền/key; probe/hợp key giữ tới khi June cấp quyền đọc hồ + sửa key Chiến/Bảo/Hoàng.
- Thông báo một đường `/api/legacy/messages?scope=inbox-today`; bỏ `hr.notifications` khỏi client/registry, server stub rỗng cho client cũ không query Neon.
- Chấm công Neon cửa sổ 62 ngày, lịch tháng trước→tháng sau, cửa sổ vào vân tay; workflow cùng cửa sổ; Sale schedule/OT cùng cửa sổ, OT bỏ `staffShifts` trùng.
- Khóa một nhà `VITOT_HOME_ROLE=primary|secondary`: secondary ép tắt ghi/nền/activity/metrics/retention-request/connSave kể cả cờ cũ =1, POST/PUT/PATCH/DELETE 423 trừ login/logout/presence; primary không khóa nhầm `.click`; thiếu vai trò giữ hành vi cũ + healthz `homeRole:"unset"`. Bỏ shipnote theo hostname. Blueprint/env không tự phong nhà chính.
- Giảm đệm/poll chồng: SSE là đường chính, poll dự phòng khi SSE đứt 15 giây + cổng `pollMs`, boot Ship 5 giây thay 1 giây; không thêm polling/truyền nền.
- Giảm truyền ước tính: bỏ dataset thông báo 300 dòng/lượt kéo HR khi đổi + payload Admin/HCNS; chấm công/lịch/Sale chỉ cửa sổ dùng thật thay 300–1000 dòng toàn thời gian; messages chỉ inbox hôm nay thay 200 tin hai chiều; secondary không flush metrics/activity/retention/connSave. Số MB thật đo panel Neon sau live, không suy từ số dòng.
- Kiểm chứng local: harness 18 PASS; `npm run check` 541 file/13 bộ phận; `npm run build` 200 lượt màn, 85 CSS + 456 JS.
- Sau push: đặt `VITOT_HOME_ROLE=primary` nhà `.click`, `secondary` mọi nhà phụ/Railway, kiểm `/healthz` từng nhà; nghiệm thu máy thật Ship/Vận đơn cùng mã, thông báo đọc, lịch/chấm công.

# Checklist v1.191226.22 — Production chuẩn demo
- [x] Demo là nền duy nhất: layout/màu/font/padding/margin/bo góc/hover/transition/responsive/icon/badge/component/CSS variables giữ nguyên.
- [x] Mock thành State động API/DB: /api/data, /api/workflow, /api/actions, /api/connections, /api/settings; env phía server, khóa không ra client.
- [x] onClick/onChange/onSubmit/filter/search/pagination/phân quyền: lớp 0389 + workflow server, xóa/hủy xác nhận, chỉ báo thành công sau khi server ghi.
- [x] Loading/Empty/Error giữ khung demo, nút X/Thử lại.
- [x] Không tràn ngang/chữ dọc: cột bảng tối thiểu, bảng cuộn trong khung .dt-wrap demo, bỏ overflow-wrap:anywhere, lưới KPI co đúng demo, thanh biểu đồ co trong khung.
- [x] Quét 184 lượt màn 13 bộ phận PC 1440x900 + Mobile 390x844: 0 tràn ngang, 0 cột chữ dọc.
- [x] npm run check + npm run build đạt. package.json version 1.191226.22.
- [ ] June nghiệm thu máy thật sau deploy (parent đẩy).

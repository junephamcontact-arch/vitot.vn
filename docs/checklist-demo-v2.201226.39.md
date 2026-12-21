# CHECKLIST v2.201226.39 — CHẤM CÔNG HÔM NAY GIỮ NGƯỜI ĐÃ RA CA (LOCAL, CHƯA ĐẨY)

Ngày: 21/12/2026. June chưa nghiệm thu máy thật. Không đẩy GitHub,
không deploy theo lệnh.

## Lỗi June báo
- Phần chấm công khi kết thúc tự động biến mất; quản lí không xem
  được hôm nay nhân viên vào/ra thế nào, có vi phạm/gian lận không.

## Nguyên nhân gốc
- API `/api/att/working-now` chỉ trả người có giờ vào và chưa có
  giờ ra.
- Client bảng chấm công cũng lọc bỏ mọi dòng đã có giờ ra, cột Ra
  ca ghi cứng "—", trạng thái ghi cứng "Đang làm".

## Đã sửa
- API giữ mọi người đã chấm vào hoặc ra hôm nay trong phạm vi quản
  lí, tới hết ngày; trạng thái Đang làm / Đã ra ca / Thiếu giờ vào.
- Mỗi dòng có hình thức, ca đăng kí, giờ vào, giờ ra, giờ làm,
  bằng chứng vị trí/thiết bị từng lượt chấm, điểm vị trí trong ca,
  kiểm tra vị trí, mất tín hiệu, đổi mạng.
- Cột Lỗi hiện bằng chứng không đạt, cờ lỗi/gian lận hôm nay kèm
  trạng thái chờ xử lí/đã duyệt và vết Admin xóa lượt chấm.
- Bảng hiện số đang làm + đã ra ca; bấm dòng xem chi tiết đầy đủ;
  Admin sửa/xóa lượt của người đã ra ca vẫn giữ dòng sau sửa.
- Quyền xem giữ nguyên: quản lí/giám sát đúng bộ phận, HCNS,
  Admin/Giám đốc. Nhân viên thường không xem bảng này.

## Kiểm chứng local
- `npm run check`: đạt 509 file, registry 13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 72 CSS + 438 JS.
- Kiểm tra logic/bundle: 7/7 đạt, report tại
  `~/workspace/kiem-tra-vitot-vn-v2.201226.39/report.json`.
- Healthz local đúng v2.201226.39, `legacyReady=true`,
  `legacyError=""` (local không có Neon env).

## Chưa làm / chờ June
- Chưa đẩy GitHub/deploy. Khi đẩy: backend riêng trước
  (`backend/app-cu/server.js`, `backend/app-cu/package.json`),
  sau đó `src/`, `docs/`, `tools/`, `index.html`, `server.js`,
  `package.json`, `package-lock.json`, `render.yaml`,
  `.env.example`, `.gitignore`, `README.md`; kiểm `/healthz`
  đúng v2.201226.39 rồi June nghiệm thu người đã ra ca còn trong
  bảng kèm vị trí/lỗi.

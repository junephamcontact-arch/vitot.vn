# Checklist v2.221226.106 — Rà toàn hệ thống, chặn đọc lớn lặp/kéo chéo Neon

## Phạm vi
- Chỉ đường đọc/truyền/đệm/poll. Không đổi nghiệp vụ, giao diện, trạng thái Ship/POS, realtime delta.
- Chưa push trong lượt rà này; chờ duyệt file.

## Nguyên nhân còn lại sau v105
- `neonDeptRows`: có cột đệm prep105 vẫn rơi nhánh hỏi `information_schema.columns` từng bảng mỗi lượt làm tươi (lỗ điều kiện).
- HRM bootstrap kéo nhiều bảng Neon Nhân viên cho mọi tài khoản lúc đăng nhập, không đệm dùng chung phía máy chủ.
- Boot kéo chéo: cấu hình Kho cho mọi người, working-now Admin/HCNS, HCNS kéo Sale schedule/OT, Sale preload sản phẩm cân.
- Scope `people` kéo payroll/db.nhanvien + HRM full ngoài màn lương/hồ sơ.
- Metrics flush mỗi 60 giây: CREATE TABLE + INSERT từng feature ở cả server chính và backend con.
- Ví Ship force 2 API sau mỗi delta kết thúc; summary Kho force bypass TTL ở màn nóng; GET nặng lỗi tự retry nhân đôi; Đóng góp cải tiến kéo workflow full.

## Đã sửa
- Cột bảng đệm dùng luôn, không hỏi information_schema lặp; HR cols cache-hit an toàn.
- HRM: client chỉ nạp khi panel HRM vẽ; máy chủ đệm 10 giây theo người/quyền/ngày + gộp lượt đang bay, POST HRM xóa đệm.
- Boot theo bộ phận/màn: Kho config, working-now, Sale schedule/OT của HCNS, preload sản phẩm cân.
- Scope people thu hẹp ngoài HCNS/Admin/Giám đốc/Quản trị/Kế toán/màn HR.
- Metrics: tạo bảng một lần/process/Neon, INSERT lô 100 dòng, cả hai server.
- Ví Ship coalesce force 15 giây + chống trùng lượt bay; summary Kho gộp 5 giây ở màn nóng; GET nặng không retry; workflow `part=improvements`; màn online poll 15 giây; cache tìm sản phẩm cân 5 phút.
- Staff một đường `hr.people` (db.nhanvien chỉ dự phòng khi rỗng); gộp khóa chờ cổng làm tươi dataset; single-flight theo khóa chuẩn hóa; Admin mở Kết nối không đổi cổng thì không phá đệm; metrics lỗi giữa chừng không đếm đôi chunk đã ghi.

## Ước tính truyền (ngày vận hành thường, cần panel ngày thật kiểm chứng)
| Neon | Panel 23/12 trước v105 | Ước tính v105 | Ước tính v106 | Truy vấn/ngày v106 | KB/truy vấn v106 |
|---|---:|---:|---:|---:|---:|
| Sale | 4,72 MB · 3.165 q · 1,5 KB/q | 3–4 MB | 2,5–3,5 MB | 2.200–2.800 | 1,2–1,4 |
| Kho | 149,76 MB · 9.760 q · 16,1 KB/q | 35–55 MB | 30–50 MB | 1.800–3.200 | 15–18 |
| Ship | 158,16 MB · 34.101 q · 4,9 KB/q | 40–60 MB | 35–55 MB | 9.000–14.000 | 4–5 |
| Nhân viên | 91,84 MB · 27.051 q · 3,5 KB/q | 25–40 MB | 15–30 MB | 6.000–10.000 | 2,5–3,5 |

- KB/truy vấn Kho có thể tăng nhẹ vì cắt truy vấn cột nhỏ; tổng MB và số truy vấn giảm mới là tiêu chí.
- Cơ sở v106: bỏ ~1.560 truy vấn cột/ngày Kho (6 bảng × ~260 lượt cổng 180s), ~780 Ship; HRM boot gate cắt một lượt bootstrap nhiều bảng cho mỗi Ship/Kho/Sale đăng nhập; metrics từ N+1 xuống 1 INSERT lô/Neon/phút.

## Còn lại, chưa sửa trong v106 vì chạm độ tươi/tồn kho
- Kho nhóm slips đổi là nạp lại toàn bộ lịch sử phiếu/dòng (không LIMIT/cửa sổ): cần delta seq/xmin + đối chiếu tồn, đợt riêng.
- Ship POS snapshot 5 giây × tối đa 5 key + probe 240 mã: chốt mượt của June, chỉ hết probe khi cấp quyền đọc hồ cho Key Ship.
- Attendance mirror toàn lịch sử, hộp workflow ghi toàn bộ: cần cửa sổ/tách bảng + đo bytes trước.

## Kiểm chứng
- Harness v106: 27 PASS, 0 FAIL (`workspace/kiem-tra-vitot-vn-v2.221226.106/harness.mjs`).
- `npm run check`: đạt 541 file/13 bộ phận.
- `npm run build`: đạt 200 lượt màn, 85 CSS + 456 JS.
- [ ] Máy thật Sale/Kho/Ship/HCNS/Admin + panel 08:00/12:00/17:00/21:00 đối chiếu MB/truy vấn/KB-truy vấn, mốc 100 MB/ngày; Ship giữ/quét/Đã nhận/ví mượt như v105.

# Checklist v2.221226.9 — Gỡ khối cài đặt thừa ngoài khung + chuông cân Mobile

June chốt 22/12/2026: tất cả cài đặt phải hỏi June cho vào mục cài đặt nào, không cho khối cài đặt ra ngoài khung màn vận hành.

## Đã sửa
- Panel Danh sách kho vận hành + Ngưỡng cảnh báo sắp hết theo ĐVT chỉ hiện trong Cài đặt → Cấu hình nghiệp vụ (cai-dat-nghiep-vu), hoặc màn cai-dat cũ khi có thẻ ĐVT trong khung. Ngoài ra gỡ khỏi DOM, bỏ neo dự phòng chèn cuối màn Cài đặt tổng quan.
- Giữ nguyên dữ liệu kho/ngưỡng đã lưu, chức năng thêm kho/lưu ngưỡng trong cấu hình nghiệp vụ, phân quyền Admin/Giám đốc/Quản lí kho.
- Thông báo cân Mobile: chuông tròn 56px góc phải dưới trên Bottom Navigation, badge số phiếu chờ cân, bấm mở phiếu cân đồ. Không banner che phía trên. Loa đọc số chờ cân giữ nguyên. PC giữ banner gọn phía trên.

## Rà khối cài đặt ngoài khung
- Thẻ ĐVT, công đoạn, định mức, loa cân, cổng vị trí: chỉ trong Cấu hình nghiệp vụ.
- Thêm ĐVT trong phiếu chế biến là thêm dòng ĐVT của phiếu, không phải cài đặt danh mục.
- Công tắc bật/tắt đăng kí lịch nằm trên màn lịch (0397) — chưa rõ June muốn đưa vào mục cài đặt nào, để June chốt, chưa gỡ.

## Kiểm chứng
- Harness PC 1440: màn Kho/Cài đặt tổng quan không còn 2 khối ngoài; Cấu hình nghiệp vụ vẫn đủ 2 khối.
- Harness Mobile 390: chuông góc phải dưới có số, bấm mở cân đồ, không che/tràn.
- Chưa June nghiệm thu máy thật.

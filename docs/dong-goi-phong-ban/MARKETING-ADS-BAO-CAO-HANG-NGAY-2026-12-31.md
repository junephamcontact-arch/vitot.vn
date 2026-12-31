# MARKETING ADS — BÁO CÁO HẰNG NGÀY

> Mốc v6.311226.16, June chốt 31/12/2026. Hệ thống tự vận hành, không AI can thiệp; chỉ ghi số Marketing điền, không gọi Meta và không tự bật/tắt/đổi ngân sách Ads.

## Menu chuẩn
- Tổng quan quảng cáo.
- Báo cáo hằng ngày.
- So sánh theo tuần.
- So sánh theo quý.
- Bỏ Chiến dịch, Lead bàn giao, Chi phí quảng cáo, Báo cáo quảng cáo cũ khỏi điều hướng.

## Trường báo cáo
- Ngày.
- CUA CÀ MAU VITOT: CONTENT PHỄU, CONTENT LIVE, CONTENT BÁN HÀNG.
- CUA LÔNG.
- IB, ĐẶT, MUA, CHI TIÊU, DOANH THU, LỢI NHUẬN do Marketing Ads điền.
- CP/IB = CHI TIÊU / IB; CP/ĐẶT = CHI TIÊU / ĐẶT; CP/MUA = CHI TIÊU / MUA.
- CUA CÀ MAU VITOT và TỔNG tự cộng; CP của dòng tổng tính từ tổng chi tiêu và tổng mẫu số.

## Quyền và dữ liệu
- Marketing Ads/Admin thêm, sửa, xóa mềm có xác nhận + lý do.
- Giám đốc xem.
- Lưu Neon Sale (Kinh doanh), bảng `marketing_ads_daily_reports`, duy nhất một dòng/ngày/nhóm đang hoạt động.
- API `POST /api/legacy/mkt/ads-reports` với `action=list|save|delete`; tải tối đa 400 ngày/lượt.
- Frontend: `src/app/data/0483-marketing-ads-bao-cao-hang-ngay.js`; CSS `src/styles/layout/0099-marketing-ads-bao-cao.css`; backend `backend/modules/mkt/handlers.js`.

## So sánh
- Tuần: tuần Thứ Hai–Chủ Nhật đã chọn so với tuần trước.
- Quý: quý/năm đã chọn so với quý trước.
- Hiện số kỳ này và % thay đổi từng chỉ số; kỳ trước bằng 0 hiện “Mới” nếu kỳ này có số.

## Checklist nghiệm thu
- Admin/Marketing thấy đúng 4 mục, không còn 4 mục cũ.
- Điền 4 dòng một ngày, lưu, tải lại còn số; CP và TỔNG khớp.
- Sửa ngày cũ, xóa một dòng có lý do.
- Lọc khoảng ngày; so sánh tuần/quý hiện % thay đổi.
- PC bảng tràn màn hình/cuộn ngang khi cần; Mobile cuộn ngang bảng, nút đủ lớn.

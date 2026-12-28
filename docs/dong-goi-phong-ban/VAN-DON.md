# ĐÓNG GÓI PHÒNG BAN — VẬN ĐƠN (v5.281226.52)

## Luồng khóa cứng
- Vận đơn điều phối từ ĐANG ĐÓNG HÀNG/CHỜ CHUYỂN HÀNG trên app; gán thẳng vào hố Ship kèm thông báo tên người gán.
- Admin/Vận đơn gỡ được đơn của Ship; đơn POS Đã gửi hàng (2) không hủy giữ/đổi Ship.
- Admin chỉ một mục **Vận đơn**: 5 ô Tổng → Thành công → Hủy/Hoàn/Hoàn 1 phần → COD → Phí Ship, bảng từng Ship, bảng ĐVVC.
- Năm ô + ĐVVC chỉ tính đơn POS: Thành công = 3+16; Hủy/Hoàn/Hoàn 1 phần = 6+5+15; COD/phí của đơn thành công; lịch sử theo ngày ghi chú nội bộ.
- ĐVVC lấy đúng `partner_name` POS nguyên văn, không tự thêm nhãn. Bảng từng Ship đã chuẩn, không đụng tổng.

## File chủ
- `src/app/data/0423-giam-sat-ship-hom-nay.js`
- `src/app/layers/0088-man-chuyen-biet.js`
- `backend/modules/vandon/{handlers,domain,index}.js`, `backend/app-cu/server.js`

## API/dữ liệu chính
- `/api/legacy/ship-stats`, `/api/legacy/ship-stats/orders`
- `/api/legacy/ship-pos-note-stats`, `/api/legacy/ship-history`
- `/api/legacy/ship-pos/unclaim`
- POS là nguồn chuẩn; đệm lịch sử 5 phút, chỉ đọc ở Admin Vận đơn.

## Quy tắc không tự đổi
Không động luồng Ship/Thu ngân đang khóa. Quản lí chung màn hình xem cùng một nguồn; Ship chỉ thấy đơn của mình đồng bộ POS.

## Checklist nghiệm thu/rollback
- [ ] Gán Ship thấy đơn ngay ở Đơn của tôi; gỡ đơn quay hồ đúng trạng thái.
- [ ] Năm ô, bảng Ship, ĐVVC đối chiếu cùng kỳ khớp POS/Admin/Vận đơn/Thu ngân/Kế toán.
- [ ] Chi tiết đơn centered modal PC/Mobile, SĐT/địa chỉ/COD/phí đủ.
- Rollback: quay commit trước; không tự sửa ghi chú POS hàng loạt.

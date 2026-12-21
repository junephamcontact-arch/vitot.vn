# Checklist v2.201226.86 — quét đúng 1,555 kg lưu được

Ngày: 21/12/2026 · Phiếu CAN-211226-164918

## Nguyên nhân gốc
- Máy quét đúng 1,555 kg và điền `1.555` vào ô số.
- Hàm đọc form chung coi `1.555` là số ngăn nghìn, bỏ dấu chấm thành `1555`.
- Máy chủ giới hạn kg tối đa 500 nên báo "Số lượng cân (kg) chưa đúng".
- Cùng lỗi với 0,890 → 890 và 1,765 → 1765; 0,435 → 435 lọt giới hạn nhưng lệch số máy quét.

## Đã sửa
- Đọc form: chỉ tiền/số nguyên mới bỏ dấu chấm ngăn nghìn; kg thập phân giữ nguyên, dấu phẩy đổi thành dấu chấm.
- Máy chủ tự chữa client cũ: qty gấp đúng 1000 lần số máy quét hợp lệ (tối đa 30 kg) thì lấy số máy quét; giới hạn khác không nới.
- Không nhập tay, không đổi giới hạn cân, không đụng tồn kho.

## Kiểm thử số
- 0.890 → 0,890 kg; 1.765 → 1,765 kg; 0.435 → 0,435 kg; 1.555 → 1,555 kg; 1,555 → 1,555 kg.
- Tiền 1.555.000 vẫn đọc 1.555.000.
- Client cũ gửi 890/1765/435/1555 kèm số máy quét tương ứng đều tự chữa về đúng kg.

## Tồn bất thường
- Tồn hiển thị 41.308,37 kg không phải nguyên nhân chặn lưu cân. Đây là dữ liệu tồn/snapshot cần Admin đối chiếu POS riêng, bản này không tự sửa hoặc che số tồn.

## Nghiệm thu
- Kho mở lại phiếu CAN-211226-164918, quét/chụp lại 1,555 kg, bấm Lưu: lưu được, phiếu hiện 1,555 kg kèm ảnh.

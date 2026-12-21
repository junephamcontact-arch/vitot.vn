# Checklist v2.201226.92 — xuất nhật ký quét cân Gemini

Ngày: 21/12/2026

## June yêu cầu
- Dữ liệu quét từ API Gemini cho các lượt chụp.

## Đã làm
- Mỗi lượt Gemini ghi nhật ký: thời gian, người quét, phiếu/sản phẩm, kg trả về, độ tin cậy, model, số ảnh, thời gian xử lí ms, thành công/lỗi kèm lý do. Không ghi API key.
- Admin vào Cài đặt, cạnh Kiểm tra đọc số cân có nút Tải nhật ký quét: tải file CSV gồm nhật ký từng lượt quét và các dòng cân đã lưu kèm kg máy quét, độ tin cậy, nguồn, người cân, thời gian, ảnh fileId/link.
- Lượt quét trước bản này vẫn có trong nhật ký thao tác với kg/conf/model; phiếu/sản phẩm và thời gian xử lí chỉ có từ bản này.

## Nghiệm thu
- Admin bấm Tải nhật ký quét, mở file CSV kiểm tra đủ lượt quét hôm nay.

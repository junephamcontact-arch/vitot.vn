# Checklist v2.201226.87 — bỏ khung ngắm quét cân

Ngày: 21/12/2026

## June chốt
- Bỏ phần khung ngắm vì đưa cân vào là app nhận được.
- Ảnh kiểm chứng: camera hướng vào laptop vẫn báo "Đang quét số cân trong khung", tốn lượt Gemini dù không có cân.

## Đã sửa
- Bỏ khung trắng, nhãn "Đưa ô TRỌNG LƯỢNG vào khung" và lớp tối quanh khung; camera toàn màn hình.
- App tự nhận diện LED đỏ trên toàn khung hình; không định vị được LED thì gửi toàn khung hình cho Gemini tự tìm ô TRỌNG LƯỢNG, không còn cắt vùng giữa.
- Không thấy LED đỏ trong hình thì không gọi Gemini, hiện "Chưa thấy số cân. Hướng camera vào cân, giữ yên…".
- Mỗi lần mở camera tối đa 18 lượt Gemini, hết thì dừng tự quét và báo đóng/mở lại, tránh để quên camera đốt hạn mức.
- Số ổn định mới mở nút Chụp, ấn Chụp lưu ảnh + kg như cũ, không nhập tay.

## Nghiệm thu
- Mở quét cân: không còn khung trắng.
- Hướng camera vào laptop/bàn: hiện Chưa thấy số cân, không tốn lượt Gemini.
- Hướng vào cân: số hiện, ổn định thì nút Chụp sáng, ấn Chụp điền đúng kg.

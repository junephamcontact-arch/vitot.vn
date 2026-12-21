# Checklist v2.201226.54 — Ghi chú nội bộ Ship POS kiểm chứng thật

- Đọc thật POS đơn 252234 ngày 21/12/2026: trạng thái 8, `note` nội bộ rỗng; chữ “đang test quy trình , ghi chú” nằm ở `note_print`, không phải ghi chú nội bộ.
- Nguyên nhân đích danh: v53 ghi nền rồi báo `ok` không đọc lại. POS có thể nhận lệnh nhưng không lưu `note` bằng Key Ship; sổ thành ok giả, lượt sau tin sổ nên bỏ qua, lịch nền live đang tắt nên không tự sửa.
- Nay giữ/quét/chụp/gán vẫn đáp ngay, job nền ghi thẳng bằng Key POS của chính Ship, giữ nguyên ghi chú cũ, đúng một dòng Ship, đọc lại POS; thiếu dòng thì ghi lại một lần từ note tươi nhất. Chỉ `ok/verified` khi POS thật có dòng; chưa lưu thì `failed` rõ để hàng chờ/Admin xử lí, không ok giả.
- Hủy giữ xóa nền + đọc lại, chưa xóa thì thử lại một lần, không `cleared` giả. Không dùng key đồng bộ, không ghi partner/delivery_name.
- Quét sửa sổ ok giả tối đa 5 đơn/lượt, hàng pending/failed ưu tiên trước.
- Chưa đẩy GitHub/deploy; June chưa nghiệm thu máy thật. Khi đẩy gồm backend riêng trước, sau đó src/docs/tools và file gốc; deploy xong kiểm `/healthz` đúng v2.201226.54 rồi giữ/quét đơn test, mở POS kiểm tra `note` nội bộ có dòng Ship.

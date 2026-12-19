"use strict";
"use strict";
/* ================= Chống đăng kí sự kiện trùng =================
   File demo được bồi nhiều lớp qua từng đợt sửa; một số khối
   xử lí sự kiện (bấm nút, lọc, phân trang, thu gọn thẻ) bị
   nhân bản nguyên văn nên cùng một handler đăng kí 2 lần:
   toast/nhật ký nhân đôi, thu gọn thẻ bật rồi tắt ngay,
   phân trang nhảy 2 trang. Chặn đăng kí trùng theo đúng
   nội dung handler: bản sao thứ hai bị bỏ, handler khác
   nội dung vẫn đăng kí bình thường. Gỡ handler xong thì
   đăng kí lại được (kéo thả ship). */

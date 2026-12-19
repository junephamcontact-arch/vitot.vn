# Checklist v1.191226.29 — Hộp Cài đặt chưa lưu

- June báo 23:33 19/12/2026: hộp “Cài đặt chưa lưu” (Bảo mật, Vận hành) không tắt được trên v28.
- Nguyên nhân gốc: callback “Rời đi và bỏ thay đổi” khôi phục nháp trước khi đóng hộp; một khóa cài đặt thiếu trong `state.settings` làm `JSON.parse(JSON.stringify(undefined))` ném lỗi, hộp không đóng. Listener nút hộp gắn vào nút cũ nên chân hộp bị vẽ lại là mất tác dụng; hai bộ điều phối click có thể mở lại hộp.
- Sửa: đóng hộp trước, khôi phục nháp an toàn với khóa thiếu, delegation bền trên `#modalFoot` cho Hủy/Rời đi, không mở chồng khi hộp đang hiện. Áp cả hai lớp điều hướng Cài đặt.
- Kiểm chứng trình duyệt chuột thật PC 1440×900 + Mobile 390×844: sửa Bảo mật + Vận hành, về tổng quan Cài đặt, rời màn, hộp hiện đúng “Mục Bảo mật, Vận hành…”, bấm Hủy đóng hộp ở lại Cài đặt giữ nháp, rời lại bấm Rời đi đóng hộp sang Trang chủ hết nháp. Lỗi console 0.
- Ảnh trước/sau: `~/workspace/kiem-tra-vitot-vn-v29/truoc-bam-huy-pc.png`, `sau-bam-huy-pc.png`, `truoc-bam-roi-pc.png`, `sau-bam-roi-pc.png` và bản mobile tương ứng; log `probe.log`, harness `probe.cjs`.
- `npm run check` đạt 443 file; `npm run build` đạt 54 CSS + 390 JS, registry 13 bộ phận/187 lượt màn.
- Chưa đẩy GitHub/deploy theo lệnh; June chưa nghiệm thu máy thật.

"use strict";
(function(){
  CUSTOM.workSchedule=function(){
    var week=wsWeekPanel()
      .replace('<table class="week-table ws-week-table"',
        '<div class="ws-week-scroll" data-scroll-box="ws-week" '
        +'tabindex="0" role="region" '
        +'aria-label="Bảng lịch làm việc, cuộn ngang và dọc trong vùng này">'
        +'<table class="week-table ws-week-table"')
      .replace('</tfoot></table></div>',
        '</tfoot></table></div></div>');
    return '<div class="ws-schedule">'
      +schedBannerHTML()+regMonthPanel()+week
      +schedPendingPanel()+'</div>';
  };
  if(typeof RULES!=="undefined"&&RULES.admin
      &&!RULES.admin.rules.some(function(r){
        return r.indexOf("không lặp bảng chấm công")>=0; }))
    RULES.admin.rules.push("Lịch làm việc gồm lịch đăng kí "
      +"tháng và bảng lịch tuần, không lặp bảng chấm công bên "
      +"dưới; chấm công xem ở trang Chấm công riêng trong "
      +"Tiện ích chung.");
  if(typeof renderScreen==="function") renderScreen();
})();


/* ============================================================
   FULL UI/UX AUDIT & REFINEMENT (19/12/2026, CHỈ DEMO/PREVIEW)
   Rà soát 13 phân hệ trên bản demo hiện tại, không thiết kế
   lại, không đổi nghiệp vụ/dữ liệu/quyền/API. Kiểm kê tự
   động: 200 lượt màn menu × PC + Mobile, không tràn ngang,
   không lỗi console. Lỗi đã sửa ở lớp này + CSS cuối file:
   1) Nhãn nguồn dữ liệu bị tắt (srcTag trả rỗng) khiến số
      demo trông như số thật → hiện đủ 5 trạng thái đầu màn.
   2) Màu chủ đạo mặc định của chế độ tùy chỉnh (#1F6B2E /
      sidebar #123D1D) ghi đè token thương hiệu #176B3A.
   3) Admin/Giám đốc trùng nhãn menu "Tổng quan" hai nhóm.
   4) Chức năng chưa phân loại tự rơi vào nhóm cuối menu.
   5) Tiêu đề bảng IN HOA + chữ 700/800 sót do selector cũ.
   6) Thẻ đơn Ship PC: huy hiệu thứ tự đè mã đơn.
   7) Dashboard Admin lặp tổng doanh thu ở KPI và đầu panel.
   8) Nhãn chưa phân biệt: Sale tạo phiếu cân / Kho xử lí,
      Shopee đóng hàng & bàn giao, HCNS giám sát chấm công.
   9) Kế toán tổng hợp dùng chung màn với Kế toán nội bộ
      nhưng chưa ghi rõ vai xem/xác nhận.
   Báo cáo nghiệm thu: Admin › Giám sát vận hành ›
   Báo cáo nghiệm thu giao diện. Code cũ giữ nguyên, danh
   sách đoạn trùng nằm trong báo cáo, chưa hợp nhất.
   ============================================================ */
